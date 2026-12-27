import { env as cfEnv } from 'cloudflare:workers';
import crypto from 'node:crypto';

/**
 * ไฟล์อัปโหลดทั้งหมดเก็บใน Cloudflare Workers KV (binding ชื่อ FILES)
 * key = path แบบสัมพัทธ์ที่เก็บในฐานข้อมูลอยู่แล้ว เช่น "analyses/manual_1712345678_ab12cd34ef.jpg"
 * Worker เสิร์ฟกลับที่ /storage/<key> URL ที่แอปใช้จึงเหมือนเดิม
 * (เลือก KV แทน R2 เพราะ R2 ต้องเปิดใช้ใน Dashboard และอาจขอผูกบัตร)
 */
const files = (): KVNamespace => (cfEnv as any).FILES;

const CONTENT_TYPES: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
};

export const contentTypeOf = (key: string): string =>
    CONTENT_TYPES[key.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

const randomSuffix = (length: number) =>
    crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);

/** เขียนไฟล์ลง KV */
export const putStoredFile = async (key: string, data: Uint8Array | ArrayBuffer): Promise<void> => {
    await files().put(key, data);
};

/** อ่านไฟล์จาก KV (ไม่มี = null) */
export const getStoredFile = async (key: string): Promise<{ body: ArrayBuffer; contentType: string } | null> => {
    const body = await files().get(key, 'arrayBuffer');
    return body ? { body, contentType: contentTypeOf(key) } : null;
};

/**
 * บันทึกภาพ base64 คืนค่า path แบบสัมพัทธ์ เช่น "analyses/manual_1712345678_ab12cd34ef.jpg"
 * ซึ่งเป็นรูปแบบเดียวกับที่เก็บอยู่ในคอลัมน์ image_path เดิม
 */
export const saveBase64Image = async (base64: string, prefix: 'manual' | 'auto'): Promise<string> => {
    const cleaned = base64
        .replace(/^data:image\/\w+;base64,/, '')
        .replace(/ /g, '+');

    const seconds = Math.floor(Date.now() / 1000);
    const suffix = prefix === 'manual' ? randomSuffix(10) : randomSuffix(8);
    const key = `analyses/${prefix}_${seconds}_${suffix}.jpg`;

    await putStoredFile(key, Buffer.from(cleaned, 'base64'));
    return key;
};

export const deleteStoredFile = async (relativePath: string): Promise<void> => {
    try {
        await files().delete(relativePath.replace(/^storage\//, ''));
    } catch {
        // ไฟล์อาจถูกลบไปแล้ว ไม่ถือเป็นข้อผิดพลาด
    }
};
