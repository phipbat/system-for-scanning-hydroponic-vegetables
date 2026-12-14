import bcrypt from 'bcryptjs';

/**
 * Laravel เก็บรหัสผ่านเป็น bcrypt ที่ขึ้นต้นด้วย $2y$
 * bcryptjs รู้จักแค่ $2a$/$2b$ ทั้งที่อัลกอริทึมเดียวกัน จึงต้องสลับ prefix ก่อนตรวจ
 * ทำแบบนี้ผู้ใช้เดิมทุกคนล็อกอินด้วยรหัสผ่านเดิมได้ ไม่ต้องรีเซ็ต
 */
const normalizeHash = (hash: string): string =>
    hash.startsWith('$2y$') ? '$2a$' + hash.slice(4) : hash;

export const verifyPassword = async (plain: string, hash: string): Promise<boolean> => {
    try {
        return await bcrypt.compare(plain, normalizeHash(hash));
    } catch {
        return false;
    }
};

// เขียนกลับเป็น $2y$ ให้เหมือนเดิม เผื่อยังต้องสลับไปมากับระบบเก่าระหว่างย้าย
export const hashPassword = async (plain: string): Promise<string> => {
    const hash = await bcrypt.hash(plain, 12);
    return '$2y$' + hash.slice(4);
};
