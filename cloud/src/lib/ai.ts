import { env } from '../config/env.js';
import { env as cfEnv } from 'cloudflare:workers';

/**
 * URU ปฏิเสธคำขอที่ใหญ่เกิน (413 request entity too large) ราว 1-2 MB
 * รูปจากกล้องมือถือเต็มความละเอียดก้อนละหลาย MB จึงวิเคราะห์ไม่ได้
 * ย่อด้วย Cloudflare Images ให้ด้านยาวไม่เกิน 1600 px ก่อนส่ง ถ้ารวมกันยังเกินงบก็ย่อลงอีก
 */
const MAX_TOTAL_B64 = 900_000;
const SMALL_ENOUGH_B64 = 350_000;

const shrinkBase64 = async (data: string, size: number, quality: number): Promise<string> => {
    const images = (cfEnv as any).IMAGES;
    if (!images) return data;
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream();
    const result = await images.input(stream)
        .transform({ width: size, height: size, fit: 'scale-down' })
        .output({ format: 'image/jpeg', quality });
    const out = new Uint8Array(await result.response().arrayBuffer());
    let bin = '';
    for (let i = 0; i < out.length; i += 0x8000) bin += String.fromCharCode(...out.subarray(i, i + 0x8000));
    return btoa(bin);
};

export const shrinkImages = async (messages: OpenAIMessage[]): Promise<OpenAIMessage[]> => {
    const parts = messages.flatMap(m => (Array.isArray(m.content) ? m.content : []))
        .filter((p): p is Extract<OpenAIContentPart, { type: 'image_url' }> => p.type === 'image_url');
    const total = () => parts.reduce((n, p) => n + p.image_url.url.length, 0);
    if (parts.length === 0 || total() <= MAX_TOTAL_B64) return messages;

    // รอบแรก 1600 px รอบถัดไปลดลงจนกว่าจะอยู่ในงบ
    for (const [size, quality] of [[1600, 80], [1200, 72], [900, 65]] as const) {
        for (const p of parts) {
            const [head, data] = p.image_url.url.split(',', 2);
            if (!data || data.length <= SMALL_ENOUGH_B64 / (size === 1600 ? 1 : 2)) continue;
            try {
                p.image_url.url = `data:image/jpeg;base64,${await shrinkBase64(data, size, quality)}`;
            } catch (e) {
                console.error('shrink image failed:', e, head);
            }
        }
        if (total() <= MAX_TOTAL_B64) break;
    }
    return messages;
};

/**
 * เรียก AI ผ่าน URU AI Space (https://aispace.uru.ac.th)
 *
 * API ของ URU เป็นแบบเดียวกับ OpenAI Chat Completions (POST {base}/chat/completions, Bearer key)
 * key เก็บเป็น Worker secret (AI_API_KEY) เท่านั้น แอปมือถือเรียกผ่านเซิร์ฟเวอร์ (/api/ai/generate) key จึงไม่ติดไปกับแอป
 */

type GeminiPart = { text?: string; thought?: boolean; inlineData?: { mimeType?: string; data?: string } };
export type GeminiContent = { role?: string; parts?: GeminiPart[] };

type OpenAIContentPart =
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } };
export type OpenAIMessage = { role: 'system' | 'user' | 'assistant'; content: string | OpenAIContentPart[] };

export class AIError extends Error {}

export const aiConfigured = () => Boolean(env.aiApiKey);

/**
 * แปลง contents แบบ Gemini (ที่โค้ดเดิมทั้งแอปและเซิร์ฟเวอร์ใช้อยู่) เป็น messages แบบ OpenAI
 * role "model" → "assistant", inlineData → image_url แบบ data URL
 */
export const fromGeminiContents = (contents: GeminiContent[]): OpenAIMessage[] =>
    contents.map(content => {
        const parts: OpenAIContentPart[] = [];
        for (const part of content.parts ?? []) {
            if (part.thought) continue;
            if (typeof part.text === 'string' && part.text) parts.push({ type: 'text', text: part.text });
            if (part.inlineData?.data) {
                const mime = part.inlineData.mimeType || 'image/jpeg';
                parts.push({ type: 'image_url', image_url: { url: `data:${mime};base64,${part.inlineData.data}` } });
            }
        }
        const role = content.role === 'model' ? 'assistant' : 'user';
        // ข้อความล้วนส่งเป็น string ธรรมดา รองรับได้ทุกรุ่น
        const onlyText = parts.every(p => p.type === 'text');
        return {
            role,
            content: onlyText ? parts.map(p => (p as { text: string }).text).join('\n') : parts,
        };
    });

/** ส่ง messages ให้ AI แล้วคืนข้อความคำตอบ (ไม่รวมส่วนที่เป็นการคิด) */
export const chatCompletion = async (
    messages: OpenAIMessage[],
    options: { temperature?: number; maxTokens?: number } = {},
): Promise<string> => {
    if (!env.aiApiKey) throw new AIError('ระบบยังไม่ได้ตั้งค่า API Key สำหรับ AI');
    messages = await shrinkImages(messages);

    // AI ช้าผิดปกติก็ตัดทิ้ง ไม่ให้รอบถ่ายอัตโนมัติค้างจน Worker ถูกปิด
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90_000);
    const response = await fetch(`${env.aiBaseUrl}/chat/completions`, {
        signal: controller.signal,
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.aiApiKey}`,
        },
        body: JSON.stringify({
            model: env.aiModel,
            messages,
            stream: false,
            ...(options.temperature !== undefined && { temperature: options.temperature }),
            ...(options.maxTokens !== undefined && { max_tokens: options.maxTokens }),
        }),
    });

    const json: any = await response.json().catch(() => null).finally(() => clearTimeout(timer));
    if (!response.ok) {
        const detail = json?.error?.message ?? json?.message ?? `HTTP ${response.status}`;
        console.error('URU AI error:', response.status, detail);
        if (response.status === 413) throw new AIError('รูปใหญ่เกินไป ลองถ่ายใหม่หรือลดจำนวนรูป');
        throw new AIError('เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI');
    }

    const content = json?.choices?.[0]?.message?.content;
    const text = typeof content === 'string'
        ? content
        : Array.isArray(content)
            ? content.map((p: any) => p?.text ?? '').join('')
            : '';
    return text.trim();
};
