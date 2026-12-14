import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');

const required = (key: string): string => {
    const value = process.env[key];
    if (!value) throw new Error(`ไม่พบค่า ${key} ในไฟล์ .env`);
    return value;
};

export const env = {
    port: Number(process.env.PORT ?? 8000),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    isProduction: process.env.NODE_ENV === 'production',

    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '30d',

    // ไฟล์อัปโหลดทั้งหมดอยู่ในโปรเจกต์นี้แล้ว (ยกมาจาก Laravel ตอนย้ายระบบ)
    storageDir: path.resolve(projectRoot, process.env.STORAGE_DIR ?? './storage'),
    publicUrl: (process.env.PUBLIC_URL ?? 'http://127.0.0.1:8000').replace(/\/+$/, ''),

    pythonServerUrl: (process.env.PYTHON_SERVER_URL ?? 'http://127.0.0.1:5000').replace(/\/+$/, ''),
    autoAnalysisSecret: process.env.AUTO_ANALYSIS_SECRET ?? 'plantoye_auto_2024',

    expoPushUrl: 'https://exp.host/--/api/v2/push/send',

    geminiApiKey: process.env.GEMINI_API_KEY ?? '',
    // gemini-2.5-flash ถูกปิดสำหรับ API key ที่สร้างใหม่แล้ว
    geminiModel: process.env.GEMINI_MODEL ?? 'gemini-3.6-flash',
} as const;
