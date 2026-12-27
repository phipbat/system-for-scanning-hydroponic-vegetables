import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

export type AuthUser = {
    id: bigint;
    name: string;
    display_name: string | null;
    email: string;
    role: string;
    profile_image: string | null;
    push_token: string | null;
};

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

export const signToken = (userId: bigint): string =>
    jwt.sign({ sub: userId.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn } as jwt.SignOptions);

/**
 * แทนที่ middleware auth:sanctum ของ Laravel
 * แอปมือถือส่ง header เดิม (Authorization: Bearer <token>) จึงไม่ต้องแก้ฝั่งแอป
 */
const userSelect = {
    id: true,
    name: true,
    display_name: true,
    email: true,
    role: true,
    profile_image: true,
    push_token: true,
} as const;

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;

    // ปิดระบบผู้ใช้ชั่วคราว (ตั้ง GUEST_USER_ID): ไม่มี token ก็ใช้บัญชีกลางแทน
    if (!token && env.guestUserId) {
        const guest = await prisma.users.findUnique({ where: { id: env.guestUserId }, select: userSelect });
        if (!guest) return res.status(500).json({ message: 'ไม่พบบัญชีกลาง (GUEST_USER_ID)' });
        req.user = guest;
        return next();
    }

    if (!token) {
        return res.status(401).json({ message: 'Unauthenticated.' });
    }

    try {
        const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
        const userId = BigInt(String(payload.sub));

        const user = await prisma.users.findUnique({
            where: { id: userId },
            select: userSelect,
        });

        if (!user) {
            return res.status(401).json({ message: 'Unauthenticated.' });
        }

        req.user = user;
        next();
    } catch {
        return res.status(401).json({ message: 'Unauthenticated.' });
    }
};
