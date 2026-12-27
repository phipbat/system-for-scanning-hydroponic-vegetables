import { env as cfEnv } from 'cloudflare:workers';
import crypto from 'node:crypto';

/**
 * แจ้งเตือนผ่าน LINE Official Account (Messaging API)
 *
 * LINE Notify ปิดบริการแล้ว (31 มี.ค. 2025) จึงใช้บัญชี LINE OA แทน
 * - ความลับสองตัวตั้งด้วย `wrangler secret put`: LINE_CHANNEL_ACCESS_TOKEN, LINE_CHANNEL_SECRET
 * - ใครแอดเพื่อนหรือทักบัญชีนี้ LINE จะยิง webhook มาที่ /api/line/webhook แล้วเราจดชื่อไว้เป็นผู้รับ
 * - รายชื่อผู้รับเก็บใน KV (binding FILES) คีย์ line/recipients ไม่ต้องเพิ่มตารางในฐานข้อมูล
 */

const RECIPIENTS_KEY = 'line/recipients';
const API = 'https://api.line.me/v2/bot';

export type LineRecipient = { userId: string; name?: string; addedAt: string };

const token = () => process.env.LINE_CHANNEL_ACCESS_TOKEN ?? '';
const secret = () => process.env.LINE_CHANNEL_SECRET ?? '';
const kv = (): KVNamespace => (cfEnv as any).FILES;

export const lineConfigured = () => !!token();

