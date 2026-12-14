// อ่านค่าจาก .env ซึ่ง git ไม่เก็บ — ไฟล์นี้ถูก commit ขึ้น repo
// ถ้าฝัง key ไว้ตรงนี้เหมือนเดิม key จะติดไปกับประวัติ git ทุกครั้ง
export const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

// gemini-2.5-flash ถูกปิดสำหรับ API key ที่สร้างใหม่แล้ว (Google ตอบ 404)
export const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-3.6-flash';

// สร้าง URL สำหรับใช้งานกับ API อัตโนมัติ
export const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

/**
 * ดึงข้อความจากคำตอบของ Gemini
 *
 * รุ่น 3.x คืน content.parts มาได้หลายชิ้น และบางชิ้นเป็นร่องรอยการคิด (thought)
 * โค้ดเดิมอ่านแค่ parts[0].text จึงได้ข้อความไม่ครบ บางครั้งได้ท่อนคิดแทนคำตอบจริง
 * ทำให้ข้อความในแชทขึ้นกลางประโยค
 *
 * ตัวนี้ตัด part ที่เป็น thought ทิ้ง แล้วต่อ text ที่เหลือทั้งหมดเข้าด้วยกัน
 */
export const extractGeminiText = (data: any): string => {
    const parts: any[] = data?.candidates?.[0]?.content?.parts ?? [];
    return parts
        .filter(part => part && part.thought !== true && typeof part.text === 'string')
        .map(part => part.text)
        .join('')
        .trim();
};
