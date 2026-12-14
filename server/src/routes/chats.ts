import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { serialize } from '../lib/serialize.js';
import { requireAuth } from '../middleware/auth.js';
import { env } from '../config/env.js';

export const chatRouter = Router();

chatRouter.use(requireAuth);

/** Laravel ส่ง session พร้อมคีย์ messages (จาก relation) — ต้องคงชื่อนี้ไว้ */
const presentSession = (session: any) => {
    const { chat_messages, ...rest } = session;
    return { ...serialize(rest), messages: serialize(chat_messages ?? []) };
};

// GET /api/chats
chatRouter.get('/', async (req, res) => {
    const sessions = await prisma.chat_sessions.findMany({
        where: { user_id: req.user!.id },
        orderBy: { timestamp: 'desc' },
        include: { chat_messages: { orderBy: { timestamp: 'asc' } } },
    });

    return res.json({ sessions: sessions.map(presentSession) });
});

// GET /api/chats/:id
chatRouter.get('/:id', async (req, res) => {
    const session = await prisma.chat_sessions.findFirst({
        where: { id: req.params.id, user_id: req.user!.id },
        include: { chat_messages: { orderBy: { timestamp: 'asc' } } },
    });

    if (!session) return res.status(404).json({ message: 'ไม่พบบทสนทนา' });

    return res.json({ session: presentSession(session) });
});

