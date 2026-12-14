import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { serialize } from '../lib/serialize.js';
import { requireAuth } from '../middleware/auth.js';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

/**
 * GET /api/dashboard
 * DashboardController เดิม hardcode สถิติเป็น 0 ทั้งหมด — ที่นี่นับจากฐานข้อมูลจริง
 */
dashboardRouter.get('/', async (req, res) => {
    const userId = req.user!.id;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const plantIds = await prisma.plants.findMany({
        where: { user_id: userId },
        select: { id: true },
    });
    const ids = plantIds.map(p => p.id);

    const [totalAnalyses, todayAnalyses, totalPlants, activeCameras, latestPlant, latestAnalysis] =
        await Promise.all([
            prisma.camera_analyses.count({ where: ids.length ? { plant_id: { in: ids } } : {} }),
            prisma.camera_analyses.count({
                where: {
                    timestamp: { gte: startOfToday },
                    ...(ids.length ? { plant_id: { in: ids } } : {}),
                },
            }),
            prisma.plants.count({ where: { user_id: userId } }),
            prisma.cameras.count({ where: { status: 'active' } }),
            prisma.plants.findFirst({
                where: { user_id: userId },
                orderBy: { updated_at: 'desc' },
            }),
            prisma.camera_analyses.findFirst({
                where: ids.length ? { plant_id: { in: ids } } : {},
                orderBy: { timestamp: 'desc' },
            }),
        ]);

    return res.json({
        status: 'success',
        data: {
            stats: {
                total_analyses: totalAnalyses,
                today_analyses: todayAnalyses,
                total_plants: totalPlants,
                active_cameras: activeCameras,
            },
            latest_plant: serialize(latestPlant),
            latest_analysis: serialize(latestAnalysis),
        },
    });
});

/**
 * GET /api/history?type=all|growth|disease|chat
 * แทน HistoryController เดิม (ซึ่ง type อื่นนอกจาก chat คืน collection ว่างเสมอ)
 */
dashboardRouter.get('/history', async (req, res) => {
    const type = String(req.query.type ?? 'all');
    const userId = req.user!.id;

    if (type === 'chat') {
        const sessions = await prisma.chat_sessions.findMany({
            where: { user_id: userId },
            orderBy: { timestamp: 'desc' },
            take: 50,
        });
        return res.json({ status: 'success', type, data: serialize(sessions) });
    }

    const plants = await prisma.plants.findMany({
        where: { user_id: userId },
        select: { id: true },
    });
    const ids = plants.map(p => p.id);

    // "disease" = รายการที่สุขภาพไม่ปกติ, "growth" = รายการที่มีค่าวัดการเจริญเติบโต
    const analyses = await prisma.camera_analyses.findMany({
        where: {
            ...(ids.length ? { plant_id: { in: ids } } : {}),
            ...(type === 'disease' ? { NOT: { health_status: 'Healthy' } } : {}),
            ...(type === 'growth' ? { plant_height: { not: null } } : {}),
        },
        orderBy: { timestamp: 'desc' },
        take: 100,
        include: { plants: { select: { name: true } }, cameras: { select: { name: true } } },
    });

    return res.json({ status: 'success', type, data: serialize(analyses) });
});
