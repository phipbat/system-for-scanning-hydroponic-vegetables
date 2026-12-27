import crypto from 'node:crypto';
import { rawHttpGet } from './rawHttp.js';

/**
 * ยิง HTTP request แบบ Digest Authentication
 *
 * กล้อง Hikvision ใช้ Digest Auth ไม่ใช่ Basic ซึ่ง fetch ของ Node ทำให้ไม่ได้เอง
 * (ใส่ user:pass@ ใน URL ก็ไม่ช่วย เพราะนั่นเป็น Basic)
 * ต้องยิงให้โดน 401 ก่อน อ่าน nonce/realm จากหัว WWW-Authenticate
 * แล้วคำนวณ response ตาม RFC 2617 ยิงซ้ำอีกรอบพร้อม Authorization
 *
 * แต่ nonce หนึ่งตัวใช้ซ้ำได้หลายครั้งถ้าเพิ่มเลข nc ไปเรื่อยๆ
 * จึงเก็บ challenge ไว้ต่อ host+user ภาพต่อๆ ไปเลยยิงรอบเดียวพอ
 * วัดจริงกับกล้องตัวนี้: ยิงสองรอบเฉลี่ย 212ms ยิงรอบเดียวเหลือ 88ms
 */
const md5 = (value: string) => crypto.createHash('md5').update(value).digest('hex');

type Challenge = { realm: string; nonce: string; qop?: string; opaque?: string; nc: number };

/** challenge ที่ใช้ได้อยู่ แยกตามกล้องและผู้ใช้ */
const cache = new Map<string, Challenge>();

/** แยกคู่ key="value" ออกจากหัว WWW-Authenticate */
const parseChallenge = (header: string): Challenge | null => {
    if (!/^digest/i.test(header)) return null;

    const out: Record<string, string> = {};
    for (const match of header.matchAll(/(\w+)=(?:"([^"]*)"|([^,\s]+))/g)) {
        out[match[1].toLowerCase()] = match[2] ?? match[3] ?? '';
    }
    if (!out.nonce) return null;

    return {
        realm: out.realm ?? '',
        nonce: out.nonce,
        qop: out.qop?.split(',')[0].trim() || undefined,
        opaque: out.opaque,
        nc: 0,
    };
};

const authHeader = (challenge: Challenge, username: string, password: string, path: string): string => {
    challenge.nc += 1;
    const nc = String(challenge.nc).padStart(8, '0');
    const cnonce = crypto.randomBytes(8).toString('hex');

    const ha1 = md5(`${username}:${challenge.realm}:${password}`);
    const ha2 = md5(`GET:${path}`);
    const response = challenge.qop
        ? md5(`${ha1}:${challenge.nonce}:${nc}:${cnonce}:${challenge.qop}:${ha2}`)
        : md5(`${ha1}:${challenge.nonce}:${ha2}`);

    const parts = [
        `username="${username}"`,
        `realm="${challenge.realm}"`,
        `nonce="${challenge.nonce}"`,
        `uri="${path}"`,
        `response="${response}"`,
    ];
    if (challenge.qop) parts.push(`qop=${challenge.qop}`, `nc=${nc}`, `cnonce="${cnonce}"`);
    if (challenge.opaque) parts.push(`opaque="${challenge.opaque}"`);

    return `Digest ${parts.join(', ')}`;
};

export const digestFetch = async (
    url: string,
    username: string,
    password: string,
    timeoutMs = 8_000,
): Promise<Response> => {
    const target = new URL(url);
    const path = target.pathname + target.search;
    const key = `${target.host}|${username}`;

    // คุยผ่าน socket ตรง fetch ของ Workers เรียก IP ตรงๆ ไม่ได้ (กล้องหลังเราเตอร์มักมีแค่ IP:พอร์ต)
    // แต่โดเมน (tunnel/DDNS) ต้องใช้ fetch เพราะ socket ของ Workers ต่อเข้า IP ของ Cloudflare ไม่ได้
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(target.hostname);
    const port = Number(target.port) || (target.protocol === 'https:' ? 443 : 80);
    const send = async (init?: { headers?: Record<string, string> }) => {
        if (isIp) return rawHttpGet(target.hostname, port, path, init?.headers ?? {}, timeoutMs);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await fetch(url, { headers: init?.headers, signal: controller.signal });
        } finally {
            clearTimeout(timer);
        }
    };

    // มี challenge เดิมอยู่ก็ยิงรอบเดียวจบ
    const cached = cache.get(key);
    if (cached) {
        const response = await send({ headers: { Authorization: authHeader(cached, username, password, path) } });
        if (response.status !== 401) return response;
        // หมดอายุหรือ nonce ถูกเซิร์ฟเวอร์ทิ้ง ค่อยเริ่มจับมือใหม่
        cache.delete(key);
    }

    const first = await send();
    if (first.status !== 401) return first;

    const challenge = parseChallenge(first.headers.get('www-authenticate') ?? '');
    if (!challenge) return first;

    cache.set(key, challenge);
    return send({ headers: { Authorization: authHeader(challenge, username, password, path) } });
};
