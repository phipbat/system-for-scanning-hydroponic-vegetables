import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { serialize } from '../lib/serialize.js';
import { saveBase64Image, deleteStoredFile } from '../lib/storage.js';
import { requireAuth } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { snapshotFromCamera } from '../lib/cameraSnapshot.js';
import { analyzeCameraNow } from '../services/autoAnalysis.js';
import { sendExpoPushNotification, strLimit } from '../services/push.js';

export const cameraRouter = Router();

/* ------------------------------------------------------------------ */
/* เส้นทางสาธารณะ — ไม่ต้องยืนยันตัวตน (เหมือน Laravel เดิม)              */
/* ------------------------------------------------------------------ */


// GET /api/camera/snapshot/:id?
const getSnapshot = async (req: any, res: any) => {
    const id = req.params.id;
    const camera = id
        ? await prisma.cameras.findUnique({ where: { id: BigInt(id) } })
        : await prisma.cameras.findFirst({ orderBy: { id: 'asc' } });

    if (!camera || !camera.stream_url) {
        return res.status(404).json({ error: 'Camera not found or no stream URL' });
    }

    const sendImage = (buffer: Buffer) => {
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return res.send(buffer);
    };

    // ต่อกล้องตรงก่อน เพราะ Python server อยู่นอกโปรเจกต์และมักไม่ได้รัน
    // ?quality=high ให้ลอง main stream ก่อน ใช้ตอนดูเต็มจอที่อยากได้ภาพคมกว่า
    const direct = await snapshotFromCamera(camera, req.query.quality === 'high');
    if (direct) return sendImage(direct);

    // ยังเผื่อไว้สำหรับเครื่องที่รัน Python server อยู่จริง
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5_000);

        const url = `${env.pythonServerUrl}/snapshot?url=${encodeURIComponent(camera.stream_url)}`;
        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);

        if (response.ok) return sendImage(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
        console.error('Python Snapshot Error:', error);
    }

    return res.status(502).json({ error: 'ดึงภาพจากกล้องไม่สำเร็จ ตรวจสอบ IP และรหัสผ่านของกล้อง' });
};

cameraRouter.get('/camera/snapshot/:id?', getSnapshot);

// GET /api/camera/mjpeg/:id? — ต่อท่อสตรีมตรงจาก Python
cameraRouter.get('/camera/mjpeg/:id?', async (req, res) => {
    const id = req.params.id;
    const camera = id
        ? await prisma.cameras.findUnique({ where: { id: BigInt(id) } })
        : await prisma.cameras.findFirst({ orderBy: { id: 'asc' } });

    if (!camera) return res.status(404).json({ error: 'Camera not found' });

    try {
        const upstream = await fetch(`${env.pythonServerUrl}/video_feed`);
        if (!upstream.ok || !upstream.body) {
            return res.status(502).json({ error: 'Python server not responding' });
        }

        res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'multipart/x-mixed-replace; boundary=frame');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');

        const reader = upstream.body.getReader();
        req.on('close', () => reader.cancel().catch(() => {}));

        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (!res.write(Buffer.from(value))) {
                await new Promise(resolve => res.once('drain', resolve));
            }
        }
        res.end();
    } catch (error) {
        console.error('MJPEG Stream Error:', error);
        if (!res.headersSent) res.status(500).json({ error: 'Stream failed' });
    }
});

