import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get('window');

/**
 * คิดจาก "ด้านสั้น" กับ "ด้านยาว" ไม่ใช่กว้าง/สูงดิบ
 *
 * ของเดิมใช้ Dimensions.get('window').width ตรงๆ ซึ่งมีปัญหาสองข้อ
 *   1. StyleSheet.create ทำงานครั้งเดียวตอนโหลดแอป พอหมุนจอเป็นแนวนอน
 *      ค่ากว้าง/สูงสลับกัน สไตล์ที่คำนวณไว้แล้วเลยเพี้ยนทั้งหน้า
 *   2. เครื่องจอใหญ่อย่างแท็บเล็ตได้ตัวคูณสูงมาก ทุกอย่างบวมเป็นสองเท่า
 *
 * ด้านสั้นของเครื่องคือ "ความกว้างตอนตั้งจอ" เสมอ ไม่ว่าจะถือแนวไหน
 * ค่าที่ได้จึงคงที่ทั้งแนวตั้งและแนวนอน และคุมด้วยเพดานไม่ให้สุดโต่ง
 */
const SHORT_EDGE = Math.min(WINDOW_WIDTH, WINDOW_HEIGHT);
const LONG_EDGE = Math.max(WINDOW_WIDTH, WINDOW_HEIGHT);

// ค่าอ้างอิงจาก iPhone 14 Pro (393 x 852 logical points)
const BASE_WIDTH = 393;
const BASE_HEIGHT = 852;

/**
 * คุมตัวคูณไม่ให้เล็กหรือใหญ่เกินจริง
 * จอเล็ก (เช่น 320pt) จะไม่ถูกบีบจนอ่านไม่ออก
 * จอใหญ่ (แท็บเล็ต) จะไม่ขยายจนปุ่มเท่าฝ่ามือ
 */
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const WIDTH_RATIO = clamp(SHORT_EDGE / BASE_WIDTH, 0.85, 1.3);
const HEIGHT_RATIO = clamp(LONG_EDGE / BASE_HEIGHT, 0.85, 1.3);

const round = (value: number) => Math.round(PixelRatio.roundToNearestPixel(value));

/**
 * ปรับขนาดตามด้านสั้นของจอ
 * ใช้กับ: padding, margin, width, ความโค้งมุม
 */
export const scale = (size: number): number => round(size * WIDTH_RATIO);

/**
 * ปรับขนาดตามด้านยาวของจอ
 * ใช้กับ: ความสูง, margin/padding แนวตั้ง
 */
export const verticalScale = (size: number): number => round(size * HEIGHT_RATIO);

/**
 * ปรับขนาดแบบผสม — หน่วงการเปลี่ยนแปลงไว้ครึ่งหนึ่ง
 * ใช้กับ: ขนาดฟอนต์, ขนาดไอคอน (ไม่ให้โตตามจอเต็มที่)
 * factor: 0 = ไม่ scale เลย, 1 = scale เต็มที่
 */
export const moderateScale = (size: number, factor = 0.5): number =>
    round(size + (size * WIDTH_RATIO - size) * factor);

/**
 * ปรับขนาดเฉพาะ "ตัวหนังสือ"
 * IBM Plex Sans Thai มี x-height สูงกว่า Prompt ตัวอักษรจึงดูใหญ่กว่าที่ค่าเดียวกัน
 * ลดลงเล็กน้อยให้อ่านสบายและไม่กินพื้นที่จนหน้าดูอึดอัด
 * แยกจาก moderateScale เพื่อไม่ให้ไปย่อขนาดไอคอนและกรอบต่างๆ ตามไปด้วย
 */
export const FONT_SCALE_RATIO = 0.92;

export const fontScale = (size: number): number => moderateScale(size * FONT_SCALE_RATIO);

/**
 * ขนาดจอ ณ ตอนที่โหลดโมดูล
 * ใช้ได้กับสไตล์ที่คำนวณครั้งเดียว แต่ถ้าต้องรู้ขนาดจอ "ตอนนี้" (เช่นหลังหมุนจอ)
 * ให้ใช้ useWindowDimensions() ของ react-native ในคอมโพเนนต์แทน
 */
export const screenWidth = WINDOW_WIDTH;
export const screenHeight = WINDOW_HEIGHT;

/** ด้านสั้นของเครื่อง = ความกว้างตอนตั้งจอ ใช้คำนวณเลย์เอาต์ที่ไม่ควรเปลี่ยนตามการหมุน */
export const shortEdge = SHORT_EDGE;
export const longEdge = LONG_EDGE;

export const isAndroid = Platform.OS === 'android';
export const isIOS = Platform.OS === 'ios';

/** แท็บเล็ตดูจากด้านสั้น จะได้ไม่นับมือถือที่ถือแนวนอนเป็นแท็บเล็ต */
export const isTablet = SHORT_EDGE >= 600;
