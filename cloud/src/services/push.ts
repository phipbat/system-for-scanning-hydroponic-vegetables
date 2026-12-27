import { env } from '../config/env.js';

/**
 * ส่ง Expo Push Notification — แทน sendExpoPushNotification() ใน Laravel
 * ตั้งใจให้ล้มเหลวแบบเงียบ เพราะการแจ้งเตือนไม่ควรทำให้การบันทึกผลวิเคราะห์พัง
 */
export const sendExpoPushNotification = async (
    tokens: string[],
    title: string,
    body: string,
    data: Record<string, unknown> = {},
    imageUrl?: string,
): Promise<void> => {
    if (tokens.length === 0) return;

    const messages = tokens.map(token => ({
        to: token,
        title,
        body,
        data,
        sound: 'default',
        priority: 'high',
        channelId: 'default',
        // รูปที่ถ่ายได้ แสดงในแจ้งเตือนแบบขยาย
        ...(imageUrl ? { richContent: { image: imageUrl } } : {}),
    }));

    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10_000);

        await fetch(env.expoPushUrl, {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify(messages),
            signal: controller.signal,
        });

        clearTimeout(timer);
    } catch (error) {
        console.error('Push notification failed:', error);
    }
};

/** เทียบเท่า Str::limit() ของ Laravel */
export const strLimit = (value: string, limit: number, end = '...'): string =>
    value.length <= limit ? value : value.slice(0, limit).trimEnd() + end;
