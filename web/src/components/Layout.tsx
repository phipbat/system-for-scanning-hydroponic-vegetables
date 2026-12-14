import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import Icon from './Icon';

const NAV_SECTIONS = [
    {
        heading: null,
        items: [{ to: '/', label: 'ภาพรวม', icon: 'grid', end: true }],
    },
    {
        heading: 'ติดตามพืช',
        items: [
            { to: '/growth', label: 'การเจริญเติบโต', icon: 'chart' },
            { to: '/history', label: 'ประวัติการวิเคราะห์', icon: 'file' },
        ],
    },
    {
        heading: 'ระบบ',
        items: [
            { to: '/cameras', label: 'จัดการกล้อง', icon: 'camera' },
            { to: '/profile', label: 'จัดการโปรไฟล์', icon: 'user' },
        ],
    },
] as const;

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="min-h-screen lg:flex">
            {/* ฉากหลังตอนเปิดเมนูบนจอเล็ก */}
            {sidebarOpen && (
                <button
                    className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="ปิดเมนู"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-100 bg-white
                            transition-transform duration-300 lg:static lg:translate-x-0
                            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                <div className="flex h-20 items-center gap-3 px-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                        <Icon name="leaf" className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-lg font-bold leading-tight">
                            Planto<span className="text-brand-500">Eye</span>
                        </h1>
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                            Plant Monitoring
                        </p>
                    </div>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
                    {NAV_SECTIONS.map((section, i) => (
                        <div key={i}>
                            {section.heading && (
                                <p className="px-4 pb-1 pt-4 text-[10px] font-bold uppercase tracking-widest text-slate-300">
                                    {section.heading}
                                </p>
                            )}
                            {section.items.map(item => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={'end' in item ? item.end : false}
                                    onClick={() => setSidebarOpen(false)}
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors ${
                                            isActive
                                                ? 'bg-brand-50 font-bold text-brand-600'
                                                : 'font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                                        }`
                                    }
                                >
                                    <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                                    <span>{item.label}</span>
                                </NavLink>
                            ))}
                        </div>
                    ))}
                </nav>

                <div className="border-t border-slate-100 p-4">
                    <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:bg-red-50 hover:text-danger">
                        <Icon name="logout" className="h-5 w-5" />
                        <span>ออกจากระบบ</span>
                    </button>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur sm:px-6">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                        aria-label="เปิดเมนู"
                    >
                        <Icon name="menu" />
                    </button>

                    <div className="ml-auto flex items-center gap-3">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-bold leading-none">
                                {user?.display_name || user?.name}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                                {user?.role}
                            </p>
                        </div>
                        <img
                            src={user?.profile_image_url}
                            alt=""
                            className="h-10 w-10 rounded-xl object-cover"
                        />
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
