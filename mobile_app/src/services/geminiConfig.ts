import { API_BASE_URL, getToken } from './api';

/*
 * AI ทั้งหมดเรียกผ่านเซิร์ฟเวอร์ของเรา (POST /api/ai/generate)
 * เซิร์ฟเวอร์ส่งต่อไปที่ URU AI Space (https://aispace.uru.ac.th) ด้วย key ที่เก็บเป็น Worker secret
 * key จึงไม่ติดไปกับแอป (EXPO_PUBLIC_* ทุกตัวถูกฝังลงในแอป ใครแกะแอปก็เห็น)
 *
 * เซิร์ฟเวอร์รับ/ตอบรูปแบบเดียวกับ Gemini generateContent หน้าจอเดิมจึงส่ง body แบบเดิมได้
 */
export const GEMINI_API_URL = `${API_BASE_URL}/api/ai/generate`;

/** header สำหรับเรียก AI ต้องแนบ token ผู้ใช้ เพราะเซิร์ฟเวอร์ให้เฉพาะคนที่ล็อกอินแล้ว */
export const aiHeaders = async (): Promise<Record<string, string>> => {
    const token = await getToken();
    return {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
};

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
