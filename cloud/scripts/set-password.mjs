/**
 * ตั้งรหัสผ่านใหม่ให้ผู้ใช้โดยตรงในฐานข้อมูล D1 (ใช้เมื่อผู้ใช้ล็อกอินไม่ได้)
 *
 *   node scripts/set-password.mjs <อีเมล> <รหัสผ่านใหม่> [--local]
 *
 * คำนวณ PBKDF2 รูปแบบเดียวกับ src/lib/password.ts บนเครื่องนี้ แล้วสั่ง wrangler อัปเดต
 * ไม่ใส่ --local = แก้ฐานข้อมูลจริงบน Cloudflare
 */
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const [email, password, flag] = process.argv.slice(2);
if (!email || !password || password.length < 6) {
    console.error('วิธีใช้: node scripts/set-password.mjs <อีเมล> <รหัสผ่านใหม่อย่างน้อย 6 ตัว> [--local]');
    process.exit(1);
}

const ITERATIONS = 50_000;
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
const stored = `pbkdf2$sha256$${ITERATIONS}$${salt.toString('base64')}$${hash.toString('base64')}`;

const sql = `UPDATE users SET password = '${stored}' WHERE email = '${email.replace(/'/g, "''")}';`;
const target = flag === '--local' ? '--local' : '--remote';
execFileSync('npx', ['wrangler', 'd1', 'execute', 'plantoeye', target, '--command', sql], { stdio: 'inherit' });
console.log(`ตั้งรหัสผ่านใหม่ให้ ${email} แล้ว`);