// GET /api/camera/live-viewer/:id? — หน้า HTML ที่ WebView ในแอปเปิด
cameraRouter.get('/camera/live-viewer/:id?', async (req, res) => {
    const id = req.params.id;
    const camera = id
        ? await prisma.cameras.findUnique({ where: { id: BigInt(id) } })
        : await prisma.cameras.findFirst({ orderBy: { id: 'asc' } });

    if (!camera) return res.status(404).send('Camera not found');

    // ยิงผ่าน endpoint ของเราเอง ซึ่งต่อกล้องตรงด้วย Digest Auth
    // ของเดิมชี้ไปพอร์ต 5000 ของ Python server ที่อยู่นอกโปรเจกต์ ไม่ได้รันก็จอดำ
    const host = `${req.protocol}://${req.get('host')}`;
    // โหมดเต็มจอเรียกมาพร้อม ?quality=high ต้องส่งต่อให้ endpoint ภาพนิ่งด้วย
    const quality = req.query.quality === 'high' ? '&quality=high' : '';
    // ภาพกล้องเป็น 16:9 แต่จอมือถือแนวนอนกว้างกว่านั้น
    // contain = เห็นครบแต่มีขอบดำ / cover = เต็มจอแต่ตัดขอบบนล่างนิดหน่อย
    const objectFit = req.query.fit === 'cover' ? 'cover' : 'contain';
    const snapshotBase = `${host}/api/camera/snapshot/${camera.id}`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(`<html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0">
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
            #canvas { display: none; width: 100%; height: 100%; object-fit: ${objectFit}; }
            .status { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
                      color: #fff; text-align: center; font-family: sans-serif; width: 90%; }
            .status p { margin: 8px 0; }
            .icon { font-size: 48px; }
            .sub { font-size: 12px; opacity: 0.5; }
        </style>
    </head>
    <body>
        <canvas id="canvas"></canvas>
        <div id="loading" class="status">
            <p class="icon">&#128225;</p>
            <p>กำลังเชื่อมต่อกล้อง...</p>
        </div>
        <div id="error" class="status" style="display:none;">
            <p class="icon">&#128247;</p>
            <p>กล้องไม่ตอบสนอง</p>
            <p class="sub">ตรวจสอบว่ากล้องออนไลน์ และ IP กับรหัสผ่านถูกต้อง</p>
        </div>
        <script>
            var canvas  = document.getElementById('canvas');
            var ctx     = canvas.getContext('2d');
            var loading = document.getElementById('loading');
            var err     = document.getElementById('error');
            var base    = ${JSON.stringify(snapshotBase)};
            var tick    = 0;
            var started = false;

            function loadNext() {
                var img = new Image();
                img.onload = function() {
                    if (!started) {
                        started = true;
                        canvas.width  = img.naturalWidth  || 640;
                        canvas.height = img.naturalHeight || 480;
                        loading.style.display = 'none';
                        canvas.style.display  = 'block';
                    }
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    // รอบถัดไปเริ่มทันทีที่ภาพก่อนหน้าวาดเสร็จ
                    // เดิมหน่วงอีก 200ms ทุกเฟรม รวมกับเวลาโหลดแล้วเหลือราว 2 เฟรมต่อวินาที จึงดูกระตุก
                    setTimeout(loadNext, 40);
                };
                img.onerror = function() {
                    if (!started) {
                        loading.style.display = 'none';
                        err.style.display     = 'block';
                    }
                    setTimeout(loadNext, 1000);
                };
                img.src = base + '?t=' + (++tick) + ${JSON.stringify(quality)};
            }

            setTimeout(function() {
                if (!started) {
                    loading.style.display = 'none';
                    err.style.display     = 'block';
                }
            }, 10000);

            loadNext();
        </script>
    </body>
</html>`);
});

// POST /api/camera/auto-analysis — Python scheduler ยิงเข้ามา ป้องกันด้วย secret
cameraRouter.post('/camera/auto-analysis', async (req, res) => {
    if (req.body?.secret !== env.autoAnalysisSecret) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const { secret, image_base64, ...rest } = req.body ?? {};

    const data: Record<string, unknown> = { ...rest };
    if (typeof image_base64 === 'string' && image_base64.length > 0) {
        data.image_path = await saveBase64Image(image_base64, 'auto');
    }

    const analysis = await prisma.camera_analyses.create({
        data: {
            ...(buildAnalysisData(data)),
            timestamp: new Date(),
            source: 'Auto Schedule',
        },
    });

    const isDanger = rest.health_status === 'Danger';
    const title = isDanger ? '⚠️ ตรวจพบความผิดปกติ!' : '✅ ตรวจสอบสุขภาพพืชปกติ';
    const body = strLimit(String(rest.diagnosis_summary ?? ''), 80);

    const users = await prisma.users.findMany({
        where: { push_token: { not: null } },
        select: { id: true, push_token: true },
    });

    await sendExpoPushNotification(
        users.map(u => u.push_token!).filter(Boolean),
        title,
        body,
        {
            type: 'auto_analysis',
            analysisId: Number(analysis.id),
            healthStatus: rest.health_status ?? 'Healthy',
        },
    );

    if (users.length > 0) {
        const now = new Date();
        await prisma.notifications.createMany({
            data: users.map(u => ({
                user_id: u.id,
                camera_analysis_id: analysis.id,
                title,
                message: body,
                type: isDanger ? 'danger' : 'info',
                is_read: false,
                created_at: now,
                updated_at: now,
            })),
        });
    }

    return res.json({ status: 'success', id: Number(analysis.id) });
});

