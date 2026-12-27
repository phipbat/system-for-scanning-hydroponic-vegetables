import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { hashPassword, needsRehash, verifyPassword } from '../lib/password.js';
import { presentUser } from '../lib/user.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { env } from '../config/env.js';

export const authRouter = Router();

/** ข้อความ validation ภาษาไทยชุดเดิมจาก AuthController ของ Laravel */
const registerSchema = z.object({
    name: z.string({ required_error: 'กรุณากรอกชื่อ-นามสกุล' }).min(1, 'กรุณากรอกชื่อ-นามสกุล').max(255),
    email: z.string({ required_error: 'กรุณากรอกอีเมล' }).email('รูปแบบอีเมลไม่ถูกต้อง'),
    password: z.string({ required_error: 'กรุณากรอกรหัสผ่าน' }).min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
    password_confirmation: z.string().optional(),
});

const loginSchema = z.object({
    email: z.string({ required_error: 'กรุณากรอกอีเมล' }).email('รูปแบบอีเมลไม่ถูกต้อง'),
    password: z.string({ required_error: 'กรุณากรอกรหัสผ่าน' }).min(1, 'กรุณากรอกรหัสผ่าน'),
});

const firstError = (error: z.ZodError): string =>
    error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง';

// ปิดระบบผู้ใช้ชั่วคราว (ตั้ง GUEST_USER_ID): สมัคร / ล็อกอิน / รีเซ็ตรหัส / เปลี่ยนรหัส ใช้ไม่ได้
authRouter.use(['/register', '/login', '/forgot-password', '/change-password'], (_req, res, next) => {
    if (env.guestUserId) return res.status(403).json({ message: 'ระบบผู้ใช้ปิดอยู่ชั่วคราว' });
    next();
});

// POST /api/auth/register
authRouter.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: firstError(parsed.error) });
    }

    const { name, email, password, password_confirmation } = parsed.data;

    if (password_confirmation !== undefined && password_confirmation !== password) {
        return res.status(422).json({ message: 'รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน' });
    }

    const existing = await prisma.users.findUnique({ where: { email } });
    if (existing) {
        return res.status(422).json({ message: 'อีเมลนี้ถูกใช้งานไปแล้ว' });
    }

    const now = new Date();
    const user = await prisma.users.create({
        data: {
            name,
            display_name: name,
            email,
            password: await hashPassword(password),
            role: 'user',
            created_at: now,
            updated_at: now,
        },
    });

    return res.status(201).json({
        message: 'สมัครสมาชิกสำเร็จ',
        token: signToken(user.id),
        user: presentUser(user),
    });
});

// POST /api/auth/login
authRouter.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: firstError(parsed.error) });
    }

    const { email, password } = parsed.data;
    const user = await prisma.users.findUnique({ where: { email } });

    if (!user || !(await verifyPassword(password, user.password))) {
        return res.status(401).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }

    // รหัสผ่านเดิมแบบ bcrypt กิน CPU เกินงบของ Workers ฟรี เขียนทับเป็น PBKDF2 ตั้งแต่ล็อกอินครั้งแรก
    if (needsRehash(user.password)) {
        await prisma.users.update({
            where: { id: user.id },
            data: { password: await hashPassword(password) },
        });
    }

    return res.json({
        message: 'เข้าสู่ระบบสำเร็จ',
        token: signToken(user.id),
        user: presentUser(user),
    });
});

// POST /api/auth/forgot-password
// ยังเป็น mock เหมือนเดิม จนกว่าจะตั้งค่า SMTP
authRouter.post('/forgot-password', async (req, res) => {
    const parsed = z.object({ email: z.string().email('รูปแบบอีเมลไม่ถูกต้อง') }).safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: firstError(parsed.error) });
    }

    return res.json({
        message: 'ระบบได้ทำการส่งลิงก์สำหรับเปลี่ยนรหัสผ่านไปที่อีเมลของคุณแล้ว',
    });
});

// POST /api/auth/change-password
// เส้นนี้แอปมือถือเรียกอยู่แล้ว แต่ Laravel ไม่เคยมี route ให้ (ยิงไปได้ 404 มาตลอด)
authRouter.post('/change-password', requireAuth, async (req, res) => {
    const schema = z.object({
        current_password: z.string({ required_error: 'กรุณากรอกรหัสผ่านปัจจุบัน' }).min(1, 'กรุณากรอกรหัสผ่านปัจจุบัน'),
        new_password: z.string({ required_error: 'กรุณากรอกรหัสผ่านใหม่' }).min(6, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร'),
        new_password_confirmation: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: firstError(parsed.error) });
    }

    const { current_password, new_password, new_password_confirmation } = parsed.data;

    if (new_password_confirmation !== undefined && new_password_confirmation !== new_password) {
        return res.status(422).json({ message: 'รหัสผ่านใหม่และการยืนยันไม่ตรงกัน' });
    }

    const user = await prisma.users.findUnique({ where: { id: req.user!.id } });
    if (!user || !(await verifyPassword(current_password, user.password))) {
        return res.status(422).json({ message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' });
    }

    await prisma.users.update({
        where: { id: user.id },
        data: { password: await hashPassword(new_password), updated_at: new Date() },
    });

    return res.json({ message: 'เปลี่ยนรหัสผ่านสำเร็จ' });
});
