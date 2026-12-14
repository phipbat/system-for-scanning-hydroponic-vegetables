import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { saveBase64Image } from '../lib/storage.js';
import { sendExpoPushNotification, strLimit } from '../services/push.js';
import { snapshotFromCamera } from '../lib/cameraSnapshot.js';

/**
 * ตั้งเวลาวิเคราะห์อัตโนมัติ
 *
 * เดิมงานนี้เป็นของ Python scheduler นอก repo ที่ยิงเข้า POST /api/camera/auto-analysis
 * ซึ่งไม่ได้รันมานานแล้ว ฟีเจอร์จึงตายไปเฉยๆ ย้ายมาทำในเซิร์ฟเวอร์ Node เองจะได้ไม่ต้องพึ่งอะไรอีก
 *
 * ทุกๆ 1 นาทีจะกวาดดูว่ากล้องตัวไหนถึงเวลาที่ตั้งไว้แล้ว
 * แล้วดึงภาพ → ส่งให้ Gemini → บันทึกผล → แจ้งเตือนเจ้าของถ้าพบปัญหา
 *
 * เวลาเก็บเป็น JSON array ของ "HH:MM" ในคอลัมน์ auto_times เทียบกับนาฬิกาของเครื่องที่รันเซิร์ฟเวอร์
 */

const TICK_MS = 60_000;

const PROMPT = `วิเคราะห์ภาพพืชผักไฮโดรโปนิกส์จากกล้องวงจรปิด ตอบกลับด้วย JSON เท่านั้น ไม่มีข้อความอื่น:
{
  "plant_name": "ชื่อพืชภาษาไทย",
  "health_status": "Healthy" | "Warning" | "Danger",
  "confidence": 0,
  "diagnosis_summary": "สรุปสั้นๆ ภาษาไทย",
  "diagnosis_details": "ปัญหาที่พบ\\nอาการ: ...\\nแก้ไข: ...",
  "plant_height": 0,
  "canopy_width": 0,
  "leaf_width": 0,
  "leaf_count": 0,
  "fresh_weight_with_root": 0,
  "color_green_dark": 0,
  "color_green_light": 0,
  "color_yellow": 0,
  "color_brown": 0,
  "leaf_colors": [{ "hex": "#000000", "share": 0, "label": "ชื่อสีภาษาไทย" }]
}
สัดส่วนสีรวมกันได้ 100 ถ้าประเมินค่าไหนไม่ได้ให้ใส่ 0`;

/** ถามผลวิเคราะห์จาก Gemini แล้วแกะ JSON ออกมา */
const askGemini = async (imageBase64: string): Promise<Record<string, any> | null> => {
    if (!env.geminiApiKey) return null;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${env.geminiApiKey}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                parts: [
                    { text: PROMPT },
                    { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
                ],
            }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
        }),
    });

    if (!response.ok) return null;

    const json: any = await response.json();
    // รุ่นที่มี thinking คืน parts มาหลายชิ้น ต้องตัดชิ้นที่เป็นร่องรอยการคิดทิ้งแล้วต่อกัน
    const text = (json?.candidates?.[0]?.content?.parts ?? [])
        .filter((part: any) => part && part.thought !== true && typeof part.text === 'string')
        .map((part: any) => part.text)
        .join('');

    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;

    try {
        return JSON.parse(match[0]);
    } catch {
        return null;
    }
};

const DECIMAL_FIELDS = [
    'plant_height', 'canopy_width', 'leaf_width', 'fresh_weight_with_root',
    'confidence', 'color_green_dark', 'color_green_light', 'color_yellow', 'color_brown',
] as const;

