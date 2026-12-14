import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { catchAsync } from './lib/asyncRoutes.js';

import { authRouter } from './routes/auth.js';
import { userRouter } from './routes/user.js';
import { cameraRouter } from './routes/cameras.js';
import { plantRouter } from './routes/plants.js';
import { notificationRouter } from './routes/notifications.js';
import { chatRouter } from './routes/chats.js';
import { dashboardRouter } from './routes/dashboard.js';
import { startAutoAnalysis } from './services/autoAnalysis.js';

const app = express();

app.use(cors());
// ภาพ base64 จากแอปมีขนาดใหญ่ ต้องขยายเพดานจากค่าเริ่มต้น 100kb
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(morgan(env.isProduction ? 'combined' : 'dev'));

// เสิร์ฟไฟล์ที่อัปโหลด ให้ URL เหมือนเดิมกับ Laravel (/storage/analyses/xxx.jpg)
app.use('/storage', express.static(env.storageDir));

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
app.use('/api/auth', catchAsync(authRouter));
app.use('/api/user', catchAsync(userRouter));
app.use('/api/plants', catchAsync(plantRouter));
app.use('/api/notifications', catchAsync(notificationRouter));
app.use('/api/chats', catchAsync(chatRouter));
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

const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`PlantoEye server ทำงานที่ http://0.0.0.0:${env.port}`);
    console.log(`โฟลเดอร์ไฟล์อัปโหลด: ${env.storageDir}`);
    startAutoAnalysis();
});

const shutdown = async () => {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
};

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection (เซิร์ฟเวอร์ยังทำงานต่อ):', reason);
});

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
