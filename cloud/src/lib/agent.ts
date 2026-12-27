import { env as cfEnv } from 'cloudflare:workers';
import crypto from 'node:crypto';

/**
 * PlantoBox Agent (agent/plantobox_agent.py) รันบนอุปกรณ์ในบ้านที่อยู่วงแลนเดียวกับกล้อง
 * เปิด tunnel ออกมาเองแล้วแจ้งที่อยู่ล่าสุดเข้ามาที่ /api/agent/register
 * เก็บใน KV คีย์ agent/<cameraId> = { url, at }
 * ภาพของกล้องตัวนั้นจะดึงผ่าน agent (agent ล็อกอินกล้องเอง) ไม่ต้องพึ่ง Mac และไม่ต้องแตะเราเตอร์
 */
const kv = (): KVNamespace => (cfEnv as any).FILES;
export const agentToken = () => process.env.AGENT_TOKEN ?? '';

export const agentTokenOk = (token: unknown) => {
    const expected = agentToken();
    if (!expected || typeof token !== 'string') return false;
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export const saveAgent = (cameraId: number, url: string) =>
    kv().put(`agent/${cameraId}`, JSON.stringify({ url, at: new Date().toISOString() }));

const getAgent = async (cameraId: number): Promise<{ url: string; at: string } | null> => {
    const raw = await kv().get(`agent/${cameraId}`);
    return raw ? JSON.parse(raw) : null;
};

/**
 * ภาพจากกล้องผ่าน agent
 * hq = ภาพความละเอียดสูงจาก main stream (ช้ากว่า ราว 2 วินาที ใช้ให้ AI วิเคราะห์)
 * คืน undefined = กล้องนี้ไม่ได้ต่อผ่าน agent (ให้ใช้วิธีเดิม), null = ต่อผ่าน agent แต่ดึงไม่ได้
 */
export const agentSnapshot = async (camera: any, hq = false): Promise<Buffer | null | undefined> => {
    const agent = await getAgent(Number(camera.id));
    if (!agent || !agentToken()) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), hq ? 25_000 : 12_000);
    try {
        const res = await fetch(
            `${agent.url}/snap/${Number(camera.id)}?token=${encodeURIComponent(agentToken())}${hq ? '&hq=1' : ''}`,
            { signal: controller.signal },
        );
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('image')) return null;
        const buffer = Buffer.from(await res.arrayBuffer());
        return buffer.length > 0 ? buffer : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
};

/**
 * ตัวเชื่อมในบ้านแจ้งตัวทุก 5 นาที เงียบเกิน 11 นาที = เครื่องปิด/เน็ตหลุด
 * ปรับกล้องที่ต่อผ่านตัวเชื่อมเป็นออฟไลน์ แอปจะได้ไม่ขึ้นว่าออนไลน์ทั้งที่ภาพไม่มา
 */
export const markStaleAgents = async () => {
    const { prisma } = await import('./prisma.js');
    await prisma.cameras.updateMany({
        where: {
            status: 'active',
            ip_address: { contains: 'trycloudflare.com' },
            last_heartbeat: { lt: new Date(Date.now() - 11 * 60_000) },
        },
        data: { status: 'inactive' },
    });
};
