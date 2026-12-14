import { useRef, useState, type FormEvent } from 'react';
import {
    changePassword, deleteProfileImage, updateMe, uploadProfileImage,
} from '../lib/api';
import { useAuth } from '../lib/auth';
import Icon from '../components/Icon';
import { ErrorBox, PageHeader } from '../components/ui';

function Notice({ text }: { text: string }) {
    return (
        <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">
            <Icon name="check" className="h-4 w-4" /> {text}
        </div>
    );
}

export default function Profile() {
    const { user, setUser } = useAuth();
    const fileRef = useRef<HTMLInputElement>(null);

    const [profile, setProfile] = useState({
        name: user?.name ?? '',
        display_name: user?.display_name ?? '',
        email: user?.email ?? '',
    });
    const [profileState, setProfileState] = useState({ saving: false, ok: '', error: '' });

    const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
    const [passwordState, setPasswordState] = useState({ saving: false, ok: '', error: '' });

    const [imageState, setImageState] = useState({ busy: false, error: '' });

    const saveProfile = async (event: FormEvent) => {
        event.preventDefault();
        setProfileState({ saving: true, ok: '', error: '' });
        try {
            const updated = await updateMe({
                name: profile.name.trim(),
                display_name: profile.display_name.trim() || null,
                email: profile.email.trim(),
            });
            setUser(updated);
            setProfileState({ saving: false, ok: 'อัปเดตข้อมูลส่วนตัวเรียบร้อยแล้ว', error: '' });
        } catch (err: any) {
            setProfileState({ saving: false, ok: '', error: err.message });
        }
    };

    const savePassword = async (event: FormEvent) => {
        event.preventDefault();
        if (passwords.next !== passwords.confirm) {
            setPasswordState({ saving: false, ok: '', error: 'รหัสผ่านใหม่และการยืนยันไม่ตรงกัน' });
            return;
        }
        setPasswordState({ saving: true, ok: '', error: '' });
        try {
            await changePassword(passwords.current, passwords.next);
            setPasswords({ current: '', next: '', confirm: '' });
            setPasswordState({ saving: false, ok: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว', error: '' });
        } catch (err: any) {
            setPasswordState({ saving: false, ok: '', error: err.message });
        }
    };

    const pickImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setImageState({ busy: true, error: '' });
        try {
            setUser(await uploadProfileImage(file));
        } catch (err: any) {
            setImageState({ busy: false, error: err.message });
            return;
        }
        setImageState({ busy: false, error: '' });
        if (fileRef.current) fileRef.current.value = '';
    };

    const removeImage = async () => {
        setImageState({ busy: true, error: '' });
        try {
            setUser(await deleteProfileImage());
            setImageState({ busy: false, error: '' });
        } catch (err: any) {
            setImageState({ busy: false, error: err.message });
        }
    };

    return (
        <>
            <PageHeader title="จัดการโปรไฟล์" subtitle="ข้อมูลส่วนตัวและความปลอดภัยของบัญชี" />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="card p-6 text-center">
                    <img src={user?.profile_image_url} alt="" className="mx-auto h-28 w-28 rounded-3xl object-cover" />
                    <p className="mt-4 text-lg font-bold">{user?.display_name || user?.name}</p>
                    <p className="text-sm text-muted">{user?.email}</p>
                    <span className="mt-2 inline-block rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-brand-700">
                        {user?.role}
                    </span>

                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickImage} />
                    <div className="mt-5 flex flex-col gap-2">
                        <button className="btn-ghost" onClick={() => fileRef.current?.click()} disabled={imageState.busy}>
                            <Icon name="image" className="h-4 w-4" />
                            {imageState.busy ? 'กำลังอัปโหลด...' : 'เปลี่ยนรูปโปรไฟล์'}
                        </button>
                        {user?.profile_image && (
                            <button className="btn-danger" onClick={removeImage} disabled={imageState.busy}>
                                <Icon name="trash" className="h-4 w-4" /> ลบรูป
                            </button>
                        )}
                    </div>
                    {imageState.error && <p className="mt-3 text-sm text-danger">{imageState.error}</p>}
                </div>

                <div className="space-y-6 lg:col-span-2">
                    <form onSubmit={saveProfile} className="card space-y-4 p-6">
                        <h2 className="font-bold">ข้อมูลส่วนตัว</h2>
                        {profileState.ok && <Notice text={profileState.ok} />}
                        {profileState.error && <ErrorBox message={profileState.error} />}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="label">ชื่อ-นามสกุล</label>
                                <input className="field" value={profile.name} required
                                       onChange={e => setProfile({ ...profile, name: e.target.value })} />
                            </div>
                            <div>
                                <label className="label">ชื่อที่แสดง</label>
                                <input className="field" value={profile.display_name}
                                       onChange={e => setProfile({ ...profile, display_name: e.target.value })} />
                            </div>
                        </div>
                        <div>
                            <label className="label">อีเมล</label>
                            <input className="field" type="email" value={profile.email} required
                                   onChange={e => setProfile({ ...profile, email: e.target.value })} />
                        </div>

                        <button type="submit" className="btn-primary" disabled={profileState.saving}>
                            {profileState.saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
                        </button>
                    </form>

                    <form onSubmit={savePassword} className="card space-y-4 p-6">
                        <h2 className="font-bold">เปลี่ยนรหัสผ่าน</h2>
                        {passwordState.ok && <Notice text={passwordState.ok} />}
                        {passwordState.error && <ErrorBox message={passwordState.error} />}

                        <div>
                            <label className="label">รหัสผ่านปัจจุบัน</label>
                            <input className="field" type="password" autoComplete="current-password" required
                                   value={passwords.current}
                                   onChange={e => setPasswords({ ...passwords, current: e.target.value })} />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="label">รหัสผ่านใหม่</label>
                                <input className="field" type="password" autoComplete="new-password" required minLength={6}
                                       value={passwords.next}
                                       onChange={e => setPasswords({ ...passwords, next: e.target.value })} />
                            </div>
                            <div>
                                <label className="label">ยืนยันรหัสผ่านใหม่</label>
                                <input className="field" type="password" autoComplete="new-password" required minLength={6}
                                       value={passwords.confirm}
                                       onChange={e => setPasswords({ ...passwords, confirm: e.target.value })} />
                            </div>
                        </div>

                        <button type="submit" className="btn-primary" disabled={passwordState.saving}>
                            {passwordState.saving ? 'กำลังบันทึก...' : 'เปลี่ยนรหัสผ่าน'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
