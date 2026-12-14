import { Prisma } from '@prisma/client';

/**
 * จำนวนทศนิยมของแต่ละคอลัมน์ decimal ตามที่ประกาศไว้ในฐานข้อมูล
 * Eloquent คืนค่ามาเต็ม scale เสมอ (เช่น "18.00") แต่ Prisma.Decimal.toString()
 * ตัดศูนย์ท้ายทิ้งเป็น "18" — ต้องเติมกลับ ไม่งั้นตัวเลขที่แอปแสดงจะเปลี่ยนรูป
 */
const DECIMAL_SCALE: Record<string, number> = {
    ph_target: 1,       // decimal(3,1)
    ph_value: 2,        // decimal(4,2)
    ec_target: 2,       // decimal(4,2)
    ec_value: 2,        // decimal(4,2)
    plant_height: 2,    // decimal(6,2)
    canopy_width: 2,    // decimal(6,2)
    leaf_width: 2,      // decimal(6,2)
    fresh_weight_with_root: 2, // decimal(8,2)
    confidence: 2,      // decimal(5,2)
    color_green_dark: 2,  // decimal(5,2)
    color_green_light: 2, // decimal(5,2)
    color_yellow: 2,      // decimal(5,2)
    color_brown: 2,       // decimal(5,2)
};

const DEFAULT_SCALE = 2;

/**
 * แปลงค่าที่ Prisma คืนมาให้อยู่ในรูปแบบเดียวกับที่ Laravel เคยส่ง
 * เพื่อให้แอปมือถือที่ใช้งานอยู่ไม่ต้องแก้อะไรเลย
 *
 *   BigInt   → number   (Laravel ส่ง id เป็นตัวเลข ส่วน JSON.stringify มองไม่เห็น BigInt)
 *   Decimal  → string เต็ม scale เช่น "18.00"
 *   Date     → ISO string
 *
 * key ที่ส่งเข้ามาใช้เพื่อดู scale ของคอลัมน์นั้น
 */
export const serialize = <T>(value: T, key?: string): any => {
    if (value === null || value === undefined) return value;

    if (typeof value === 'bigint') return Number(value);

    if (value instanceof Date) return value.toISOString();

    if (Prisma.Decimal.isDecimal(value)) {
        return value.toFixed(key !== undefined ? DECIMAL_SCALE[key] ?? DEFAULT_SCALE : DEFAULT_SCALE);
    }

    if (Array.isArray(value)) return value.map(item => serialize(item, key));

    if (typeof value === 'object') {
        const out: Record<string, any> = {};
        for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
            out[childKey] = serialize(childValue, childKey);
        }
        return out;
    }

    return value;
};
