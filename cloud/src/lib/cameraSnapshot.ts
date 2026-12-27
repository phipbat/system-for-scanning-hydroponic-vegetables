import net from 'node:net';
import { agentSnapshot } from './agent.js';
import { digestFetch } from './digestFetch.js';

/**
 * แกะที่อยู่กล้องกับรหัสผ่านออกจากข้อมูลที่เก็บไว้
 * รองรับทั้ง stream_url แบบ rtsp://user:pass@host:554/... และคอลัมน์ ip/username/password
 */
export const cameraTarget = (camera: any): { host: string; port: number; secure: boolean; username: string; password: string } | null => {
    // ip_address เขียนพอร์ต HTTP ต่อท้ายได้ เช่น 183.88.72.142:8081 (กล้องที่เปิดพอร์ตผ่านเราเตอร์)
    // หรือเป็นลิงก์ https:// ของ tunnel/DDNS ก็ได้
    // คอลัมน์ port เป็นพอร์ต RTSP (554) ไม่ใช่พอร์ตหน้าเว็บของกล้อง จึงไม่ใช้
    const rawAddress = String(camera.ip_address ?? '').trim();
    const secure = /^https:\/\//i.test(rawAddress);
    let host = rawAddress.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    let port = secure ? 443 : 80;
    const hostPort = /^(.+):(\d+)$/.exec(host);
    if (hostPort) {
        host = hostPort[1];
        port = Number(hostPort[2]);
    }
    let username = camera.username ?? '';
    let password = camera.password ?? '';

    if (camera.stream_url) {
        try {
            const parsed = new URL(camera.stream_url);
            if (!host) {
                host = parsed.hostname;
                // ลิงก์แบบ http://host:port ใช้พอร์ตนั้นได้เลย ส่วน rtsp:// พอร์ตเป็นของ RTSP
                if (/^https?:$/.test(parsed.protocol) && parsed.port) port = Number(parsed.port);
            }
            username = username || decodeURIComponent(parsed.username);
            password = password || decodeURIComponent(parsed.password);
        } catch {
            // ไม่ใช่ URL ที่ถูกรูป ใช้ค่าจากคอลัมน์อย่างเดียว
        }
    }

    return host ? { host, port, secure, username, password } : null;
};

/**
 * เส้นทางภาพนิ่งของ Hikvision เรียงตามที่มีโอกาสสำเร็จมากสุด
 * 102 คือ sub-stream ความละเอียดต่ำ ตอบเร็วและมักว่างกว่า main stream (101)
 * ซึ่งบางทีติด 503 เพราะถูกโปรแกรมอื่นดึงอยู่
 */
const SNAPSHOT_PATHS = [
    '/ISAPI/Streaming/channels/102/picture',
    '/ISAPI/Streaming/channels/101/picture',
    '/Streaming/channels/102/picture',
    '/cgi-bin/snapshot.cgi',
];

/**
 * เช็คว่ากล้องรับการเชื่อมต่อไหม ก่อนจะเสียเวลายิง HTTP
 *
 * ถ้ากล้องออฟไลน์ (ถอดปลั๊ก/หลุด wifi) การยิง ISAPI จะค้างจนครบ timeout ทุกเส้นทาง
 * วัดจริงตอนกล้องดับ: endpoint ภาพนิ่งใช้เวลา 32 วินาทีกว่าจะตอบ 502
 * เช็ค TCP ก่อนใช้เวลาแค่หลักมิลลิวินาที ตอบกลับได้ทันทีว่ากล้องไม่อยู่
 */
const canReach = (host: string, port = 80, timeoutMs = 1_500): Promise<boolean> =>
    new Promise(resolve => {
        const socket = new net.Socket();
        const done = (ok: boolean) => {
            socket.destroy();
            resolve(ok);
        };
        socket.setTimeout(timeoutMs);
        socket.once('connect', () => done(true));
        socket.once('timeout', () => done(false));
        socket.once('error', () => done(false));
        socket.connect(port, host);
    });

/** จำไว้สั้นๆ ว่ากล้องตัวไหนเพิ่งติดต่อไม่ได้ กันคำขอรัวๆ จากหน้ารายการมาจ่ายค่า timeout ซ้ำทุกใบ */
const offlineUntil = new Map<string, number>();
const OFFLINE_TTL_MS = 15_000;

/**
 * ดึงภาพนิ่งจากกล้องตรงๆ ด้วย Digest Auth ไม่ต้องพึ่ง Python
 * highQuality = ขอ main stream (101) ก่อน ภาพคมกว่าแต่หนักและบางทีติด 503 เพราะถูกดึงอยู่
 */
export const snapshotFromCamera = async (camera: any, highQuality = false, forAnalysis = false): Promise<Buffer | null> => {
    // กล้องที่ต่อผ่าน PlantoBox Agent ในบ้าน ดึงผ่าน agent (วิเคราะห์ = ภาพ main stream ความละเอียดสูง)
    const viaAgent = await agentSnapshot(camera, forAnalysis);
    if (viaAgent !== undefined) return viaAgent;

    const target = cameraTarget(camera);
    if (!target || !target.username) return null;

    const key = `${target.host}:${target.port}`;
    const cachedUntil = offlineUntil.get(key) ?? 0;
    if (Date.now() < cachedUntil) return null;

    // เช็ค TCP ได้เฉพาะที่อยู่ IP โดเมนของ tunnel ชี้ไปที่ Cloudflare ซึ่ง socket ของ Workers ต่อไม่ได้
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(target.host);
    if (isIp && !(await canReach(target.host, target.port, 3_000))) {
        offlineUntil.set(key, Date.now() + OFFLINE_TTL_MS);
        return null;
    }
    offlineUntil.delete(key);

    const paths = highQuality
        ? [...SNAPSHOT_PATHS].sort((a, b) => Number(b.includes('/101/')) - Number(a.includes('/101/')))
        : SNAPSHOT_PATHS;

    for (const path of paths) {
        try {
            const response = await digestFetch(
                `${target.secure ? 'https' : 'http'}://${target.host}:${target.port}${path}`, target.username, target.password, 8_000,
            );
            if (!response.ok) continue;
            if (!(response.headers.get('content-type') ?? '').includes('image')) continue;

            // อ่านตัวรูปก็ต้องมีเพดานเวลา อุโมงค์สะดุดกลางทางแล้วไม่ส่งต่อ จะได้ไม่ค้างทั้งรอบ
            const body = await Promise.race([
                response.arrayBuffer(),
                new Promise<never>((_, reject) => setTimeout(() => reject(new Error('read timeout')), 10_000)),
            ]);
            const buffer = Buffer.from(body);
            if (buffer.length > 0) return buffer;
        } catch {
            // เส้นทางนี้ไม่ได้ก็ลองเส้นทางถัดไป
        }
    }
    return null;
};
