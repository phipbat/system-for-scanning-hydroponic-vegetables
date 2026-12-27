import { prisma } from '../lib/prisma.js';
import { aiConfigured, chatCompletion } from '../lib/ai.js';
import { saveBase64Image } from '../lib/storage.js';
import { sendExpoPushNotification, strLimit } from '../services/push.js';
import { snapshotFromCamera } from '../lib/cameraSnapshot.js';
import { env } from '../config/env.js';
import { lineBroadcast, lineResultCard, lineText } from '../lib/line.js';

/**
 * ตั้งเวลาวิเคราะห์อัตโนมัติ
 *
 * เดิมงานนี้เป็นของ Python scheduler นอก repo ที่ยิงเข้า POST /api/camera/auto-analysis
 * ซึ่งไม่ได้รันมานานแล้ว ฟีเจอร์จึงตายไปเฉยๆ ย้ายมาทำในเซิร์ฟเวอร์ Node เองจะได้ไม่ต้องพึ่งอะไรอีก
 *
 * ทุกๆ 1 นาทีจะกวาดดูว่ากล้องตัวไหนถึงเวลาที่ตั้งไว้แล้ว
 * แล้วดึงภาพ → ส่งให้ AI (URU AI Space) → บันทึกผล → แจ้งเตือนเจ้าของถ้าพบปัญหา
 *
 * เวลาเก็บเป็น JSON array ของ "HH:MM" (เวลาไทย) ในคอลัมน์ auto_times
 */

const PROMPT = `วิเคราะห์ภาพแปลงผักไฮโดรโปนิกส์ทั้งแปลงจากกล้องวงจรปิด ประเมินภาพรวมของทั้งแปลง ไม่ใช่ผักต้นเดียว
- plant_name = ชนิดผักที่ปลูกในแปลง
- health_status = สุขภาพโดยรวมของทั้งแปลง ถ้ามีบางส่วนของแปลงมีปัญหาให้บอกใน diagnosis_details ว่าตรงไหน
- ความสูง ความกว้างพุ่ม ความกว้างใบ จำนวนใบ น้ำหนักสด = ค่าเฉลี่ยต่อต้นในแปลง
- สัดส่วนสีใบ = ของทั้งแปลง
- diagnosis_summary = สรุปสภาพทั้งแปลงสั้นๆ เช่น ความสม่ำเสมอของการเติบโต จุดที่ผิดปกติ
- diagnosis_details = บรรทัดแรกชื่อปัญหาที่พบ (ไม่มีปัญหาให้เขียน "ไม่พบปัญหา") บรรทัด "อาการ:" คั่นด้วยจุลภาค
- recommendations = คำแนะนำการดูแลแปลงที่ทำได้จริง 3 ข้อพอดี สั้น กระชับ ข้อละไม่เกิน 1 ประโยค
ตอบกลับด้วย JSON เท่านั้น ไม่มีข้อความอื่น:
{
  "is_vegetable": true,
  "plant_name": "ชื่อพืชภาษาไทย",
  "health_status": "Healthy" | "Warning" | "Danger",
  "confidence": 0,
  "diagnosis_summary": "สรุปสั้นๆ ภาษาไทย",
  "diagnosis_details": "ปัญหาที่พบ\\nอาการ: ...",
  "recommendations": ["คำแนะนำข้อ 1", "คำแนะนำข้อ 2", "คำแนะนำข้อ 3"],
  "plant_height": 0,
  "canopy_width": 0,
  "leaf_width": 0,
  "leaf_count": 0,
  "fresh_weight_with_root": 0,
  "color_green_dark": 0,
  "color_green_light": 0,
  "color_yellow": 0,
  "color_brown": 0,
  "leaf_colors": [{ "hex": "#000000", "share": 0, "label": "ชื่อสีภาษาไทย" }],
  "problem": "ชื่อปัญหาหลัก 1 บรรทัด หรือ Normal",
  "symptoms": ["อาการ 1", "อาการ 2"],
  "cause": "สาเหตุที่เป็นไปได้ 1 ประโยค",
  "prevention": ["วิธีป้องกัน 1", "วิธีป้องกัน 2"],
  "color_summary": "สรุปความหมายของสีใบ 1-2 ประโยค",
  "health_score": 0,
  "affected_area": 0,
  "growth_stage": "ต้นกล้า / กำลังเติบโต / พร้อมเก็บเกี่ยว",
  "next_check_days": 3,
  "spots": [{ "image": 1, "box_2d": [0, 0, 0, 0], "label": "จุดผิดปกติ", "severity": "Warning" }]
}
health_score = คะแนนสุขภาพ 0-100, affected_area = % พื้นที่ใบผิดปกติ
spots = จุดผิดปกติบนภาพ สูงสุด 6 จุด box_2d = [ymin, xmin, ymax, xmax] สเกล 0-1000 ไม่มีให้ส่ง []
สัดส่วนสีรวมกันได้ 100 ถ้าประเมินค่าไหนไม่ได้ให้ใส่ 0
ถ้าในภาพไม่มีผักหรือต้นพืชให้วิเคราะห์ (เช่น ภาพมืด เบลอ กล้องหันผิดทาง มีสิ่งบัง) ให้ "is_vegetable": false
และให้ diagnosis_summary บอกสั้นๆ ว่าเห็นอะไรในภาพแทน`;

