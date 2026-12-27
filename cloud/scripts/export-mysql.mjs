/**
 * ย้ายข้อมูลจาก MySQL เดิม (server/.env) → ไฟล์ SQL สำหรับนำเข้า D1
 *
 *   node --env-file=../server/.env scripts/export-mysql.mjs > migrations-data/data.sql
 *   npx wrangler d1 execute plantoeye --remote --file migrations-data/data.sql
 *
 * ใช้ Prisma client ของ server/ (MySQL) อ่าน แล้วแปลงค่าให้ตรงกับที่ Prisma บน D1 เก็บ:
 *   วันเวลา → ข้อความ ISO "YYYY-MM-DDTHH:MM:SS.mmm+00:00", Decimal → ตัวเลข, Boolean → 0/1
 * ไฟล์ผลลัพธ์มีรหัสผ่าน (แบบ hash) ของผู้ใช้ อย่า commit (migrations-data/ อยู่ใน .gitignore)
 */
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../server/package.json', import.meta.url));
const { PrismaClient, Prisma } = require('@prisma/client');

const prisma = new PrismaClient();

// เรียงตามความสัมพันธ์ (ตารางแม่ก่อนตารางลูก) เพราะ D1 ตรวจ foreign key
const TABLES = [
    'users', 'farms', 'cameras', 'plants', 'camera_analyses', 'camera_analysis_images',
    'chat_sessions', 'chat_messages', 'notifications', 'settings',
    'personal_access_tokens', 'failed_jobs', 'migrations',
];

const literal = (value) => {
    if (value === null || value === undefined) return 'NULL';
    if (typeof value === 'bigint' || typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return value ? '1' : '0';
    if (value instanceof Date) return `'${value.toISOString().replace('Z', '+00:00')}'`;
    if (Prisma.Decimal.isDecimal(value)) return value.toString();
    return `'${String(value).replace(/'/g, "''")}'`;
};

const lines = ['-- ข้อมูลจาก MySQL hydroponic_vegetable สร้างโดย scripts/export-mysql.mjs'];
for (const table of TABLES) {
    const rows = await prisma[table].findMany();
    for (const row of rows) {
        const cols = Object.keys(row);
        const names = cols.map(c => `"${c}"`).join(', ');
        const values = cols.map(c => literal(row[c])).join(', ');
        lines.push(`INSERT INTO "${table}" (${names}) VALUES (${values});`);
    }
    console.error(`${table}: ${rows.length} แถว`);
}

console.log(lines.join('\n'));
await prisma.$disconnect();
