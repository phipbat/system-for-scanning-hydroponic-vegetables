import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../config/env.js';

const randomSuffix = (length: number) =>
    crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);

/**
 * บันทึกภาพ base64 ลงโฟลเดอร์เดียวกับที่ Laravel เคยใช้ (storage/app/public/analyses)
 * คืนค่า path แบบสัมพัทธ์ เช่น "analyses/manual_1712345678_ab12cd34ef.jpg"
 * ซึ่งเป็นรูปแบบเดียวกับที่เก็บอยู่ในคอลัมน์ image_path เดิม
 */
export const saveBase64Image = async (base64: string, prefix: 'manual' | 'auto'): Promise<string> => {
    const cleaned = base64
        .replace(/^data:image\/\w+;base64,/, '')
        .replace(/ /g, '+');

    const buffer = Buffer.from(cleaned, 'base64');

    const dir = path.join(env.storageDir, 'analyses');
    await fs.mkdir(dir, { recursive: true });

    const seconds = Math.floor(Date.now() / 1000);
    const suffix = prefix === 'manual' ? randomSuffix(10) : randomSuffix(8);
    const fileName = `${prefix}_${seconds}_${suffix}.jpg`;

    await fs.writeFile(path.join(dir, fileName), buffer);

    return `analyses/${fileName}`;
};

export const deleteStoredFile = async (relativePath: string): Promise<void> => {
    try {
        await fs.unlink(path.join(env.storageDir, relativePath));
    } catch {
        // ไฟล์อาจถูกลบไปแล้ว ไม่ถือเป็นข้อผิดพลาด
    }
};
