import express, { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import {
    verifyLineSignature, addRecipient, removeRecipient, getRecipients, lineReply, lineText,
    lineBroadcast, lineConfigured, lineResultCard,
} from '../lib/line.js';
import { thaiClock } from '../services/autoAnalysis.js';

export const lineRouter = Router();

const WELCOME = 'เชื่อมต่อการแจ้งเตือน PlantoBox แล้ว\nทุกครั้งที่กล้องถ่ายภาพตามเวลาที่ตั้งไว้ จะส่งรูปและผลวิเคราะห์มาที่นี่';

// POST /api/line/webhook — LINE ยิงเข้ามาเมื่อมีคนแอดเพื่อน เลิกติดตาม หรือทักแชท
// ต้องอ่าน body ดิบเพื่อตรวจลายเซ็น จึงต้องใช้ express.raw และเมานต์ก่อน express.json ใน index.ts
lineRouter.post('/webhook', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    if (!verifyLineSignature(raw, req.header('x-line-signature'))) {
        return res.status(401).json({ message: 'invalid signature' });
    }

    let events: any[] = [];
    try {
        events = JSON.parse(raw.toString('utf8')).events ?? [];
    } catch {
        return res.status(400).end();
    }

    for (const event of events) {
        const userId = event?.source?.userId;
        if (!userId || event?.source?.type !== 'user') continue;
        try {
            if (event.type === 'unfollow') {
                await removeRecipient(userId);
                continue;
            }
            if (event.type === 'follow' || event.type === 'message') {
                const isNew = await addRecipient(userId);
                if (event.replyToken && (isNew || event.type === 'follow')) {
                    await lineReply(event.replyToken, [lineText(WELCOME)]);
                } else if (event.replyToken) {
                    await lineReply(event.replyToken, [lineText('บัญชีนี้ใช้ส่งแจ้งเตือนอัตโนมัติจาก PlantoBox ดูข้อมูลทั้งหมดได้ในแอป')]);
                }
            }
        } catch (error) {
            console.error('[line] webhook event ล้มเหลว:', error);
        }
    }

    return res.json({ ok: true });
});

// GET /api/line/status — ตั้งค่าแล้วหรือยัง มีผู้รับกี่คน
lineRouter.get('/status', requireAuth, async (_req, res) => {
    const recipients = await getRecipients();
    return res.json({
        configured: lineConfigured(),
        recipients: recipients.map(r => ({ name: r.name ?? 'ผู้ใช้ LINE', added_at: r.addedAt })),
    });
});

// POST /api/line/test — ส่งผลวิเคราะห์ล่าสุด (หรือข้อความทดสอบ) เข้า LINE
lineRouter.post('/test', requireAuth, async (req, res) => {
    if (!lineConfigured()) return res.status(400).json({ message: 'ยังไม่ได้ตั้งค่า LINE' });

    const latest = await prisma.camera_analyses.findFirst({
        where: { user_id: req.user!.id },
        orderBy: { id: 'desc' },
    });

    const message = latest
        ? lineResultCard({
            when: thaiClock(latest.timestamp ?? new Date()),
            status: latest.health_status,
            where: latest.plant_name ?? 'กล้อง',
            summary: `(ทดสอบ) ${latest.diagnosis_summary ?? 'ผลวิเคราะห์ล่าสุด'}`,
            details: latest.diagnosis_details,
            imageUrl: latest.image_path ? `${env.publicUrl}/storage/${latest.image_path}` : undefined,
        })
        : lineText('ทดสอบการแจ้งเตือนจาก PlantoBox สำเร็จ');

    const sent = await lineBroadcast([message]);
    if (sent === 0) return res.status(400).json({ message: 'ยังไม่มีใครแอดเพื่อนบัญชี LINE นี้ หรือแอดก่อนตั้ง webhook ให้ทักแชทบัญชีหนึ่งครั้ง' });
    return res.json({ status: 'success', sent });
});