/* ------------------------------------------------------------------ */
/* เส้นทางที่ต้องยืนยันตัวตน                                              */
/* ------------------------------------------------------------------ */

const protectedRouter = Router();
protectedRouter.use(requireAuth);

/** เลือกเฉพาะคอลัมน์ที่มีจริงในตาราง camera_analyses และแปลงชนิดให้ถูก */
const ANALYSIS_STRINGS = [
    'plant_name', 'identified_species', 'health_status', 'diagnosis_summary',
    'diagnosis_details', 'recommendation', 'severity', 'source', 'image_path',
    'leaf_colors', // JSON string: รหัสสีใบสำหรับพล็อตบน CIE 1931
] as const;

const ANALYSIS_DECIMALS = [
    'ph_value', 'ec_value', 'plant_height', 'canopy_width',
    'leaf_width', 'fresh_weight_with_root', 'confidence',
    // สัดส่วนสีใบ (%) จากการวิเคราะห์ภาพ
    'color_green_dark', 'color_green_light', 'color_yellow', 'color_brown',
] as const;

function buildAnalysisData(input: Record<string, unknown>) {
    const out: Record<string, unknown> = {};

    for (const key of ANALYSIS_STRINGS) {
        if (input[key] !== undefined && input[key] !== null) out[key] = String(input[key]);
    }
    for (const key of ANALYSIS_DECIMALS) {
        if (input[key] !== undefined && input[key] !== null && input[key] !== '') {
            const num = Number(input[key]);
            if (!Number.isNaN(num)) out[key] = num;
        }
    }
    if (input.leaf_count !== undefined && input.leaf_count !== null && input.leaf_count !== '') {
        const num = Number(input.leaf_count);
        if (!Number.isNaN(num)) out.leaf_count = Math.trunc(num);
    }
    for (const key of ['camera_id', 'plant_id'] as const) {
        if (input[key] !== undefined && input[key] !== null && input[key] !== '') {
            out[key] = BigInt(Number(input[key]));
        }
    }

    // plant_name เป็น NOT NULL ในฐานข้อมูล
    if (out.plant_name === undefined) out.plant_name = 'ไม่ระบุ';
    if (out.health_status === undefined) out.health_status = 'Healthy';

    return out as any;
}

// GET /api/camera-alerts?camera_id=
protectedRouter.get('/camera-alerts', async (req, res) => {
    const cameraId = req.query.camera_id;

    const analyses = await prisma.camera_analyses.findMany({
        // เดิมไม่กรองเจ้าของเลย ทุกคนเห็นผลสแกนของทุกคน และลบของตัวเองแล้วรายการก็ยังไม่ว่าง
        where: {
            user_id: req.user!.id,
            ...(cameraId ? { camera_id: BigInt(Number(cameraId)) } : {}),
        },
        orderBy: { timestamp: 'desc' },
        include: { camera_analysis_images: { orderBy: { sort_order: 'asc' } } },
    });

    return res.json({ status: 'success', data: serialize(analyses) });
});

// GET /api/cameras
protectedRouter.get('/cameras', async (req, res) => {
    const farmId = req.query.farm_id;

    const cameras = await prisma.cameras.findMany({
        where: {
            user_id: req.user!.id,
            ...(farmId ? { farm_id: BigInt(Number(farmId)) } : {}),
        },
        orderBy: { id: 'asc' },
    });

    return res.json({ status: 'success', data: serialize(cameras) });
});

