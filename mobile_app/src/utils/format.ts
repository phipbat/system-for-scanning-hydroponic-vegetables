// ตัวจัดรูปแบบวันที่และตัวเลขที่ใช้ร่วมกันทุกหน้า
//
// ก่อนหน้านี้แต่ละหน้าเขียนเอง วันเดียวกันเลยแสดงคนละแบบ
//   "5/9/2026"  "7 ก.ย. 2026 01:32 น."  "07 ก.ย., 01:32"  "7/9/2026 1:32:56"
// และตัวเลขเดียวกันบางหน้าขึ้น "18.00" บางหน้าขึ้น "18"
//
// ไม่ใช้ toLocaleDateString('th-TH') เพราะ Hermes บน Android รองรับ Intl ไม่ครบ
// ผลที่ได้ต่างกันตามเครื่อง (บางเครื่องคืนปี ค.ศ. บางเครื่องคืน พ.ศ.) จึงประกอบเอง

export const THAI_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

const toDate = (value?: string | number | Date | null): Date | null => {
    if (value === null || value === undefined || value === '') return null;
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** เวลาแบบ 24 ชั่วโมง เช่น "01:32 น." */
export const formatTime = (value?: string | number | Date | null): string => {
    const d = toDate(value);
    return d ? `${pad(d.getHours())}:${pad(d.getMinutes())} น.` : '-';
};

/** วันกับเดือนสั้นๆ ใช้ในที่แคบ เช่น ใต้รูปย่อ — "7 ก.ย." */
export const formatDayMonth = (value?: string | number | Date | null): string => {
    const d = toDate(value);
    return d ? `${d.getDate()} ${THAI_MONTH[d.getMonth()]}` : '-';
};

/** วันที่เต็มพร้อมปี พ.ศ. — "7 ก.ย. 2569" */
export const formatDate = (value?: string | number | Date | null): string => {
    const d = toDate(value);
    return d ? `${d.getDate()} ${THAI_MONTH[d.getMonth()]} ${d.getFullYear() + 543}` : '-';
};

/** วันที่เต็มพร้อมเวลา ใช้ในหน้ารายละเอียด — "7 ก.ย. 2569 01:32 น." */
export const formatDateTime = (value?: string | number | Date | null): string => {
    const d = toDate(value);
    return d ? `${formatDate(d)} ${formatTime(d)}` : '-';
};

/** วันที่สั้นพร้อมเวลา ใช้ในรายการ — "7 ก.ย. 01:32 น." */
export const formatShortDateTime = (value?: string | number | Date | null): string => {
    const d = toDate(value);
    return d ? `${formatDayMonth(d)} ${formatTime(d)}` : '-';
};

/**
 * เวลาแบบอ่านง่ายสำหรับรายการที่เรียงตามเวลา
 * วันนี้และเมื่อวานบอกเป็นคำ ปีนี้ตัดปีทิ้ง ต่างปีถึงจะมีปีกำกับ
 */
export const formatRelative = (value?: string | number | Date | null): string => {
    const d = toDate(value);
    if (!d) return '-';

    const now = new Date();
    if (d.toDateString() === now.toDateString()) return `วันนี้ ${formatTime(d)}`;

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return `เมื่อวาน ${formatTime(d)}`;

    if (d.getFullYear() === now.getFullYear()) return formatShortDateTime(d);
    return formatDateTime(d);
};

/**
 * ค่าที่วัดได้จากการวิเคราะห์
 * API คืน decimal เป็นสตริงเต็ม scale เช่น "18.00" ตัดศูนย์ท้ายทิ้งให้อ่านง่าย
 * ค่าว่างหรือศูนย์ถือว่ายังไม่มีข้อมูล คืน "-" เหมือนกันทุกหน้า
 */
export const formatMeasure = (value?: number | string | null): string => {
    if (value === null || value === undefined || value === '') return '-';
    const num = Number(value);
    if (!Number.isFinite(num) || num === 0) return '-';
    return String(Number(num.toFixed(2)));
};

/**
 * เวลาแบบสั้นที่สุด ใช้ในช่องแคบอย่างรายการบทสนทนา
 * วันนี้เหลือแค่เวลา เมื่อวานเป็นคำ ปีนี้เหลือวันกับเดือน
 */
export const formatCompact = (value?: string | number | Date | null): string => {
    const d = toDate(value);
    if (!d) return '-';

    const now = new Date();
    if (d.toDateString() === now.toDateString()) return formatTime(d);

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'เมื่อวาน';

    if (d.getFullYear() === now.getFullYear()) return formatDayMonth(d);
    return `${formatDayMonth(d)} ${String(d.getFullYear() + 543).slice(-2)}`;
};
