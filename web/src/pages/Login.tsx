import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../lib/api';
import { useAuth } from '../lib/auth';
import Icon from '../components/Icon';

export default function Login() {
    const navigate = useNavigate();
    const { setUser } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await login(email.trim(), password);
            setUser(data.user);
            navigate('/', { replace: true });
        } catch (err: any) {
            setError(err.message ?? 'เข้าสู่ระบบไม่สำเร็จ');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-sm">
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-50 text-brand-500">
                        <Icon name="leaf" className="h-8 w-8" />
                    </div>
                    <h1 className="text-2xl font-bold">
                        Planto<span className="text-brand-500">Eye</span>
                    </h1>
                    <p className="mt-1 text-sm text-muted">ระบบบริหารจัดการฟาร์มไฮโดรโปนิกส์</p>
                </div>

                <form onSubmit={handleSubmit} className="card space-y-4 p-6">
                    {error && (
                        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="label" htmlFor="email">อีเมล</label>
                        <input
                            id="email"
                            type="email"
                            className="field"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div>
                        <label className="label" htmlFor="password">รหัสผ่าน</label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                className="field pr-12"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(v => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600"
                            >
                                {showPassword ? 'ซ่อน' : 'แสดง'}
                            </button>
                        </div>
                    </div>

                    <button type="submit" className="btn-primary w-full" disabled={loading || !email || !password}>
                        {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
                    </button>
                </form>
            </div>
        </div>
    );
}
