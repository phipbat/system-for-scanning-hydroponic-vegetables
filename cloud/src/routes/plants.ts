import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { serialize } from '../lib/serialize.js';
import { requireAuth } from '../middleware/auth.js';
import { deleteStoredFile } from '../lib/storage.js';
import { ensureFarms } from './farms.js';

export const plantRouter = Router();

// รหัสประจำต้น สร้างจาก id (แอปแสดงแบบเดียวกันใน utils/plantCode.ts)
const plantCode = (id: bigint) => `P-${id.toString().padStart(4, '0')}`;

/** ต้นต้องอยู่ในฟาร์มของตัวเอง ไม่ส่งมาก็ใส่ฟาร์มแรกให้ */
const resolveFarm = async (userId: bigint, farmId?: number | null) => {
    if (!farmId) return (await ensureFarms(userId)).id;
    const farm = await prisma.farms.findFirst({ where: { id: BigInt(farmId), user_id: userId }, select: { id: true } });
    return farm?.id ?? null;
};

/** ชื่อต้นต้องไม่ซ้ำกันในบัญชีเดียวกัน ไม่งั้นแยกต้นไม่ออก คืนต้นที่ชื่อชนถ้ามี */
const findDuplicateName = async (userId: bigint, name: string, exceptId?: bigint) => {
    const wanted = name.trim().toLowerCase();
    const mine = await prisma.plants.findMany({ where: { user_id: userId }, select: { id: true, name: true } });
    return mine.find(p => p.name.trim().toLowerCase() === wanted && p.id !== exceptId) ?? null;
};

plantRouter.use(requireAuth);

// GET /api/plants  (?farm_id= เพื่อดูเฉพาะต้นในฟาร์มนั้น)
plantRouter.get('/', async (req, res) => {
    await ensureFarms(req.user!.id);
    const farmId = Number(req.query.farm_id);
    const plants = await prisma.plants.findMany({
        where: { user_id: req.user!.id, ...(farmId ? { farm_id: BigInt(farmId) } : {}) },
        orderBy: { created_at: 'desc' },
        include: {
            _count: { select: { camera_analyses: true } },
            camera_analyses: {
                orderBy: { timestamp: 'desc' },
                take: 1,
                include: { camera_analysis_images: { orderBy: { sort_order: 'asc' } } },
            },
        },
    });

    // จัดรูปให้ตรงกับที่ Laravel ส่ง: analyses_count และ latestAnalysis
    const data = plants.map(({ _count, camera_analyses, ...plant }) => ({
        ...serialize(plant),
        analyses_count: _count.camera_analyses,
        latestAnalysis: camera_analyses[0] ? serialize(camera_analyses[0]) : null,
    }));

    return res.json({ status: 'success', data });
});

// POST /api/plants
plantRouter.post('/', async (req, res) => {
    const parsed = z.object({
        name: z.string({ required_error: 'กรุณาระบุชื่อต้น' }).trim().min(1, 'กรุณาระบุชื่อต้น').max(255),
        species: z.string().max(255).nullable().optional(),
        variety: z.string().max(255).nullable().optional(),
        location: z.string().max(255).nullable().optional(),
        system_type: z.string().max(255).nullable().optional(),
        ph_target: z.coerce.number().nullable().optional(),
        ec_target: z.coerce.number().nullable().optional(),
        planted_at: z.string().nullable().optional(),
        // ผูกกล้องเข้ากับแปลงตั้งแต่ตอนสร้าง หน้าติดตามการเติบโตจะได้ดึงภาพจากกล้องตัวนี้ได้เลย
        camera_id: z.coerce.number().int().nullable().optional(),
        farm_id: z.coerce.number().int().nullable().optional(),
    }).safeParse(req.body);

    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    const { planted_at, system_type, ph_target, ec_target, camera_id, farm_id, ...rest } = parsed.data;
    const farmKey = await resolveFarm(req.user!.id, farm_id);
    if (!farmKey) return res.status(422).json({ message: 'ไม่พบฟาร์มที่เลือก' });
    const now = new Date();

    const dup = await findDuplicateName(req.user!.id, rest.name);
    if (dup) return res.status(409).json({ message: `มีต้นชื่อ "${dup.name}" แล้ว (รหัส ${plantCode(dup.id)}) กรุณาตั้งชื่อใหม่` });

    // ผูกได้เฉพาะกล้องของตัวเอง กันคนอื่นเอา id กล้องคนอื่นมาแปะ
    let cameraKey: bigint | null = null;
    if (camera_id) {
        const camera = await prisma.cameras.findFirst({
            where: { id: BigInt(camera_id), user_id: req.user!.id },
            select: { id: true },
        });
        if (!camera) return res.status(422).json({ message: 'ไม่พบกล้องที่เลือก' });
        cameraKey = camera.id;
    }

    const plant = await prisma.plants.create({
        data: {
            ...rest,
            camera_id: cameraKey,
            farm_id: farmKey,
            user_id: req.user!.id,
            status: 'growing',
            ...(system_type ? { system_type } : {}),
            ...(ph_target !== null && ph_target !== undefined ? { ph_target } : {}),
            ...(ec_target !== null && ec_target !== undefined ? { ec_target } : {}),
            ...(planted_at ? { planted_at: new Date(planted_at) } : {}),
            created_at: now,
            updated_at: now,
        },
    });

    return res.status(201).json({ status: 'success', data: serialize(plant) });
});