// POST /api/cameras
protectedRouter.post('/cameras', async (req, res) => {
    const parsed = z.object({
        name: z.string({ required_error: 'กรุณาระบุชื่อกล้อง' }).min(1).max(255),
        stream_url: z.string().nullable().optional(),
    }).safeParse(req.body);

    if (!parsed.success) {
        return res.status(422).json({ message: parsed.error.errors[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
    }

    // ผูกกล้องกับฟาร์มของผู้ใช้ ถ้ายังไม่มีฟาร์มให้สร้างให้อัตโนมัติ
    const now = new Date();
    let farm = await prisma.farms.findFirst({ where: { user_id: req.user!.id } });
    if (!farm) {
        farm = await prisma.farms.create({
            data: {
                user_id: req.user!.id,
                name: 'ฟาร์มของฉัน',
                status: 'active',
                created_at: now,
                updated_at: now,
            },
        });
    }

    const camera = await prisma.cameras.create({
        data: {
            user_id: req.user!.id,
            farm_id: farm.id,
            name: parsed.data.name,
            stream_url: parsed.data.stream_url ?? '',
            status: 'active',
            created_at: now,
            updated_at: now,
        },
    });

    return res.json({ status: 'success', data: serialize(camera) });
});

// DELETE /api/cameras/:id
// PATCH /api/cameras/:id/schedule — ตั้งเวลาที่ให้วิเคราะห์อัตโนมัติ ส่งลิสต์ว่างเพื่อปิด
protectedRouter.patch('/cameras/:id/schedule', async (req, res) => {
    const parsed = z.object({
        // เวลาเป็นนาฬิกาจริงรูปแบบ 24 ชั่วโมง เช่น ["08:00","18:30"]
        times: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'รูปแบบเวลาต้องเป็น HH:MM')).max(12),
    }).safeParse(req.body);

    if (!parsed.success) {
        return res.status(422).json({
            message: parsed.error.errors[0]?.message ?? 'รูปแบบเวลาไม่ถูกต้อง (ตั้งได้สูงสุด 12 เวลา)',
        });
    }

    const id = BigInt(req.params.id);
    const camera = await prisma.cameras.findFirst({ where: { id, user_id: req.user!.id } });
    if (!camera) return res.status(404).json({ message: 'ไม่พบกล้อง' });

    // ตัดเวลาซ้ำแล้วเรียงให้อ่านง่าย
    const times = [...new Set(parsed.data.times)].sort();

    const updated = await prisma.cameras.update({
        where: { id },
        data: {
            auto_times: times.length > 0 ? JSON.stringify(times) : null,
            auto_last_run_at: null,
            updated_at: new Date(),
        },
    });

    return res.json({ status: 'success', data: serialize(updated) });
});

// POST /api/cameras/:id/analyze-now — สั่งวิเคราะห์เดี๋ยวนี้หนึ่งรอบ ไม่ต้องรอตารางเวลา
protectedRouter.post('/cameras/:id/analyze-now', async (req, res) => {
    const id = BigInt(req.params.id);
    const camera = await prisma.cameras.findFirst({ where: { id, user_id: req.user!.id } });
    if (!camera) return res.status(404).json({ message: 'ไม่พบกล้อง' });

    const analysis = await analyzeCameraNow(camera);
    if (!analysis) {
        return res.status(502).json({ message: 'ดึงภาพหรือวิเคราะห์ไม่สำเร็จ ลองใหม่อีกครั้ง' });
    }

    return res.json({ status: 'success', data: serialize(analysis) });
});

protectedRouter.delete('/cameras/:id', async (req, res) => {
    const id = BigInt(req.params.id);
    const camera = await prisma.cameras.findFirst({ where: { id, user_id: req.user!.id } });
    if (!camera) return res.status(404).json({ message: 'ไม่พบกล้อง' });

    await prisma.cameras.delete({ where: { id } });
    return res.json({ status: 'success', message: 'Camera deleted' });
});

/** จำนวนรูปสูงสุดต่อการวิเคราะห์หนึ่งครั้ง (ถ่ายได้ 4 จุดต่อต้น) */
const MAX_ANALYSIS_IMAGES = 4;

// POST /api/camera/sync-analysis — แอปส่งผลวิเคราะห์ที่สแกนเองขึ้นมา
protectedRouter.post('/camera/sync-analysis', async (req, res) => {
    const { image_base64, images, ...rest } = req.body ?? {};

    // รับได้ทั้งรูปเดียวแบบเดิม (image_base64) และหลายรูปแบบใหม่ (images)
    // แอปเวอร์ชันเก่ายังส่งแบบเดิมมาได้ ไม่ต้องบังคับให้อัปเดตพร้อมกัน
    const incoming: Array<{ base64: string; spot?: number }> = Array.isArray(images)
        ? images
            .filter((item: any) => typeof item?.base64 === 'string' && item.base64.length > 0)
            .slice(0, MAX_ANALYSIS_IMAGES)
            .map((item: any, index: number) => ({ base64: item.base64, spot: Number(item.spot) || index + 1 }))
        : (typeof image_base64 === 'string' && image_base64.length > 0
            ? [{ base64: image_base64, spot: 1 }]
            : []);

    const savedPaths: Array<{ path: string; spot: number }> = [];
    for (const item of incoming) {
        savedPaths.push({ path: await saveBase64Image(item.base64, 'manual'), spot: item.spot ?? 1 });
    }

    const data: Record<string, unknown> = { ...rest };
    // รูปแรกยังลง image_path เหมือนเดิม หน้าจอและข้อมูลเก่าจึงไม่ต้องแก้อะไร
    if (savedPaths[0]) data.image_path = savedPaths[0].path;

    const analysis = await prisma.camera_analyses.create({
        // ผูกเจ้าของไว้ตั้งแต่ตอนสร้าง ไม่งั้นไม่มีทางรู้ว่าแถวไหนของใคร
        data: { ...buildAnalysisData(data), user_id: req.user!.id, timestamp: new Date() },
    });

    if (savedPaths.length > 0) {
        const now = new Date();
        await prisma.camera_analysis_images.createMany({
            data: savedPaths.map((item, index) => ({
                camera_analysis_id: analysis.id,
                image_path: item.path,
                spot: item.spot,
                sort_order: index,
                created_at: now,
                updated_at: now,
            })),
        });
    }

    const withImages = await prisma.camera_analyses.findUnique({
        where: { id: analysis.id },
        include: { camera_analysis_images: { orderBy: { sort_order: 'asc' } } },
    });

    return res.json({ status: 'success', data: serialize(withImages ?? analysis) });
});

// DELETE /api/camera/sync-analysis/:id
protectedRouter.delete('/camera/sync-analysis/:id', async (req, res) => {
    const id = BigInt(req.params.id);
    const analysis = await prisma.camera_analyses.findFirst({
        where: { id, user_id: req.user!.id },
        include: { camera_analysis_images: true },
    });
    if (!analysis) return res.status(404).json({ message: 'ไม่พบรายการ' });

    // ลบไฟล์ให้ครบทุกใบ ไม่งั้นรูปที่ 2-4 จะค้างในดิสก์
    const paths = new Set<string>();
    if (analysis.image_path) paths.add(analysis.image_path);
    for (const image of analysis.camera_analysis_images) paths.add(image.image_path);
    for (const path of paths) await deleteStoredFile(path);

    // camera_analysis_images มี onDelete: Cascade อยู่แล้ว
    await prisma.camera_analyses.delete({ where: { id } });

    return res.json({ status: 'success', message: 'Deleted' });
});

// POST /api/camera/check-deleted-analysis — ให้แอปรู้ว่ารายการไหนถูกลบไปแล้ว
protectedRouter.post('/camera/check-deleted-analysis', async (req, res) => {
    const ids: unknown = req.body?.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
        return res.json({ status: 'success', data: [] });
    }

    const numericIds = ids.map(Number).filter(n => Number.isFinite(n));
    const existing = await prisma.camera_analyses.findMany({
        where: { id: { in: numericIds.map(n => BigInt(n)) } },
        select: { id: true },
    });

    const existingSet = new Set(existing.map(row => Number(row.id)));
    const deleted = numericIds.filter(id => !existingSet.has(id));

    return res.json({ status: 'success', data: deleted });
});

cameraRouter.use(protectedRouter);
