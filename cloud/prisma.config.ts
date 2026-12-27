import { defineConfig } from 'prisma/config';

// ใช้แค่สร้าง client และสร้าง SQL ตาราง การต่อฐานข้อมูลจริงทำผ่าน binding D1 ใน Worker
export default defineConfig({
    schema: 'prisma/schema.prisma',
});
