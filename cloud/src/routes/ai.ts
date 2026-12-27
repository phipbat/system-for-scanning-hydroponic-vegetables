 import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { AIError, chatCompletion, fromGeminiContents, GeminiContent } from '../lib/ai.js';

export const aiRouter = Router();

aiRouter.use(requireAuth);

/**
 * POST /api/ai/generate
 * ให้แอปมือถือเรียก AI ผ่านเซิร์ฟเวอร์ (key อยู่ที่เซิร์ฟเวอร์ ไม่ติดไปกับแอป)
 *
 * รับ body แบบ Gemini generateContent ที่หน้าจอเดิมส่งอยู่แล้ว { contents, generationConfig }
 * และตอบกลับเป็นรูปแบบ Gemini { candidates[0].content.parts[].text }
 * หน้าจอเดิม (แชท / วิเคราะห์ภาพ / กล้องสด) จึงแทบไม่ต้องแก้
 */
aiRouter.post('/generate', async (req, res) => {
    const contents: GeminiContent[] = Array.isArray(req.body?.contents) ? req.body.contents : [];
    if (contents.length === 0) {
        return res.status(422).json({ error: { message: 'ไม่มีข้อความที่จะส่งให้ AI' } });
    }

    const config = req.body?.generationConfig ?? {};
    try {
        const text = await chatCompletion(fromGeminiContents(contents), {
            temperature: typeof config.temperature === 'number' ? config.temperature : undefined,
            maxTokens: typeof config.maxOutputTokens === 'number' ? config.maxOutputTokens : undefined,
        });
        return res.json({ candidates: [{ content: { role: 'model', parts: [{ text }] } }] });
    } catch (error) {
        const message = error instanceof AIError ? error.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI';
        if (!(error instanceof AIError)) console.error('AI generate error:', error);
        return res.status(502).json({ error: { message } });
    }
});
