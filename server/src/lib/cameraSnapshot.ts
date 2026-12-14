import net from 'node:net';
import { digestFetch } from './digestFetch.js';

/**
 * แกะที่อยู่กล้องกับรหัสผ่านออกจากข้อมูลที่เก็บไว้
 * รองรับทั้ง stream_url แบบ rtsp://user:pass@host:554/... และคอลัมน์ ip/username/password
 */
export const cameraTarget = (camera: any): { host: string; username: string; password: string } | null => {
    let host = camera.ip_address ?? '';
    let username = camera.username ?? '';
    let password = camera.password ?? '';

    if (camera.stream_url) {
        try {
            const parsed = new URL(camera.stream_url);
            host = host || parsed.hostname;
            username = username || decodeURIComponent(parsed.username);
            password = password || decodeURIComponent(parsed.password);
        } catch {
            // ไม่ใช่ URL ที่ถูกรูป ใช้ค่าจากคอลัมน์อย่างเดียว
        }
    }

    return host ? { host, username, password } : null;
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
export const snapshotFromCamera = async (camera: any, highQuality = false): Promise<Buffer | null> => {
    const target = cameraTarget(camera);
    if (!target || !target.username) return null;

    const cachedUntil = offlineUntil.get(target.host) ?? 0;
    if (Date.now() < cachedUntil) return null;

    if (!(await canReach(target.host))) {
        offlineUntil.set(target.host, Date.now() + OFFLINE_TTL_MS);
        return null;
    }
    offlineUntil.delete(target.host);

    const paths = highQuality
        ? [...SNAPSHOT_PATHS].sort((a, b) => Number(b.includes('/101/')) - Number(a.includes('/101/')))
        : SNAPSHOT_PATHS;

    for (const path of paths) {
        try {
            const response = await digestFetch(
                `http://${target.host}${path}`, target.username, target.password, 5_000,
            );
            if (!response.ok) continue;
            if (!(response.headers.get('content-type') ?? '').includes('image')) continue;

            const buffer = Buffer.from(await response.arrayBuffer());
            if (buffer.length > 0) return buffer;
        } catch {
            // เส้นทางนี้ไม่ได้ก็ลองเส้นทางถัดไป
        }
    }
    return null;
};
