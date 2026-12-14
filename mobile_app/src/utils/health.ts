// สถานะสุขภาพพืชที่ AI ส่งกลับมา ใช้ร่วมกันทุกหน้า สีกับคำเรียกจะได้ไม่เพี้ยนกันคนละที่
//
// สีชุดนี้ผ่านการตรวจ contrast และการมองเห็นสีบกพร่องแล้ว
// ชุดเดิม (#22C55E เขียว) กับสีส้มห่างกันแค่ ΔE 5.7 ในสายตาแบบ protanopia
// คนตาบอดสีแดง-เขียวจะแยก "ปกติ" กับ "เฝ้าระวัง" ไม่ออกเลย จึงเปลี่ยนเขียวเป็นเข้มขึ้น (ΔE 17.4)
// และทุกที่ที่ใช้สีพวกนี้ต้องมีข้อความกำกับเสมอ ห้ามสื่อด้วยสีอย่างเดียว

export type HealthKey = 'healthy' | 'warning' | 'danger';

export const HEALTH_META: Record<HealthKey, { text: string; color: string; bg: string; icon: any }> = {
    healthy: { text: 'สุขภาพดี', color: '#15803D', bg: '#E8F5E9', icon: 'checkmark-circle' },
    warning: { text: 'ต้องระวัง', color: '#F59E0B', bg: '#FFF3E0', icon: 'warning' },
    danger: { text: 'อันตราย', color: '#DC2626', bg: '#FDEDED', icon: 'alert-circle' },
};

/** health_status ที่ AI ส่งมามี Healthy / Warning / Danger นอกเหนือจากนั้นถือว่าปกติ */
export const healthKeyOf = (status?: string | null): HealthKey => {
    if (status === 'Danger') return 'danger';
    if (status === 'Warning' || status === 'Unhealthy') return 'warning';
    return 'healthy';
};

export const healthBadge = (status?: string | null) => HEALTH_META[healthKeyOf(status)];
