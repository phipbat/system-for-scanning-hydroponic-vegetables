import { httpServerHandler } from 'cloudflare:node';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { catchAsync } from './lib/asyncRoutes.js';

import { authRouter } from './routes/auth.js';
import { userRouter } from './routes/user.js';
import { cameraRouter } from './routes/cameras.js';
import { plantRouter } from './routes/plants.js';
import { farmRouter } from './routes/farms.js';
import { notificationRouter } from './routes/notifications.js';
import { chatRouter } from './routes/chats.js';
import { dashboardRouter } from './routes/dashboard.js';
import { aiRouter } from './routes/ai.js';
import { lineRouter } from './routes/line.js';
import { agentRouter } from './routes/agent.js';
import { runDueCameras } from './services/autoAnalysis.js';
import { markStaleAgents } from './lib/agent.js';
import { getStoredFile } from './lib/storage.js';

const app = express();

app.use(cors());
// webhook ของ LINE ต้องได้ body ดิบไปตรวจลายเซ็น จึงต้องอยู่ก่อน express.json
app.use('/api/line', catchAsync(lineRouter));
// ภาพ base64 จากแอปมีขนาดใหญ่ ต้องขยายเพดานจากค่าเริ่มต้น 100kb
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// เสิร์ฟไฟล์ที่อัปโหลดจาก KV ให้ URL เหมือนเดิมกับ Laravel (/storage/analyses/xxx.jpg)
app.get('/storage/*key', async (req, res) => {
    const key = decodeURIComponent(req.path.replace(/^\/storage\//, ''));
    if (!key || key.includes('..')) return res.status(404).end();

    const file = await getStoredFile(key);
    if (!file) return res.status(404).end();

    // ชื่อไฟล์สุ่มไม่ซ้ำ เนื้อไฟล์ไม่เปลี่ยน ให้แคชได้ยาว
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.end(Buffer.from(file.body));
});

app.get('/api/health', async (_req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return res.json({ status: 'ok', database: 'connected' });
    } catch {
        return res.status(503).json({ status: 'error', database: 'disconnected' });
    }
});

// ครอบทุก route ด้วย catchAsync กัน error จาก handler แบบ async
// ไปโผล่เป็น unhandled rejection แล้วทำให้ process ตายทั้งตัว
app.use('/api/agent', catchAsync(agentRouter));
app.use('/api/auth', catchAsync(authRouter));
app.use('/api/user', catchAsync(userRouter));
app.use('/api/plants', catchAsync(plantRouter));
app.use('/api/farms', catchAsync(farmRouter));
app.use('/api/notifications', catchAsync(notificationRouter));
app.use('/api/chats', catchAsync(chatRouter));
// แอปมือถือเรียก AI ผ่านตรงนี้ key จะได้อยู่แค่ที่เซิร์ฟเวอร์
app.use('/api/ai', catchAsync(aiRouter));
// dashboardRouter ถือ /api/dashboard และ /api/dashboard/history
app.use('/api/dashboard', catchAsync(dashboardRouter));
// cameraRouter ถือทั้ง /api/cameras, /api/camera/* และ /api/camera-alerts
app.use('/api', catchAsync(cameraRouter));

app.use((_req, res) => {
    res.status(404).json({ message: 'Not Found' });
});

app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(error);
    res.status(500).json({
        message: env.isProduction ? 'Server Error' : error.message,
    });
});

// Cloudflare Workers: ใช้ Express ตัวเดิม listen ที่พอร์ตสมมติ แล้วให้ httpServerHandler ส่ง request เข้าพอร์ตนั้น
app.listen(8080);

export default {
    ...httpServerHandler({ port: 8080 }),

    /** Cron Trigger ทุก 1 นาที (wrangler.jsonc) แทน setInterval ของเซิร์ฟเวอร์ Node */
    async scheduled(_controller: ScheduledController, _env: unknown, ctx: ExecutionContext) {
        ctx.waitUntil(
            runDueCameras().catch(error => console.error('[auto] รอบตรวจล้มเหลว:', error)),
        );
        ctx.waitUntil(markStaleAgents().catch(error => console.error('[agent] ตรวจสถานะล้มเหลว:', error)));
    },
};