// GET /api/plants/:id
plantRouter.get('/:id', async (req, res) => {
    const plant = await prisma.plants.findFirst({
        where: { id: BigInt(req.params.id), user_id: req.user!.id },
        include: {
            camera_analyses: {
                orderBy: { timestamp: 'desc' },
                include: { camera_analysis_images: { orderBy: { sort_order: 'asc' } } },
            },
            // แนบกล้องที่ผูกไว้ หน้าติดตามการเติบโตจะได้ดึงภาพสดมาแสดงได้
            cameras: { select: { id: true, name: true, status: true, auto_times: true } },
        },
    });

    if (!plant) return res.status(404).json({ message: 'ไม่พบแปลงผัก' });

    const { camera_analyses, cameras, ...rest } = plant;
    return res.json({
        status: 'success',
        data: { ...serialize(rest), camera: cameras ? serialize(cameras) : null, analyses: serialize(camera_analyses) },
    });
});

// PUT /api/plants/:id
// Laravel เดิมไม่ได้เช็คเจ้าของ ทำให้แก้ของคนอื่นได้ — ที่นี่จำกัดเฉพาะของตัวเอง
plantRouter.put('/:id', async (req, res) => {
    const id = BigInt(req.params.id);
    const existing = await prisma.plants.findFirst({ where: { id, user_id: req.user!.id } });
    if (!existing) return res.status(404).json({ message: 'ไม่พบแปลงผัก' });

    const parsed = z.object({
        name: z.string().min(1).max(255).optional(),
        species: z.string().max(255).nullable().optional(),
        variety: z.string().max(255).nullable().optional(),
        location: z.string().max(255).nullable().optional(),
        system_type: z.string().max(255).optional(),
        ph_target: z.coerce.number().optional(),
        ec_target: z.coerce.number().optional(),
        planted_at: z.string().nullable().optional(),
        status: z.enum(['growing', 'harvested', 'dead']).optional(),
        camera_id: z.coerce.number().int().nullable().optional(),
        farm_id: z.coerce.number().int().optional(),
    }).safeParse(req.body);

    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    const { planted_at, camera_id, farm_id, ...rest } = parsed.data;

    let farmPatch = {};
    if (farm_id !== undefined) {
        const farmKey = await resolveFarm(req.user!.id, farm_id);
        if (!farmKey) return res.status(422).json({ message: 'ไม่พบฟาร์มที่เลือก' });
        farmPatch = { farm_id: farmKey };
    }

    if (rest.name !== undefined) {
        const dup = await findDuplicateName(req.user!.id, rest.name, id);
        if (dup) return res.status(409).json({ message: `มีต้นชื่อ "${dup.name}" แล้ว (รหัส ${plantCode(dup.id)}) กรุณาตั้งชื่อใหม่` });
    }

    // เปลี่ยนกล้องได้เฉพาะเป็นกล้องของตัวเอง ส่ง null เพื่อเลิกผูก
    let cameraPatch = {};
    if (camera_id !== undefined) {
        if (camera_id === null) {
            cameraPatch = { camera_id: null };
        } else {
            const camera = await prisma.cameras.findFirst({
                where: { id: BigInt(camera_id), user_id: req.user!.id },
                select: { id: true },
            });
            if (!camera) return res.status(422).json({ message: 'ไม่พบกล้องที่เลือก' });
            cameraPatch = { camera_id: camera.id };
        }
    }

    const plant = await prisma.plants.update({
        where: { id },
        data: {
            ...rest,
            ...cameraPatch,
            ...farmPatch,
            ...(planted_at !== undefined ? { planted_at: planted_at ? new Date(planted_at) : null } : {}),
            updated_at: new Date(),
        },
    });

    return res.json({ status: 'success', data: serialize(plant) });
});

// DELETE /api/plants/:id
plantRouter.delete('/:id', async (req, res) => {
    const id = BigInt(req.params.id);
    const existing = await prisma.plants.findFirst({ where: { id, user_id: req.user!.id } });
    if (!existing) return res.status(404).json({ message: 'ไม่พบแปลงผัก' });

    // ข้อมูลในแปลงต้องหายไปพร้อมแปลง ฐานข้อมูลจัดการ cascade ของแถวให้อยู่แล้ว
    // (camera_analyses.plant_id และ chat_sessions.plant_id เป็น ON DELETE CASCADE)
    // แต่ไฟล์รูปในดิสก์ไม่มีใครตามลบให้ ต้องเก็บ path ไว้ก่อนแล้วลบเอง
    const analyses = await prisma.camera_analyses.findMany({
        where: { plant_id: id },
        include: { camera_analysis_images: true },
    });
    const chatImages = await prisma.chat_messages.findMany({
        where: { chat_sessions: { plant_id: id }, image_path: { not: null } },
        select: { image_path: true },
    });

    const files = new Set<string>();
    for (const analysis of analyses) {
        if (analysis.image_path) files.add(analysis.image_path);
        for (const image of analysis.camera_analysis_images) files.add(image.image_path);
    }
    for (const message of chatImages) {
        // รูปแชทเก็บ path เป็น "storage/chat_images/..." แต่ deleteStoredFile ต่อ path จาก storageDir อยู่แล้ว
        // ต้องตัดคำนำหน้าออกก่อน ไม่งั้นจะกลายเป็น storage/storage/... แล้วลบไม่โดน
        if (message.image_path?.startsWith('storage/')) {
            files.add(message.image_path.replace(/^storage\//, ''));
        }
    }

    await prisma.plants.delete({ where: { id } });

    for (const file of files) await deleteStoredFile(file);

    return res.json({
        status: 'success',
        message: 'Plant deleted',
        deleted: { analyses: analyses.length, files: files.size },
    });
});
