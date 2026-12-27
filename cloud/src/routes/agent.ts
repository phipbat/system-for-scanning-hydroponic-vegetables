import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { agentTokenOk, saveAgent } from '../lib/agent.js';

/** POST /api/agent/register  agent ในบ้านแจ้งที่อยู่ tunnel ล่าสุด (ป้องกันด้วย AGENT_TOKEN) */
export const agentRouter = Router();

agentRouter.post('/register', async (req, res) => {
    const { token, url, cameras } = req.body ?? {};
    if (!agentTokenOk(token)) return res.status(403).json({ message: 'forbidden' });
    if (typeof url !== 'string' || !/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(url)) {
        return res.status(422).json({ message: 'url ไม่ถูกต้อง' });
    }
    const ids = (Array.isArray(cameras) ? cameras : []).map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 4);
    const updated: number[] = [];
    for (const id of ids) {
        const camera = await prisma.cameras.findUnique({ where: { id: BigInt(id) } });
        if (!camera) continue;
        await saveAgent(id, url);
        // ต่อผ่าน agent แล้วถือว่าออนไลน์ ที่อยู่กล้องชี้ไปที่ agent (ไว้ดูว่าต่อผ่านอะไร)
        await prisma.cameras.update({
            where: { id: BigInt(id) },
            data: { status: 'active', ip_address: url, last_heartbeat: new Date() },
        });
        updated.push(id);
    }
    return res.json({ status: 'success', cameras: updated });
});

/** POST /api/agent/cameras  ให้โปรแกรมตั้งค่าในบ้านแสดงรายชื่อกล้องในแอป เพื่อเลือกว่ากล้องจริงตัวไหนคือกล้องไหน */
agentRouter.post('/cameras', async (req, res) => {
    if (!agentTokenOk(req.body?.token)) return res.status(403).json({ message: 'forbidden' });
    const cameras = await prisma.cameras.findMany({
        select: { id: true, name: true, status: true, farms: { select: { name: true } } },
        orderBy: [{ farm_id: 'asc' }, { id: 'asc' }],
    });
    return res.json({
        status: 'success',
        cameras: cameras.map(c => ({ id: Number(c.id), name: c.name, status: c.status, farm: c.farms?.name ?? null })),
    });
});