// POST /api/chats/sync
chatRouter.post('/sync', async (req, res) => {
    const schema = z.object({
        id: z.string({ required_error: 'กรุณาระบุ id' }).min(1),
        title: z.string({ required_error: 'กรุณาระบุ title' }).min(1),
        lastMessage: z.string().nullable().optional(),
        // บทสนทนาที่เริ่มจากผลสแกนของแปลงไหน ผูกไว้เพื่อให้ถูกลบไปพร้อมแปลงนั้น
        plantId: z.union([z.string(), z.number()]).nullable().optional(),
        timestamp: z.coerce.number({ required_error: 'กรุณาระบุ timestamp' }),
        messages: z.array(z.object({
            id: z.union([z.string(), z.number()]),
            text: z.string().optional(),
            sender: z.enum(['user', 'bot']),
            timestamp: z.coerce.number().optional(),
            imageUri: z.string().nullable().optional(),
            imageBase64: z.string().nullable().optional(),
        })),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    const { id, title, lastMessage, plantId, timestamp, messages } = parsed.data;
    const now = new Date();
    const plantKey = plantId === null || plantId === undefined || plantId === ''
        ? null
        : BigInt(Number(plantId));

    const session = await prisma.chat_sessions.upsert({
        where: { id },
        create: {
            id,
            user_id: req.user!.id,
            plant_id: plantKey,
            title,
            last_message: lastMessage ?? null,
            timestamp: BigInt(Math.trunc(timestamp)),
            created_at: now,
            updated_at: now,
        },
        update: {
            user_id: req.user!.id,
            // ซิงค์รอบหลังอาจไม่ได้ส่ง plantId มา อย่าลบความผูกพันที่ตั้งไว้แล้ว
            ...(plantKey !== null ? { plant_id: plantKey } : {}),
            title,
            last_message: lastMessage ?? null,
            timestamp: BigInt(Math.trunc(timestamp)),
            updated_at: now,
        },
    });

    for (const msg of messages) {
        let imagePath: string | null = null;

        if (msg.imageBase64) {
            const match = /^data:image\/(\w+);base64,/.exec(msg.imageBase64);
            const ext = match ? match[1].toLowerCase() : 'jpg';
            const raw = msg.imageBase64.replace(/^data:image\/\w+;base64,/, '');
            const buffer = Buffer.from(raw, 'base64');

            if (buffer.length > 0) {
                const dir = path.join(env.storageDir, 'chat_images');
                await fs.mkdir(dir, { recursive: true });
                const fileName = `chat_${session.id}_${msg.id}.${ext}`;
                await fs.writeFile(path.join(dir, fileName), buffer);
                imagePath = `storage/chat_images/${fileName}`;
            }
        } else if (msg.imageUri && msg.imageUri.startsWith('http')) {
            // แอปวาดรูปจาก URL เต็ม (http://host:8000/storage/...) แล้วซิงค์กลับมาแบบนั้น
            // ตัดโฮสต์ทิ้งก่อนเก็บ ไม่งั้น path ในฐานข้อมูลจะผูกกับ IP เครื่องที่รันตอนนั้น
            const relative = /\/(storage\/.+)$/.exec(msg.imageUri);
            imagePath = relative ? relative[1] : msg.imageUri;
        }

        const messageId = String(msg.id);
        const messageTimestamp = BigInt(Math.trunc(msg.timestamp ?? Date.now()));

        await prisma.chat_messages.upsert({
            where: { id: messageId },
            create: {
                id: messageId,
                chat_session_id: session.id,
                text: msg.text ?? '',
                sender: msg.sender,
                timestamp: messageTimestamp,
                image_path: imagePath,
                created_at: now,
                updated_at: now,
            },
            update: {
                chat_session_id: session.id,
                text: msg.text ?? '',
                sender: msg.sender,
                timestamp: messageTimestamp,
                ...(imagePath ? { image_path: imagePath } : {}),
                updated_at: now,
            },
        });
    }

    return res.json({
        message: 'Chat session synced successfully',
        session: serialize(session),
    });
});

/**
 * POST /api/chats/:id/message
 * ส่งข้อความจากหน้าเว็บแล้วให้ Gemini ตอบ — พอร์ตมาจาก HistoryController::sendMessage()
 * เรียก Gemini ฝั่งเซิร์ฟเวอร์ API key จึงไม่หลุดไปที่เบราว์เซอร์
 */
chatRouter.post('/:id/message', async (req, res) => {
    const parsed = z.object({
        message: z.string({ required_error: 'กรุณาพิมพ์ข้อความ' }).min(1).max(2000),
    }).safeParse(req.body);

    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    if (!env.geminiApiKey) {
        return res.status(503).json({ message: 'ระบบยังไม่ได้ตั้งค่า API Key สำหรับ AI' });
    }

    const session = await prisma.chat_sessions.findFirst({
        where: { id: req.params.id, user_id: req.user!.id },
        include: { chat_messages: { orderBy: { timestamp: 'asc' } } },
    });
    if (!session) return res.status(404).json({ message: 'ไม่พบบทสนทนา' });

    const now = new Date();
    const nowMs = BigInt(Date.now());
    const userMessage = await prisma.chat_messages.create({
        data: {
            id: `msg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
            chat_session_id: session.id,
            sender: 'user',
            text: parsed.data.message,
            timestamp: nowMs,
            created_at: now,
            updated_at: now,
        },
    });

    // ประกอบบริบทการสนทนาเดิม (ข้อความล้วน ไม่ส่งรูปย้อนหลังเพื่อประหยัด token)
    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [
        { role: 'user', parts: [{ text: 'You are PlantoEye AI, a helpful and expert hydroponic agriculture assistant. Keep your answers concise, clear, and in Thai.' }] },
        { role: 'model', parts: [{ text: 'รับทราบครับ ฉันพร้อมให้คำปรึกษาด้านการเกษตรและฟาร์มไฮโดรโปนิกส์แล้วครับ' }] },
    ];

    for (const msg of session.chat_messages) {
        if (msg.text) {
            contents.push({ role: msg.sender === 'user' ? 'user' : 'model', parts: [{ text: msg.text }] });
        }
    }
    contents.push({ role: 'user', parts: [{ text: parsed.data.message }] });

    let replyText = 'ขออภัย ฉันไม่สามารถประมวลผลคำตอบได้ในขณะนี้';
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${env.geminiApiKey}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents, generationConfig: { temperature: 0.7 } }),
        });

        if (!response.ok) {
            return res.status(502).json({ message: 'เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI' });
        }

        const json: any = await response.json();
        // Gemini 3.x คืน parts มาหลายชิ้น และบางชิ้นเป็นร่องรอยการคิด
        // อ่านแค่ parts[0] จะได้ข้อความไม่ครบ หรือได้ท่อนคิดแทนคำตอบจริง
        const parts: any[] = json?.candidates?.[0]?.content?.parts ?? [];
        const joined = parts
            .filter(part => part && part.thought !== true && typeof part.text === 'string')
            .map(part => part.text)
            .join('')
            .trim();
        if (joined) replyText = joined;
    } catch (error) {
        console.error('Gemini error:', error);
        return res.status(502).json({ message: 'เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI' });
    }

    const botMessage = await prisma.chat_messages.create({
        data: {
            id: `msg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
            chat_session_id: session.id,
            sender: 'bot',
            text: replyText,
            timestamp: BigInt(Date.now()),
            created_at: now,
            updated_at: now,
        },
    });

    await prisma.chat_sessions.update({
        where: { id: session.id },
        data: {
            last_message: replyText.length > 100 ? replyText.slice(0, 100) + '...' : replyText,
            timestamp: BigInt(Date.now()),
            updated_at: now,
        },
    });

    return res.json({
        status: 'success',
        data: { userMessage: serialize(userMessage), botMessage: serialize(botMessage) },
    });
});

// DELETE /api/chats/:id
chatRouter.delete('/:id', async (req, res) => {
    const session = await prisma.chat_sessions.findFirst({
        where: { id: req.params.id, user_id: req.user!.id },
        include: { chat_messages: true },
    });

    if (!session) return res.status(404).json({ message: 'ไม่พบบทสนทนา' });

    for (const msg of session.chat_messages) {
        if (msg.image_path?.startsWith('storage/')) {
            try {
                await fs.unlink(path.join(env.storageDir, msg.image_path.replace(/^storage\//, '')));
            } catch {
                // ไฟล์อาจถูกลบไปแล้ว
            }
        }
    }

    // chat_messages มี onDelete: Cascade อยู่แล้วในฐานข้อมูล
    await prisma.chat_sessions.delete({ where: { id: session.id } });

    return res.json({ message: 'Chat session deleted successfully' });
});
