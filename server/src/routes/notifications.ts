import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { serialize } from '../lib/serialize.js';
import { requireAuth } from '../middleware/auth.js';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

// GET /api/notifications
notificationRouter.get('/', async (req, res) => {
    const notifications = await prisma.notifications.findMany({
        where: { user_id: req.user!.id },
        orderBy: { created_at: 'desc' },
        take: 30,
    });

    // Laravel ใช้ with('analysis') — ที่นี่ดึงผลวิเคราะห์ที่ผูกไว้มาแนบเป็นคีย์ analysis เหมือนเดิม
    const analysisIds = notifications
        .map(n => n.camera_analysis_id)
        .filter((id): id is bigint => id !== null);

    const analyses = analysisIds.length
        ? await prisma.camera_analyses.findMany({ where: { id: { in: analysisIds } } })
        : [];

    const byId = new Map(analyses.map(a => [a.id.toString(), a]));

    const data = notifications.map(n => ({
        ...serialize(n),
        analysis: n.camera_analysis_id
            ? serialize(byId.get(n.camera_analysis_id.toString()) ?? null)
            : null,
    }));

    return res.json({ data });
});

// POST /api/notifications/:id/read
notificationRouter.post('/:id/read', async (req, res) => {
    const id = BigInt(req.params.id);
    const existing = await prisma.notifications.findFirst({ where: { id, user_id: req.user!.id } });
    if (!existing) return res.status(404).json({ message: 'ไม่พบการแจ้งเตือน' });

    await prisma.notifications.update({
        where: { id },
        data: { is_read: true, updated_at: new Date() },
    });

    return res.json({ status: 'success', message: 'Notification marked as read' });
});

// POST /api/notifications/read-all
notificationRouter.post('/read-all', async (req, res) => {
    await prisma.notifications.updateMany({
        where: { user_id: req.user!.id },
        data: { is_read: true, updated_at: new Date() },
    });

    return res.json({ status: 'success', message: 'All notifications marked as read' });
});
