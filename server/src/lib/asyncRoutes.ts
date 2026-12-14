import type { Router, RequestHandler } from 'express';

/**
 * Express 4 ไม่รับ error จาก handler ที่เป็น async
 * ถ้า handler โยน error (เช่น ต่อฐานข้อมูลไม่ได้) มันจะกลายเป็น unhandled rejection
 * ซึ่ง Node 20+ ถือเป็น fatal แล้วปิด process ทิ้ง — เซิร์ฟเวอร์ทั้งตัวดับเพราะ request เดียว
 *
 * ตัวนี้ครอบ handler ทุกตัวของ router ให้ส่ง error เข้า error middleware แทน
 * ผลคือ request นั้นได้ 500 ส่วนเซิร์ฟเวอร์ยังอยู่
 */
const wrap = (fn: RequestHandler): RequestHandler => {
    // middleware ที่รับ 4 อาร์กิวเมนต์คือ error handler ห้ามครอบ ไม่งั้น signature เพี้ยน
    if (fn.length >= 4) return fn;

    const wrapped: RequestHandler = (req, res, next) => {
        try {
            const result = (fn as any)(req, res, next);
            if (result && typeof result.then === 'function') {
                (result as Promise<unknown>).catch(next);
            }
        } catch (error) {
            next(error);
        }
    };
    return wrapped;
};

/** ครอบ handler ทั้งหมดที่ลงทะเบียนไว้ใน router (เรียกหลังประกาศ route ครบแล้ว) */
export const catchAsync = (router: Router): Router => {
    const stack: any[] = (router as any).stack ?? [];
    for (const layer of stack) {
        if (layer.handle && !layer.route) {
            layer.handle = wrap(layer.handle);
        }
        const routeStack: any[] = layer.route?.stack ?? [];
        for (const item of routeStack) {
            item.handle = wrap(item.handle);
        }
    }
    return router;
};
