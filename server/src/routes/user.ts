import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { presentUser } from '../lib/user.js';
import { requireAuth } from '../middleware/auth.js';

export const userRouter = Router();

userRouter.use(requireAuth);

// GET /api/user
userRouter.get('/', async (req, res) => {
    const user = await prisma.users.findUnique({ where: { id: req.user!.id } });
    if (!user) return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
    return res.json(presentUser(user));
});

// PUT /api/user
// แอปเรียกเส้นนี้ผ่าน apiUpdateUser() แต่ Laravel ไม่เคยมี route ให้ — หน้าแก้โปรไฟล์จึงพังมาตลอด
userRouter.put('/', async (req, res) => {
    const schema = z.object({
        name: z.string().min(1).max(255).optional(),
        display_name: z.string().max(255).nullable().optional(),
        email: z.string().email('รูปแบบอีเมลไม่ถูกต้อง').optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    const data = parsed.data;

    if (data.email) {
        const taken = await prisma.users.findFirst({
            where: { email: data.email, id: { not: req.user!.id } },
        });
        if (taken) {
            return res.status(422).json({ message: 'อีเมลนี้ถูกใช้งานไปแล้ว' });
        }
    }

    const user = await prisma.users.update({
        where: { id: req.user!.id },
        data: { ...data, updated_at: new Date() },
    });

    return res.json(presentUser(user));
});

// POST /api/user/push-token
userRouter.post('/push-token', async (req, res) => {
    const parsed = z.object({
        push_token: z.string({ required_error: 'กรุณาระบุ push_token' }).min(1),
    }).safeParse(req.body);

    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    await prisma.users.update({
        where: { id: req.user!.id },
        data: { push_token: parsed.data.push_token, updated_at: new Date() },
    });

    return res.json({ message: 'อัปเดตรหัสการแจ้งเตือนสำเร็จ' });
});

/* -------------------- รูปโปรไฟล์ -------------------- */
// เก็บไว้ในหน่วยความจำก่อน แล้วค่อยเขียนลงดิสก์เอง (จะได้ตั้งชื่อไฟล์เองและจำกัดชนิดไฟล์ได้)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB เท่าเดิมกับ Laravel
});

const IMAGE_EXT: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
};

// POST /api/user/profile-image
userRouter.post('/profile-image', upload.single('profile_image'), async (req, res) => {
    const file = req.file;
    if (!file) return res.status(422).json({ message: 'กรุณาเลือกรูปภาพ' });

    const ext = IMAGE_EXT[file.mimetype];
    if (!ext) return res.status(422).json({ message: 'ไฟล์ต้องเป็นรูปภาพเท่านั้น' });

    const current = await prisma.users.findUnique({
        where: { id: req.user!.id },
        select: { profile_image: true },
    });

    const dir = path.join(env.storageDir, 'profiles');
    await fs.mkdir(dir, { recursive: true });

    const fileName = `${crypto.randomBytes(20).toString('hex')}.${ext}`;
    await fs.writeFile(path.join(dir, fileName), file.buffer);

    // ลบรูปเก่าทิ้งหลังเขียนรูปใหม่สำเร็จแล้วเท่านั้น
    if (current?.profile_image) {
        try {
            await fs.unlink(path.join(env.storageDir, current.profile_image));
        } catch {
            // ไฟล์อาจถูกลบไปแล้ว
        }
    }

    const user = await prisma.users.update({
        where: { id: req.user!.id },
        data: { profile_image: `profiles/${fileName}`, updated_at: new Date() },
    });

    return res.json({ status: 'success', data: presentUser(user) });
});

// DELETE /api/user/profile-image
userRouter.delete('/profile-image', async (req, res) => {
    const current = await prisma.users.findUnique({
        where: { id: req.user!.id },
        select: { profile_image: true },
    });

    if (current?.profile_image) {
        try {
            await fs.unlink(path.join(env.storageDir, current.profile_image));
        } catch {
            // ไฟล์อาจถูกลบไปแล้ว
        }
    }

    const user = await prisma.users.update({
        where: { id: req.user!.id },
        data: { profile_image: null, updated_at: new Date() },
    });

    return res.json({ status: 'success', data: presentUser(user) });
});
