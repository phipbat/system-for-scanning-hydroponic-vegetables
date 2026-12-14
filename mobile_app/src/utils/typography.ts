// ตัวช่วยจัดการฟอนต์ทั้งแอป — ใช้ร่วมกันระหว่าง CustomText และ CustomTextInput

// ใช้ IBM Plex Sans Thai แบบ Looped = ตัวอักษรไทยมีหัว
export const FONT_FAMILY = {
    regular: 'IBMPlexSansThaiLooped_400Regular',
    medium: 'IBMPlexSansThaiLooped_500Medium',
    semiBold: 'IBMPlexSansThaiLooped_600SemiBold',
    bold: 'IBMPlexSansThaiLooped_700Bold',
} as const;

/**
 * แปลง fontWeight จาก StyleSheet เดิม → ชื่อไฟล์ฟอนต์จริง
 * แยก 500 / 600 / 700+ ออกจากกัน เพื่อให้ลำดับความสำคัญของตัวหนังสือไม่แบนเป็นก้อนเดียว
 */
export const resolveFontFamily = (weight?: string | number): string => {
    const w = weight === undefined || weight === null ? '400' : String(weight);

    switch (w) {
        case '100':
        case '200':
        case '300':
        case '400':
        case 'normal':
            return FONT_FAMILY.regular;
        case '500':
            return FONT_FAMILY.medium;
        case '600':
            return FONT_FAMILY.semiBold;
        case '700':
        case '800':
        case '900':
        case 'bold':
            return FONT_FAMILY.bold;
        default:
            return FONT_FAMILY.regular;
    }
};

/**
 * ระยะห่างบรรทัดสำหรับภาษาไทย
 * สระบน/ล่างและวรรณยุกต์ต้องการที่มากกว่าภาษาอังกฤษ ไม่งั้นจะดูอัดแน่น
 * ตัวอักษรใหญ่ใช้ตัวคูณน้อยลง เพราะหัวเรื่องไม่ต้องการช่องไฟมากเท่าเนื้อความ
 */
export const thaiLineHeight = (fontSize?: number): number | undefined => {
    if (!fontSize || typeof fontSize !== 'number') return undefined;
    const ratio = fontSize >= 24 ? 1.35 : fontSize >= 18 ? 1.45 : 1.55;
    return Math.round(fontSize * ratio);
};