/** วิเคราะห์กล้องหนึ่งตัวหนึ่งรอบ */
const runForCamera = async (camera: any): Promise<any | null> => {
    const image = await snapshotFromCamera(camera);
    if (!image) {
        console.warn(`[auto] กล้อง ${camera.name} ดึงภาพไม่ได้ ข้ามรอบนี้`);
        return null;
    }

    const base64 = image.toString('base64');
    const parsed = await askGemini(base64);
    if (!parsed) {
        console.warn(`[auto] กล้อง ${camera.name} วิเคราะห์ไม่สำเร็จ ข้ามรอบนี้`);
        return null;
    }

    const data: Record<string, unknown> = {
        user_id: camera.user_id,
        camera_id: camera.id,
        plant_name: String(parsed.plant_name ?? camera.name ?? 'ไม่ระบุ'),
        health_status: String(parsed.health_status ?? 'Healthy'),
        diagnosis_summary: parsed.diagnosis_summary ? String(parsed.diagnosis_summary) : null,
        diagnosis_details: parsed.diagnosis_details ? String(parsed.diagnosis_details) : null,
        severity: parsed.health_status === 'Healthy' ? 'Normal' : 'Warning',
        source: 'Auto Schedule',
        image_path: await saveBase64Image(base64, 'auto'),
        timestamp: new Date(),
    };

    for (const field of DECIMAL_FIELDS) {
        const num = Number(parsed[field]);
        if (Number.isFinite(num) && num !== 0) data[field] = num;
    }
    const leafCount = Number(parsed.leaf_count);
    if (Number.isFinite(leafCount) && leafCount > 0) data.leaf_count = Math.trunc(leafCount);
    if (Array.isArray(parsed.leaf_colors)) data.leaf_colors = JSON.stringify(parsed.leaf_colors);

    const analysis = await prisma.camera_analyses.create({ data: data as any });

    // แจ้งเตือนเฉพาะเจ้าของกล้อง ไม่ใช่ทุกคนในระบบเหมือนเส้นทางเดิม
    const owner = camera.user_id
        ? await prisma.users.findUnique({ where: { id: camera.user_id }, select: { id: true, push_token: true } })
        : null;
    if (!owner) return analysis;

    const isDanger = data.health_status === 'Danger';
    const isWarning = data.health_status === 'Warning';
    const title = isDanger ? 'ตรวจพบความผิดปกติ' : isWarning ? 'พืชต้องเฝ้าระวัง' : 'ตรวจสุขภาพพืชแล้ว ปกติ';
    const body = strLimit(String(data.diagnosis_summary ?? camera.name), 80);

    if (owner.push_token) {
        await sendExpoPushNotification([owner.push_token], title, body, {
            type: 'auto_analysis',
            analysisId: Number(analysis.id),
            healthStatus: data.health_status,
        });
    }

    const now = new Date();
    await prisma.notifications.create({
        data: {
            user_id: owner.id,
            camera_analysis_id: analysis.id,
            title,
            message: body,
            type: isDanger ? 'danger' : isWarning ? 'warning' : 'info',
            is_read: false,
            created_at: now,
            updated_at: now,
        },
    });

    console.log(`[auto] กล้อง ${camera.name} -> ${data.health_status} (analysis ${Number(analysis.id)})`);
    return analysis;
};

/** สั่งวิเคราะห์กล้องตัวนี้เดี๋ยวนี้ ใช้ตอนผู้ใช้กดปุ่มเอง */
export const analyzeCameraNow = runForCamera;

/** อ่านรายการเวลาที่ตั้งไว้ออกมาเป็น "HH:MM" ที่ใช้ได้จริง */
export const parseAutoTimes = (raw?: string | null): string[] => {
    if (!raw) return [];
    try {
        const list = JSON.parse(raw);
        if (!Array.isArray(list)) return [];
        return list
            .filter((t: any) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
            .sort();
    } catch {
        return [];
    }
};

const clockOf = (date: Date) =>
    `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

/** กล้องตัวไหนถึงเวลาที่ตั้งไว้แล้วบ้าง */
export const runDueCameras = async (): Promise<number> => {
    const cameras = await prisma.cameras.findMany({
        where: { auto_times: { not: null }, status: 'active' },
    });

    const now = new Date();
    const nowClock = clockOf(now);
    let ran = 0;

    for (const camera of cameras) {
        const times = parseAutoTimes(camera.auto_times);
        if (!times.includes(nowClock)) continue;

        // กันยิงซ้ำในนาทีเดียวกัน เผื่อ tick เหลื่อมกันหรือเซิร์ฟเวอร์รีสตาร์ท
        const last = camera.auto_last_run_at;
        if (last && clockOf(last) === nowClock && last.toDateString() === now.toDateString()) continue;

        await prisma.cameras.update({
            where: { id: camera.id },
            data: { auto_last_run_at: new Date() },
        });

        try {
            await runForCamera(camera);
            ran += 1;
        } catch (error) {
            console.error(`[auto] กล้อง ${camera.name} ล้มเหลว:`, error);
        }
    }

    return ran;
};

export const startAutoAnalysis = (): void => {
    setInterval(() => {
        runDueCameras().catch(error => console.error('[auto] รอบตรวจล้มเหลว:', error));
    }, TICK_MS).unref();

    console.log('ตัวตั้งเวลาวิเคราะห์อัตโนมัติเริ่มทำงานแล้ว (ตรวจทุก 1 นาที)');
};