/** "วันนี้ 18:00 น." / "พรุ่งนี้ 08:00 น." ของรอบถัดไปตามตาราง ไม่มีตาราง = null */
const nextRunLabel = (raw: string | null | undefined, after: Date): string | null => {
    const next = nextRunAt(raw, after);
    if (!next) return null;
    const dayOf = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
    const day = dayOf(next) === dayOf(after) ? 'วันนี้' : 'พรุ่งนี้';
    return `${day} ${thaiClock(next)} น.`;
};

/** ถามผลวิเคราะห์จาก AI แล้วแกะ JSON ออกมา */
const askAI = async (imageBase64: string): Promise<Record<string, any> | null> => {
    if (!aiConfigured()) return null;

    let text: string;
    try {
        text = await chatCompletion([{
            role: 'user',
            content: [
                { type: 'text', text: PROMPT },
                { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            ],
        }], { temperature: 0.4, maxTokens: 4096 });
    } catch {
        return null;
    }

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

const STATUS_TH: Record<string, string> = { Healthy: 'ปกติ', Warning: 'ควรเฝ้าระวัง', Danger: 'พบความผิดปกติ' };

/** รายละเอียดที่เก็บ: "ปัญหา\nอาการ: a, b\nแก้ไข: x, y, z" แอปแยกกลับเป็นการ์ดได้ (จุลภาคในข้อความถูกเอาออก) */
const buildDetails = (parsed: Record<string, any>): string | null => {
    const base = parsed.diagnosis_details
        ? String(parsed.diagnosis_details).split('\n').filter(l => !l.trim().startsWith('แก้ไข:')).join('\n').trim()
        : '';
    const recs = (Array.isArray(parsed.recommendations) ? parsed.recommendations : [])
        .map((r: unknown) => String(r ?? '').replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .slice(0, 3);
    const out = [base, recs.length ? `แก้ไข: ${recs.join(', ')}` : ''].filter(Boolean).join('\n');
    return out || null;
};

/** ส่งการ์ดผลวิเคราะห์เต็มเข้า LINE: รูป แดชบอร์ดค่าวัด สีใบ ปัญหา และคำแนะนำ 3 ข้อ */
const sendLineResult = async (camera: any, data: Record<string, unknown>, noVegetable: boolean, auto: boolean, when: string) => {
    const num = (k: string) => (data[k] == null ? null : Number(data[k]));
    await lineBroadcast([lineResultCard({
        when,
        status: String(data.health_status ?? 'Healthy'),
        where: `แปลง ${String(camera.name)}`,
        heading: auto ? 'ถ่ายภาพแปลงอัตโนมัติ' : 'วิเคราะห์ทั้งแปลง (สั่งจากแอป)',
        plantName: noVegetable ? null : String(data.plant_name ?? ''),
        confidence: num('confidence'),
        summary: String(data.diagnosis_summary ?? 'วิเคราะห์เสร็จแล้ว'),
        details: data.diagnosis_details ? String(data.diagnosis_details) : null,
        measures: noVegetable ? null : {
            height: num('plant_height'), canopy: num('canopy_width'), leaf: num('leaf_width'),
            leafCount: num('leaf_count'), weight: num('fresh_weight_with_root'),
        },
        colors: noVegetable ? null : {
            greenDark: num('color_green_dark'), greenLight: num('color_green_light'),
            yellow: num('color_yellow'), brown: num('color_brown'),
        },
        imageUrl: data.image_path ? `${env.publicUrl}/storage/${String(data.image_path)}` : undefined,
        nextRun: nextRunLabel(camera.auto_times, new Date(Date.now() + 60_000)),
        noVegetable,
    })]);
};

/**
 * แจ้งผลรอบถ่ายอัตโนมัติ: เก็บลงหน้าการแจ้งเตือน และส่ง push พร้อมรูปถ้าเครื่องลงทะเบียนไว้
 * หัวข้อขึ้นต้นด้วย "ถ่ายภาพอัตโนมัติ" เสมอ แอปใช้คำนี้แยกจากแจ้งเตือนอื่น
 */
const notifyAutoResult = async (camera: any, analysis: any, data: Record<string, unknown>, noVegetable: boolean, when: string) => {
    if (!camera.user_id) return;
    const owner = await prisma.users.findUnique({ where: { id: camera.user_id }, select: { id: true, push_token: true } });
    if (!owner) return;

    const status = String(data.health_status ?? 'Healthy');
    const label = noVegetable ? 'ไม่พบผักในภาพ' : STATUS_TH[status] ?? status;
    const title = `ถ่ายภาพอัตโนมัติ ${when} น. · ${label}`;
    const where = `แปลง ${String(camera.name)}`;
    // บอกด้วยว่าจะถ่ายอีกทีเมื่อไร (นับหลังรอบนี้ไป 1 นาที กันได้รอบเดิมซ้ำ)
    const nextRun = nextRunLabel(camera.auto_times, new Date(Date.now() + 60_000));
    const body = strLimit(
        `${where}: ${String(data.diagnosis_summary ?? 'วิเคราะห์เสร็จแล้ว')}${nextRun ? ` · รอบถัดไป ${nextRun}` : ''}`,
        160,
    );
    const imageUrl = data.image_path ? `${env.publicUrl}/storage/${String(data.image_path)}` : undefined;

    const now = new Date();
    const notification = await prisma.notifications.create({
        data: {
            user_id: owner.id,
            camera_analysis_id: analysis.id,
            title,
            message: body,
            type: status === 'Danger' ? 'danger' : status === 'Warning' ? 'warning' : 'info',
            is_read: false,
            created_at: now,
            updated_at: now,
        },
    });

    // ส่งเข้า LINE ทุกคนที่แอดเพื่อนบัญชีแจ้งเตือนไว้ (ปิดแอปอยู่ก็ได้รับ)
    await sendLineResult(camera, data, noVegetable, true, when).catch(error => console.error('[line] ส่งผลไม่สำเร็จ:', error));

    if (owner.push_token) {
        await sendExpoPushNotification([owner.push_token], title, body, {
            type: 'auto_analysis',
            analysisId: Number(analysis.id),
            notificationId: Number(notification.id),
            cameraId: Number(camera.id),
            healthStatus: status,
        }, imageUrl);
    }
};

/** วิเคราะห์กล้องหนึ่งตัวหนึ่งรอบ */
/** source: 'Auto Schedule' = ตามเวลาที่ตั้ง, 'Camera Manual' = กดวิเคราะห์ในแอป */
// slot = เวลารอบที่ตั้งไว้ (ถ่ายตามเวลา) ใช้เป็นเวลาที่แสดงในแจ้งเตือน ตรงกับที่ผู้ใช้ตั้ง
const runForCamera = async (camera: any, source = 'Auto Schedule', slot?: Date): Promise<any | null> => {
    const image = await snapshotFromCamera(camera, true, true);
    // เวลาที่ถ่ายภาพจริง (AI ใช้เวลาวิเคราะห์อีกราว 30-60 วินาที ไม่ใช่เวลาที่ถ่าย)
    const capturedAt = new Date();
    const when = thaiClock(slot ?? capturedAt);
    if (!image) {
        console.warn(`[auto] กล้อง ${camera.name} ดึงภาพไม่ได้ ข้ามรอบนี้`);
        return null;
    }

    const base64 = image.toString('base64');
    const parsed = await askAI(base64);
    if (!parsed) {
        console.warn(`[auto] กล้อง ${camera.name} วิเคราะห์ไม่สำเร็จ ข้ามรอบนี้`);
        return null;
    }

    // กล้อง 1 ตัว = แปลง 1 แปลง ผลเป็นของทั้งแปลง (camera_id) ไม่ผูกกับต้นรายต้น
    // ต้นรายต้น (P-xxxx) เป็นของการสแกนเดี่ยวด้วยมือถือในแท็บวิเคราะห์

    // AI บอกว่าภาพนี้ไม่มีผักให้วิเคราะห์ (มืด เบลอ หันผิดทาง) เก็บไว้ในประวัติแปลงให้เห็นรูป
    // แต่ไม่เก็บค่าวัด กราฟการเติบโตของแปลงจะได้ไม่มีค่าศูนย์หรือค่ามั่วโผล่มา
    const noVegetable = parsed.is_vegetable === false;

    const data: Record<string, unknown> = {
        user_id: camera.user_id,
        camera_id: camera.id,
        plant_id: null,
        plant_name: noVegetable ? String(camera.name ?? 'แปลง') : String(parsed.plant_name ?? camera.name ?? 'ไม่ระบุ'),
        health_status: noVegetable ? 'Warning' : String(parsed.health_status ?? 'Healthy'),
        diagnosis_summary: noVegetable
            ? `ไม่พบผักในภาพ${parsed.diagnosis_summary ? `: ${String(parsed.diagnosis_summary)}` : ''}`
            : parsed.diagnosis_summary ? String(parsed.diagnosis_summary) : null,
        diagnosis_details: noVegetable
            ? 'ไม่พบผักในภาพ\nแก้ไข: ตรวจมุมกล้องให้เห็นแปลงผัก, เพิ่มแสงหรือเลี่ยงแสงย้อน, เอาสิ่งที่บังต้นผักออกแล้ววิเคราะห์ใหม่'
            : buildDetails(parsed),
        severity: !noVegetable && parsed.health_status === 'Healthy' ? 'Normal' : 'Warning',
        source,
        image_path: await saveBase64Image(base64, 'auto'),
        timestamp: capturedAt,
    };

    for (const field of noVegetable ? [] : DECIMAL_FIELDS) {
        const num = Number(parsed[field]);
        if (Number.isFinite(num) && num !== 0) data[field] = num;
    }
    const leafCount = Number(parsed.leaf_count);
    if (!noVegetable && Number.isFinite(leafCount) && leafCount > 0) data.leaf_count = Math.trunc(leafCount);
    if (!noVegetable && Array.isArray(parsed.leaf_colors)) data.leaf_colors = JSON.stringify(parsed.leaf_colors);
    // ผลเต็มไว้ให้หน้ารายละเอียดแสดงเหมือนหน้าสแกน (คะแนน ระยะเติบโต จุดบนภาพ ...)
    if (!noVegetable) {
        const keep = ['problem', 'symptoms', 'recommendations', 'cause', 'prevention', 'color_summary',
            'health_score', 'affected_area', 'growth_stage', 'next_check_days', 'spots'];
        data.result_json = JSON.stringify(Object.fromEntries(keep.filter(k => parsed[k] !== undefined).map(k => [k, parsed[k]])));
    }

    const analysis = await prisma.camera_analyses.create({ data: data as any });

    // รอบตั้งเวลา: แจ้งในแอป + push + LINE
    // กดวิเคราะห์เองในแอป: เห็นผลในแอปอยู่แล้ว ส่งผลเต็มเข้า LINE อย่างเดียว
    if (source === 'Auto Schedule') {
        await notifyAutoResult(camera, analysis, data, noVegetable, when).catch(error =>
            console.error('[auto] ส่งแจ้งเตือนไม่สำเร็จ:', error));
    } else {
        await sendLineResult(camera, data, noVegetable, false, when).catch(error =>
            console.error('[line] ส่งผลไม่สำเร็จ:', error));
    }

    console.log(`[auto] กล้อง ${camera.name} -> ${data.health_status} (analysis ${Number(analysis.id)})`);
    return analysis;
};

/** สั่งวิเคราะห์กล้องตัวนี้เดี๋ยวนี้ ใช้ตอนผู้ใช้กดปุ่มเอง */
export const analyzeCameraNow = (camera: any) => runForCamera(camera, 'Camera Manual');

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

/**
 * เวลาที่ผู้ใช้ตั้งเป็นเวลาไทย แต่ Cloudflare รันด้วยนาฬิกา UTC
 * ถ้าใช้ getHours() ตรงๆ ตั้ง 08:00 จะไปถ่ายตอน 15:00 ไทย จึงต้องแปลงเป็นเวลาไทยก่อนเสมอ
 * ประเทศไทยไม่มีเวลาออมแสง ใช้ +7 ชั่วโมงตายตัวได้
 */
const TH_OFFSET_MS = 7 * 60 * 60 * 1000;

/** ถ้าถึงเวลาแล้วดึงภาพไม่ได้ (เน็ตหลุด, อุโมงค์รีสตาร์ท, AI ช้า) ให้ลองใหม่ทุกนาทีภายในช่วงนี้ */
const RETRY_WINDOW_MS = 15 * 60 * 1000;

/** เวลาไทย "HH:MM" ของ Date นี้ */
export const thaiClock = (date: Date) => {
    const t = new Date(date.getTime() + TH_OFFSET_MS);
    return `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
};

/** แปลง "HH:MM" เวลาไทยของวันที่ dayOffset (0 = วันนี้, -1 = เมื่อวาน) เป็นเวลาจริง */
const slotAt = (time: string, now: Date, dayOffset: number): Date => {
    const t = new Date(now.getTime() + TH_OFFSET_MS);
    const [hh, mm] = time.split(':').map(Number);
    const utc = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + dayOffset, hh, mm);
    return new Date(utc - TH_OFFSET_MS);
};

/** รอบที่ถึงเวลาแล้วแต่ยังไม่ได้ทำ (ภายในช่วงลองใหม่) คืนเวลาของรอบนั้น */
/** จองรอบไว้แล้วถือว่ากำลังทำอยู่ช่วงนี้ เกินนี้แปลว่ารอบนั้นโดนตัดกลางทาง (Worker ค้าง/ถูกปิด) ให้ลองใหม่ */
const CLAIM_STALE_MS = 3 * 60 * 1000;

/** รอบที่อยู่ในช่วงลองใหม่ (ยังไม่ดูว่าทำสำเร็จหรือยัง) */
const slotsInWindow = (times: string[], now: Date): Date[] => {
    const list: Date[] = [];
    for (const time of times) {
        // ดูเมื่อวานด้วย เผื่อรอบ 23:55 ที่ลองใหม่ข้ามเที่ยงคืน
        for (const day of [0, -1]) {
            const slot = slotAt(time, now, day);
            const late = now.getTime() - slot.getTime();
            if (late >= 0 && late < RETRY_WINDOW_MS) list.push(slot);
        }
    }
    return list.sort((a, b) => a.getTime() - b.getTime());
};

/**
 * รอบนี้เคยทำเสร็จหรือยัง (มีผลหรือแจ้งเตือนของรอบนี้)
 * ใช้เฉพาะตอนการจองค้างนานผิดปกติ (Worker ถูกตัดกลางทาง) จะได้ลองใหม่เฉพาะรอบที่ไม่เคยสำเร็จจริง
 * เดิมดูแค่ผลในฐานข้อมูล ผู้ใช้ลบผลทิ้ง ระบบนึกว่ายังไม่ถ่ายแล้วถ่ายซ้ำนอกเวลา
 */
const slotDone = async (camera: any, slot: Date) => {
    const analysis = await prisma.camera_analyses.findFirst({
        where: { camera_id: camera.id, source: 'Auto Schedule', timestamp: { gte: slot } },
        select: { id: true },
    });
    if (analysis) return true;
    if (!camera.user_id) return false;
    const notified = await prisma.notifications.findFirst({
        where: { user_id: camera.user_id, created_at: { gte: slot }, message: { contains: `แปลง ${String(camera.name)}` } },
        select: { id: true },
    });
    return !!notified;
};

/** รอบถัดไปของตาราง (ใช้แสดงในแอป) */
export const nextRunAt = (raw: string | null | undefined, now = new Date()): Date | null => {
    const times = parseAutoTimes(raw);
    let best: Date | null = null;
    for (const time of times) {
        for (const day of [0, 1]) {
            const slot = slotAt(time, now, day);
            if (slot.getTime() > now.getTime() && (!best || slot < best)) best = slot;
        }
    }
    return best;
};

const notifyFailure = async (camera: any, slot: Date) => {
    if (!camera.user_id) return;
    const title = 'ถ่ายภาพอัตโนมัติไม่สำเร็จ';
    const nextRun = nextRunLabel(camera.auto_times, new Date(Date.now() + 60_000));
    const message = `รอบ ${thaiClock(slot)} น. ของ${camera.name} ดึงภาพหรือวิเคราะห์ไม่ได้ ตรวจว่ากล้องและการเชื่อมต่อยังทำงานอยู่${nextRun ? `\nรอบถัดไป ${nextRun}` : ''}`;
    const now = new Date();
    await prisma.notifications.create({
        data: { user_id: camera.user_id, title, message, type: 'warning', is_read: false, created_at: now, updated_at: now },
    });
    await lineBroadcast([lineText(`${title}\n${message}`)]).catch(error => console.error('[line] ส่งแจ้งล้มเหลวไม่สำเร็จ:', error));
    const owner = await prisma.users.findUnique({ where: { id: camera.user_id }, select: { push_token: true } });
    if (owner?.push_token) {
        await sendExpoPushNotification([owner.push_token], title, message, { type: 'auto_analysis_failed', cameraId: Number(camera.id) });
    }
};

/** กล้องตัวไหนถึงเวลาที่ตั้งไว้แล้วบ้าง เรียกทุก 1 นาทีจาก Cron Trigger */
export const runDueCameras = async (): Promise<number> => {
    const cameras = await prisma.cameras.findMany({
        where: { auto_times: { not: null }, status: 'active' },
    });

    const now = new Date();
    let ran = 0;

    for (const camera of cameras) {
        const times = parseAutoTimes(camera.auto_times);
        const previous = camera.auto_last_run_at ?? null;

        let slot: Date | null = null;
        for (const candidate of slotsInWindow(times, now)) {
            // บันทึกตารางหลังเวลารอบนี้ = ไม่ถ่ายย้อนหลัง
            if (camera.updated_at && camera.updated_at.getTime() > candidate.getTime()) continue;
            // จองรอบนี้ (หรือรอบหลังกว่า) ไปแล้ว = ทำแล้วหรือกำลังทำ ข้ามไปดูรอบถัดไป ไม่หยุดทั้งกล้อง
            if (previous && previous.getTime() >= candidate.getTime()) {
                const stale = now.getTime() - previous.getTime() >= CLAIM_STALE_MS;
                if (!stale || await slotDone(camera, candidate)) continue;
            }
            slot = candidate;
            break;
        }
        if (!slot) continue;

        // จองรอบนี้ก่อน ถ้า tick อื่นจองไปแล้ว (ค่าเปลี่ยนไป) จะได้ 0 แถวและข้าม กันถ่ายซ้ำ
        const claimed = await prisma.cameras.updateMany({
            where: { id: camera.id, auto_last_run_at: previous },
            data: { auto_last_run_at: now },
        });
        if (claimed.count === 0) continue;

        let ok = false;
        try {
            ok = !!(await runForCamera(camera, 'Auto Schedule', slot));
        } catch (error) {
            console.error(`[auto] กล้อง ${camera.name} ล้มเหลว:`, error);
        }

        if (ok) {
            ran += 1;
            continue;
        }

        const lastChance = now.getTime() - slot.getTime() >= RETRY_WINDOW_MS - 60_000;
        if (lastChance) {
            // หมดเวลาลองใหม่ เก็บสถานะว่าทำรอบนี้แล้ว และบอกผู้ใช้ว่ารอบนี้พลาด
            console.warn(`[auto] กล้อง ${camera.name} รอบ ${thaiClock(slot)} ล้มเหลวทั้งหมด`);
            await notifyFailure(camera, slot).catch(() => {});
        } else {
            // คืนค่าเดิม นาทีหน้าจะลองใหม่
            await prisma.cameras.update({ where: { id: camera.id }, data: { auto_last_run_at: previous } });
        }
    }

    return ran;
};

// บน Cloudflare ไม่มี setInterval ที่รันค้างไว้ได้ ใช้ Cron Trigger ทุก 1 นาที (ดู wrangler.jsonc)
// แล้วเรียก runDueCameras() จาก scheduled handler ใน index.ts แทน
