import { env } from 'cloudflare:workers';
import { PrismaD1 } from '@prisma/adapter-d1';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * ฐานข้อมูลบน Cloudflare คือ D1 (SQLite) ผูกไว้ใน wrangler.jsonc ด้วยชื่อ DB
 * ตาราง/คอลัมน์เหมือน MySQL เดิมทุกอย่าง โค้ดที่เรียก prisma.* จึงใช้ของเดิมได้
 */
export const prisma = new PrismaClient({
    adapter: new PrismaD1((env as any).DB),
    log: ['warn', 'error'],
});
