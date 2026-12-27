import bcrypt from 'bcryptjs';

/**
 * รหัสผ่านบน Cloudflare Workers
 *
 * แพ็กเกจฟรีของ Workers ให้ใช้ CPU ได้แค่ 10 ms ต่อ request
 * bcrypt (ที่ Laravel/เซิร์ฟเวอร์ Node ใช้) ตรวจหนึ่งครั้งกิน ~70 ms (cost 10) จึงเสี่ยงโดนตัด (Error 1102)
 * ที่นี่จึงเก็บรหัสผ่านใหม่เป็น PBKDF2-SHA256 ผ่าน Web Crypto ซึ่งทำงานแบบ native ใช้ ~6 ms
 *
 * รูปแบบที่เก็บ: pbkdf2$sha256$<รอบ>$<salt base64>$<hash base64>
 *
 * ผู้ใช้เดิมที่ยังเป็น bcrypt ($2y$/$2a$/$2b$) ยังตรวจได้ และพอล็อกอินสำเร็จครั้งแรก
 * routes/auth.ts จะเขียนทับเป็น PBKDF2 ให้ (needsRehash) ครั้งต่อไปจึงเร็ว
 * ถ้าครั้งแรกนั้นโดนตัดเพราะ CPU เกิน ให้ตั้งรหัสผ่านใหม่ด้วย scripts/set-password.mjs
 */

const ITERATIONS = 50_000;     // Workers รองรับสูงสุด 100,000 รอบ เลือกครึ่งหนึ่งให้อยู่ในงบ CPU
const SALT_BYTES = 16;
const HASH_BITS = 256;

const toB64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const fromB64 = (text: string) => new Uint8Array(Buffer.from(text, 'base64'));

const derive = async (plain: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> => {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(plain), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, HASH_BITS);
    return new Uint8Array(bits);
};

/** เทียบแบบใช้เวลาเท่ากัน กันการเดาจากเวลาที่ใช้ */
const equal = (a: Uint8Array, b: Uint8Array): boolean => {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
};

export const hashPassword = async (plain: string): Promise<string> => {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const hash = await derive(plain, salt, ITERATIONS);
    return `pbkdf2$sha256$${ITERATIONS}$${toB64(salt)}$${toB64(hash)}`;
};

export const verifyPassword = async (plain: string, stored: string): Promise<boolean> => {
    try {
        if (stored.startsWith('pbkdf2$')) {
            const [, , rounds, salt, hash] = stored.split('$');
            const actual = await derive(plain, fromB64(salt), Number(rounds));
            return equal(actual, fromB64(hash));
        }
        // bcrypt เดิมจาก Laravel: $2y$ คืออัลกอริทึมเดียวกับ $2a$ แต่ bcryptjs รู้จักแค่ $2a$/$2b$
        const legacy = stored.startsWith('$2y$') ? '$2a$' + stored.slice(4) : stored;
        return await bcrypt.compare(plain, legacy);
    } catch {
        return false;
    }
};

/** รหัสผ่านที่ยังไม่ใช่ PBKDF2 รอบปัจจุบัน ควรเขียนทับหลังล็อกอินสำเร็จ */
export const needsRehash = (stored: string): boolean =>
    !stored.startsWith(`pbkdf2$sha256$${ITERATIONS}$`);
