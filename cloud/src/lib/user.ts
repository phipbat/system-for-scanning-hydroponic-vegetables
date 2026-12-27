import { env } from '../config/env.js';

type UserLike = {
    id: bigint;
    name: string;
    display_name: string | null;
    email: string;
    role: string;
    profile_image: string | null;
};

/**
 * แทน accessor getProfileImageUrlAttribute() ของ Laravel
 * ถ้ายังไม่มีรูปโปรไฟล์ ให้ใช้ ui-avatars เหมือนเดิมทุกประการ
 */
export const profileImageUrl = (user: UserLike): string => {
    if (user.profile_image) {
        return `${env.publicUrl}/storage/${user.profile_image}`;
    }
    const name = user.display_name || user.name || user.email;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1F4E1C&color=fff&size=256`;
};

/** รูปแบบ user ที่ส่งกลับ ต้องตรงกับที่ Laravel เคยส่งให้แอป */
export const presentUser = (user: UserLike) => ({
    id: Number(user.id),
    name: user.name,
    display_name: user.display_name,
    email: user.email,
    role: user.role,
    profile_image: user.profile_image,
    profile_image_url: profileImageUrl(user),
});
