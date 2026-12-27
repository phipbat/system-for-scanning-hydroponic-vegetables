// บน Cloudflare Workers ค่าทั้งหมดมาจาก wrangler.jsonc (vars) และ secret ที่ตั้งด้วย `wrangler secret put`
// flag nodejs_compat เติมค่าพวกนี้ลง process.env ให้ โค้ดเดิมจึงอ่านแบบเดิมได้
// ตอนรันในเครื่อง (wrangler dev) อ่านจากไฟล์ .dev.vars

const required = (key: string): string => {
    const value = process.env[key];
    if (!value) throw new Error(`ไม่พบค่า ${key} ในไฟล์ .env`);
    return value;
};

export const env = {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    isProduction: process.env.NODE_ENV === 'production',

    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '30d',

    // ไฟล์อัปโหลดเก็บใน R2 (binding ชื่อ BUCKET) และเสิร์ฟผ่าน /storage/* ของ Worker นี้
    publicUrl: (process.env.PUBLIC_URL ?? 'http://127.0.0.1:8787').replace(/\/+$/, ''),

    pythonServerUrl: (process.env.PYTHON_SERVER_URL ?? 'http://127.0.0.1:5000').replace(/\/+$/, ''),
    autoAnalysisSecret: process.env.AUTO_ANALYSIS_SECRET ?? 'plantoye_auto_2024',

    expoPushUrl: 'https://exp.host/--/api/v2/push/send',

    // AI ทั้งระบบเรียกผ่าน URU AI Space (https://aispace.uru.ac.th) ซึ่งเป็น API แบบ OpenAI
    // ดูรายชื่อรุ่นได้ที่ GET {AI_BASE_URL}/models
    aiBaseUrl: (process.env.AI_BASE_URL ?? 'https://gen.ai.kku.ac.th/uruacth/api/v1').replace(/\/+$/, ''),
    aiApiKey: process.env.AI_API_KEY ?? '',
    aiModel: process.env.AI_MODEL ?? 'gemini-3.6-flash',

    // ปิดระบบผู้ใช้ชั่วคราว: ถ้าตั้งค่านี้ คำขอที่ไม่มี token จะใช้บัญชีนี้แทน (แอปเปิดมาเห็นข้อมูลเลย)
    // ลบค่านี้ออกจาก wrangler.jsonc เมื่อต้องการเปิดระบบล็อกอินกลับมา
    guestUserId: process.env.GUEST_USER_ID ? BigInt(process.env.GUEST_USER_ID) : null,
} as const;
