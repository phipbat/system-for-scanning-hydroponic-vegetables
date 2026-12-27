// รหัสประจำต้น สร้างจาก id ในฐานข้อมูล จึงไม่ซ้ำกันแน่นอน แม้ชื่อต้นจะคล้ายกัน
// ใช้อ้างอิงต้นเดียวกันทุกหน้า: เลือกต้นก่อนสแกน, กราฟหน้าโฮม, รายการจัดการต้น
export const plantCode = (id?: number | string | null): string =>
    id == null || id === '' ? '-' : `P-${String(id).padStart(4, '0')}`;

/** "P-0006 · ผักสลัด A" */
export const plantLabel = (plant?: { id: number; name: string } | null): string =>
    plant ? `${plantCode(plant.id)} · ${plant.name}` : 'ยังไม่ได้เลือกต้น';
