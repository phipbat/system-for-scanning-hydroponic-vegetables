import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { serialize } from '../lib/serialize.js';
import { requireAuth } from '../middleware/auth.js';

// ฟาร์ม 1 ฟาร์มมีหลายต้น แต่ละต้นมีรหัส P-xxxx ของตัวเอง ผลสแกนผูกกับต้น ไม่ปนกัน
export const farmRouter = Router();

farmRouter.use(requireAuth);

/**
 * ทุกบัญชีต้องมีอย่างน้อย 1 ฟาร์ม ต้นที่สร้างก่อนมีระบบฟาร์ม (farm_id ว่าง) ย้ายเข้าฟาร์มแรกให้
 * จะได้ไม่มีต้นที่หลุดหายจากหน้าการเจริญเติบโต
 */
export const ensureFarms = async (userId: bigint) => {
    let first = await prisma.farms.findFirst({ where: { user_id: userId }, orderBy: { id: 'asc' } });
    if (!first) {
        const now = new Date();
        first = await prisma.farms.create({
            data: { user_id: userId, name: 'ฟาร์มของฉัน', status: 'active', created_at: now, updated_at: now },
        });
    }
    await prisma.plants.updateMany({ where: { user_id: userId, farm_id: null }, data: { farm_id: first.id } });
    return first;
};

const farmBody = z.object({
    name: z.string({ required_error: 'กรุณาระบุชื่อฟาร์ม' }).trim().min(1, 'กรุณาระบุชื่อฟาร์ม').max(255),
    location: z.string().max(255).nullable().optional(),
});

// GET /api/farms  รายการฟาร์มพร้อมจำนวนต้น จำนวนสแกน และสแกนล่าสุด
farmRouter.get('/', async (req, res) => {
    const userId = req.user!.id;
    await ensureFarms(userId);

    const farms = await prisma.farms.findMany({
        where: { user_id: userId },
        orderBy: { id: 'asc' },
        include: { _count: { select: { plants: true } } },
    });

    const data = await Promise.all(farms.map(async ({ _count, ...farm }) => {
        const where = { plants: { farm_id: farm.id } };
        const [analysesCount, latest, issues] = await Promise.all([
            prisma.camera_analyses.count({ where }),
            prisma.camera_analyses.findFirst({ where, orderBy: { timestamp: 'desc' }, select: { timestamp: true } }),
            prisma.plants.count({
                where: { farm_id: farm.id, camera_analyses: { some: { severity: { not: 'Normal' } } } },
            }),
        ]);
        return {
            ...serialize(farm),
            plants_count: _count.plants,
            analyses_count: analysesCount,
            plants_with_issues: issues,
            last_scan_at: latest?.timestamp ?? null,
        };
    }));

    return res.json({ status: 'success', data });
});

// POST /api/farms
farmRouter.post('/', async (req, res) => {
    const parsed = farmBody.safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    const userId = req.user!.id;
    const wanted = parsed.data.name.toLowerCase();
    const mine = await prisma.farms.findMany({ where: { user_id: userId }, select: { name: true } });
    if (mine.some(f => f.name.trim().toLowerCase() === wanted)) {
        return res.status(409).json({ message: `มีฟาร์มชื่อ "${parsed.data.name}" แล้ว กรุณาตั้งชื่อใหม่` });
    }

    const now = new Date();
    const farm = await prisma.farms.create({
        data: { user_id: userId, ...parsed.data, status: 'active', created_at: now, updated_at: now },
    });
    return res.status(201).json({ status: 'success', data: { ...serialize(farm), plants_count: 0, analyses_count: 0 } });
});

// PUT /api/farms/:id
farmRouter.put('/:id', async (req, res) => {
    const id = BigInt(req.params.id);
    const existing = await prisma.farms.findFirst({ where: { id, user_id: req.user!.id } });
    if (!existing) return res.status(404).json({ message: 'ไม่พบฟาร์ม' });

    const parsed = farmBody.partial().safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    const farm = await prisma.farms.update({ where: { id }, data: { ...parsed.data, updated_at: new Date() } });
    return res.json({ status: 'success', data: serialize(farm) });
});

// DELETE /api/farms/:id  ต้นในฟาร์มย้ายไปฟาร์มแรกที่เหลือ ข้อมูลสแกนไม่หาย
farmRouter.delete('/:id', async (req, res) => {
    const userId = req.user!.id;
    const id = BigInt(req.params.id);
    const existing = await prisma.farms.findFirst({ where: { id, user_id: userId } });
    if (!existing) return res.status(404).json({ message: 'ไม่พบฟาร์ม' });

    const count = await prisma.farms.count({ where: { user_id: userId } });
    if (count <= 1) return res.status(422).json({ message: 'ต้องมีอย่างน้อย 1 ฟาร์ม' });

    const target = await prisma.farms.findFirst({ where: { user_id: userId, id: { not: id } }, orderBy: { id: 'asc' } });
    await prisma.plants.updateMany({ where: { farm_id: id }, data: { farm_id: target!.id } });
    // กล้องผูก farm_id แบบ cascade ย้ายไปด้วยกัน กล้องจะได้ไม่ถูกลบตามฟาร์ม
    await prisma.cameras.updateMany({ where: { farm_id: id }, data: { farm_id: target!.id } });
    await prisma.farms.delete({ where: { id } });

    return res.json({ status: 'success', message: 'Farm deleted', moved_to: target!.id.toString() });
});
