/** ตัวช่วยจัดรูปแบบข้อมูลที่ใช้ซ้ำหลายหน้า */

export const formatDateTime = (value?: string | null): string => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('th-TH', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const formatDate = (value?: string | null): string => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatFromMillis = (millis?: number | null): string => {
    if (!millis) return '-';
    return formatDateTime(new Date(Number(millis)).toISOString());
};

/** ค่า decimal ที่ API ส่งมาเป็นสตริง เช่น "18.00" */
export const num = (value?: string | number | null): number | null => {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

export const showNum = (value?: string | number | null, unit = ''): string => {
    const n = num(value);
    if (n === null) return '-';
    return `${n.toLocaleString('th-TH', { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ''}`;
};

/** สีและป้ายกำกับของสถานะสุขภาพ ใช้ชุดเดียวกับในแอปมือถือ */
export const HEALTH: Record<string, { label: string; className: string; dot: string }> = {
    Healthy: { label: 'สุขภาพดี', className: 'bg-brand-50 text-brand-700', dot: 'bg-brand-500' },
    Warning: { label: 'ต้องระวัง', className: 'bg-orange-50 text-warn', dot: 'bg-warn' },
    Unhealthy: { label: 'ไม่แข็งแรง', className: 'bg-orange-50 text-warn', dot: 'bg-warn' },
    Danger: { label: 'อันตราย', className: 'bg-red-50 text-danger', dot: 'bg-danger' },
};

export const healthOf = (status?: string | null) =>
    HEALTH[status ?? ''] ?? { label: status || 'ไม่ระบุ', className: 'bg-slate-100 text-slate-500', dot: 'bg-slate-400' };

export const storageUrl = (path?: string | null): string | null => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    // ฐานข้อมูลเก่าบางแถวเก็บเป็น "storage/xxx" บางแถวเก็บเป็น "analyses/xxx"
    const clean = path.replace(/^storage\//, '');
    return `/storage/${clean}`;
};