/** ตรวจว่า webhook มาจาก LINE จริง (ลายเซ็น HMAC-SHA256 ของ body ด้วย channel secret) */
export const verifyLineSignature = (rawBody: Buffer, signature?: string): boolean => {
    if (!secret() || !signature) return false;
    const expected = crypto.createHmac('sha256', secret()).update(rawBody).digest('base64');
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export const getRecipients = async (): Promise<LineRecipient[]> => {
    try {
        const raw = await kv().get(RECIPIENTS_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
};

const saveRecipients = (list: LineRecipient[]) => kv().put(RECIPIENTS_KEY, JSON.stringify(list));

/** เพิ่มผู้รับ คืน true ถ้าเป็นคนใหม่ */
export const addRecipient = async (userId: string): Promise<boolean> => {
    const list = await getRecipients();
    if (list.some(r => r.userId === userId)) return false;
    let name: string | undefined;
    try {
        const res = await fetch(`${API}/profile/${userId}`, { headers: { Authorization: `Bearer ${token()}` } });
        if (res.ok) name = ((await res.json()) as any).displayName;
    } catch { /* ไม่มีชื่อก็ได้ */ }
    list.push({ userId, name, addedAt: new Date().toISOString() });
    await saveRecipients(list);
    return true;
};

export const removeRecipient = async (userId: string) => {
    const list = await getRecipients();
    const next = list.filter(r => r.userId !== userId);
    if (next.length !== list.length) await saveRecipients(next);
};

const call = async (path: string, body: unknown) => {
    const res = await fetch(`${API}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`LINE ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
};

export const lineReply = (replyToken: string, messages: unknown[]) => call('/message/reply', { replyToken, messages });

/** ส่งหาผู้รับทุกคน คืนจำนวนคนที่ส่ง (ยังไม่ตั้งค่า หรือยังไม่มีใครแอดเพื่อน = 0) */
export const lineBroadcast = async (messages: unknown[]): Promise<number> => {
    if (!lineConfigured()) return 0;
    const ids = (await getRecipients()).map(r => r.userId);
    if (ids.length === 0) return 0;
    for (let i = 0; i < ids.length; i += 500) {
        await call('/message/multicast', { to: ids.slice(i, i + 500), messages });
    }
    return ids.length;
};

export const lineText = (text: string) => ({ type: 'text', text: text.slice(0, 4900) });

const STATUS_META: Record<string, { text: string; color: string; bg: string }> = {
    Healthy: { text: 'ปกติ', color: '#15803D', bg: '#E8F5E9' },
    Warning: { text: 'ควรเฝ้าระวัง', color: '#B45309', bg: '#FFF3E0' },
    Danger: { text: 'พบความผิดปกติ', color: '#DC2626', bg: '#FDEDED' },
};

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const fmtNum = (v: number | null | undefined, digits = 1) => {
    if (v == null || !Number.isFinite(v) || v === 0) return '-';
    return Number.isInteger(v) ? String(v) : v.toFixed(digits).replace(/\.0$/, '');
};

/** "ปัญหา\nอาการ: a, b\nแก้ไข: x, y, z" -> ส่วนต่างๆ แบบเดียวกับที่แอปแยก */
const splitDetails = (text?: string | null) => {
    let problem = '';
    let symptoms: string[] = [];
    let recs: string[] = [];
    for (const raw of (text ?? '').replace(/[*#`_]/g, '').split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        const list = (v: string) => v.split(/[,;]\s*/).map(x => x.trim()).filter(Boolean);
        if (line.startsWith('อาการ:')) symptoms = list(line.slice(6));
        else if (line.startsWith('แก้ไข:')) recs = list(line.slice(6));
        else if (!problem) problem = line;
    }
    return { problem, symptoms, recs: recs.slice(0, 3) };
};

const tile = (label: string, value: string, unit: string) => ({
    type: 'box', layout: 'vertical', flex: 1, backgroundColor: '#F8FAFC', cornerRadius: '10px',
    paddingTop: '8px', paddingBottom: '8px', paddingStart: '4px', paddingEnd: '4px',
    contents: [
        { type: 'text', text: label, size: 'xxs', color: '#64748B', align: 'center', weight: 'bold' },
        { type: 'text', text: value, size: 'md', color: '#1A1A2E', align: 'center', weight: 'bold', margin: 'xs' },
        { type: 'text', text: unit, size: 'xxs', color: '#94A3B8', align: 'center' },
    ],
});

const sectionTitle = (text: string) => ({ type: 'text', text, size: 'sm', weight: 'bold', color: '#1A1A2E', margin: 'xl' });

/** การ์ดผลวิเคราะห์ทั้งแปลง: รูป สถานะ แดชบอร์ดค่าวัด สีใบ ปัญหา และคำแนะนำ 3 ข้อ แบบหน้าวิเคราะห์ในแอป */
export const lineResultCard = (opts: {
    when: string;
    status: string;
    where: string;
    summary: string;
    details?: string | null;
    imageUrl?: string;
    /** "วันนี้ 18:00 น." */
    nextRun?: string | null;
    /** AI ไม่พบผักในภาพ */
    noVegetable?: boolean;
    heading?: string;
    plantName?: string | null;
    confidence?: number | null;
    measures?: { height: number | null; canopy: number | null; leaf: number | null; leafCount: number | null; weight: number | null } | null;
    colors?: { greenDark: number | null; greenLight: number | null; yellow: number | null; brown: number | null } | null;
}) => {
    const meta = opts.noVegetable
        ? { text: 'ไม่พบผักในภาพ', color: '#B45309', bg: '#FFF3E0' }
        : STATUS_META[opts.status] ?? STATUS_META.Healthy;
    const { problem, symptoms, recs } = splitDetails(opts.details);

    const body: any[] = [
        { type: 'text', text: opts.heading ?? 'ถ่ายภาพแปลงอัตโนมัติ', size: 'xs', color: '#64748B' },
        { type: 'text', text: `${opts.when} น.`, size: 'xl', weight: 'bold', color: '#1A1A2E', margin: 'xs' },
        {
            type: 'box', layout: 'horizontal', margin: 'md', spacing: 'sm',
            contents: [
                {
                    type: 'box', layout: 'vertical', flex: 0, backgroundColor: meta.bg, cornerRadius: '12px',
                    paddingStart: '10px', paddingEnd: '10px', paddingTop: '3px', paddingBottom: '3px',
                    contents: [{ type: 'text', text: meta.text, size: 'xs', weight: 'bold', color: meta.color }],
                },
                { type: 'text', text: clip(opts.where, 40), size: 'xs', color: '#64748B', gravity: 'center', wrap: false },
            ],
        },
    ];

    if (opts.plantName) {
        body.push({
            type: 'box', layout: 'horizontal', margin: 'lg',
            contents: [
                { type: 'text', text: clip(opts.plantName, 40), size: 'md', weight: 'bold', color: '#1B5E20', flex: 1 },
                ...(opts.confidence ? [{ type: 'text', text: `แม่นยำ ${fmtNum(opts.confidence, 0)}%`, size: 'xs', color: '#64748B', align: 'end', gravity: 'center', flex: 0 }] : []),
            ],
        });
    }
    body.push({ type: 'text', text: clip(opts.summary, 300), size: 'sm', color: '#1A1A2E', wrap: true, margin: 'md' });

    // แดชบอร์ดค่าวัด (ค่าเฉลี่ยต่อต้น) 2 แถว
    if (opts.measures) {
        const m = opts.measures;
        body.push(sectionTitle('ค่าเฉลี่ยต่อต้นในแปลง'));
        body.push({
            type: 'box', layout: 'horizontal', spacing: 'sm', margin: 'md',
            contents: [tile('สูง', fmtNum(m.height), 'ซม.'), tile('พุ่ม', fmtNum(m.canopy), 'ซม.'), tile('ใบกว้าง', fmtNum(m.leaf), 'ซม.')],
        });
        body.push({
            type: 'box', layout: 'horizontal', spacing: 'sm', margin: 'sm',
            contents: [tile('จำนวนใบ', fmtNum(m.leafCount, 0), 'ใบ'), tile('น้ำหนักสด', fmtNum(m.weight), 'กรัม')],
        });
    }

    // สัดส่วนสีใบ เป็นแถบสีเดียวกับในแอป
    const c = opts.colors;
    const parts = c ? [
        { label: 'เขียวเข้ม', v: c.greenDark ?? 0, color: '#1B5E20' },
        { label: 'เขียวอ่อน', v: c.greenLight ?? 0, color: '#81C784' },
        { label: 'เหลือง', v: c.yellow ?? 0, color: '#F2C94C' },
        { label: 'น้ำตาล', v: c.brown ?? 0, color: '#8D6E63' },
    ].filter(x => x.v > 0) : [];
    if (parts.length) {
        body.push(sectionTitle('สัดส่วนสีใบ'));
        body.push({
            type: 'box', layout: 'horizontal', margin: 'md', height: '10px', cornerRadius: '5px',
            contents: parts.map(x => ({ type: 'box', layout: 'vertical', flex: Math.max(1, Math.round(x.v)), backgroundColor: x.color, contents: [] })),
        });
        body.push({
            type: 'box', layout: 'horizontal', margin: 'sm', spacing: 'sm',
            contents: parts.map(x => ({ type: 'text', text: `${x.label} ${fmtNum(x.v, 0)}%`, size: 'xxs', color: '#64748B', flex: 1, wrap: true })),
        });
    }

    // ปัญหาที่พบ
    if (problem || symptoms.length) {
        body.push({ type: 'separator', margin: 'xl', color: '#E2E8F0' });
        body.push(sectionTitle('ปัญหาที่พบ'));
        if (problem) body.push({ type: 'text', text: clip(problem, 200), size: 'sm', color: '#1A1A2E', wrap: true, margin: 'sm' });
        if (symptoms.length) {
            body.push({ type: 'text', text: clip(`อาการ: ${symptoms.join(' · ')}`, 300), size: 'xs', color: '#475569', wrap: true, margin: 'sm' });
        }
    }

    // คำแนะนำ 3 ข้อ
    if (recs.length) {
        body.push(sectionTitle('คำแนะนำ'));
        recs.forEach((r, i) => body.push({
            type: 'box', layout: 'horizontal', margin: 'md', spacing: 'md',
            contents: [
                {
                    type: 'box', layout: 'vertical', flex: 0, width: '22px', height: '22px', cornerRadius: '11px',
                    backgroundColor: '#EAF6EC', justifyContent: 'center', alignItems: 'center',
                    contents: [{ type: 'text', text: String(i + 1), size: 'xs', weight: 'bold', color: '#2E7D32', align: 'center' }],
                },
                { type: 'text', text: clip(r, 160), size: 'sm', color: '#1A1A2E', wrap: true, flex: 1, gravity: 'center' },
            ],
        }));
    }

    const bubble: any = {
        type: 'bubble',
        size: 'mega',
        body: { type: 'box', layout: 'vertical', paddingAll: '18px', contents: body },
        footer: {
            type: 'box', layout: 'vertical', paddingAll: '14px', paddingTop: '0px', spacing: 'sm',
            contents: [
                ...(opts.nextRun ? [{
                    type: 'box', layout: 'horizontal', backgroundColor: '#F1F8F2', cornerRadius: '10px',
                    paddingAll: '10px',
                    contents: [
                        { type: 'text', text: 'รอบถัดไป', size: 'xs', color: '#64748B', flex: 0 },
                        { type: 'text', text: opts.nextRun, size: 'sm', weight: 'bold', color: '#1B5E20', align: 'end' },
                    ],
                }] : []),
                { type: 'text', text: 'ดูกราฟและประวัติทั้งหมดได้ในแอป PlantoBox', size: 'xxs', color: '#94A3B8', align: 'center' },
            ],
        },
    };
    if (opts.imageUrl) {
        bubble.hero = {
            type: 'image', url: opts.imageUrl, size: 'full', aspectRatio: '16:9', aspectMode: 'cover',
            action: { type: 'uri', uri: opts.imageUrl },
        };
    }

    return {
        type: 'flex',
        altText: clip(`${opts.heading ?? 'ถ่ายภาพอัตโนมัติ'} ${opts.when} น. · ${meta.text} · ${opts.summary}${opts.nextRun ? ` · รอบถัดไป ${opts.nextRun}` : ''}`, 380),
        contents: bubble,
    };
};
