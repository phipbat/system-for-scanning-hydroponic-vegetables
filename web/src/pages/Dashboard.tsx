import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDashboard, type DashboardData } from '../lib/api';
import { formatDateTime, healthOf, showNum, storageUrl } from '../lib/format';
import { useAuth } from '../lib/auth';
import Icon from '../components/Icon';
import { Badge, ErrorBox, Loading, PageHeader, StatCard } from '../components/ui';

export default function Dashboard() {
    const { user } = useAuth();
    const [data, setData] = useState<DashboardData | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    const load = () => {
        setLoading(true);
        setError('');
        fetchDashboard()
            .then(setData)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    };

    useEffect(load, []);

    if (loading) return <Loading />;
    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!data) return null;

    const { stats, latest_plant, latest_analysis } = data;
    const health = healthOf(latest_analysis?.health_status);
    const image = storageUrl(latest_analysis?.image_path);

    return (
        <>
            <PageHeader title={`สวัสดี ${user?.display_name || user?.name}`} subtitle="ภาพรวมระบบฟาร์มของคุณ" />

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon="file" label="วิเคราะห์ทั้งหมด" value={stats.total_analyses} unit="ครั้ง" />
                <StatCard icon="chart" label="วิเคราะห์วันนี้" value={stats.today_analyses} unit="ครั้ง" />
                <StatCard icon="leaf" label="แปลงผัก" value={stats.total_plants} unit="แปลง" />
                <StatCard icon="camera" label="กล้องที่ใช้งาน" value={stats.active_cameras} unit="ตัว" />
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
                <div className="card p-6 lg:col-span-2">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="font-bold">ผลวิเคราะห์ล่าสุด</h2>
                        {latest_analysis && <Badge label={health.label} className={health.className} />}
                    </div>

                    {!latest_analysis ? (
                        <p className="py-8 text-center text-sm text-muted">ยังไม่มีผลการวิเคราะห์</p>
                    ) : (
                        <div className="flex flex-col gap-5 sm:flex-row">
                            {image && (
                                <img src={image} alt="" className="h-40 w-full rounded-2xl object-cover sm:w-40" />
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-lg font-bold">{latest_analysis.plant_name}</p>
                                <p className="mt-0.5 text-xs text-muted">
                                    {formatDateTime(latest_analysis.timestamp)} · {latest_analysis.source}
                                </p>

                                {latest_analysis.diagnosis_summary && (
                                    <p className="mt-3 line-clamp-3 text-sm text-slate-600">
                                        {latest_analysis.diagnosis_summary}
                                    </p>
                                )}

                                <div className="mt-4 grid grid-cols-3 gap-3 text-center sm:grid-cols-5">
                                    {[
                                        { label: 'สูง', value: showNum(latest_analysis.plant_height), unit: 'ซม.' },
                                        { label: 'พุ่ม', value: showNum(latest_analysis.canopy_width), unit: 'ซม.' },
                                        { label: 'ใบ', value: showNum(latest_analysis.leaf_width), unit: 'ซม.' },
                                        { label: 'นับใบ', value: latest_analysis.leaf_count ?? '-', unit: 'ใบ' },
                                        { label: 'น้ำหนัก', value: showNum(latest_analysis.fresh_weight_with_root), unit: 'ก.' },
                                    ].map(item => (
                                        <div key={item.label} className="rounded-xl bg-slate-50 px-2 py-2.5">
                                            <p className="text-[10px] font-semibold text-muted">{item.label}</p>
                                            <p className="text-sm font-bold text-brand-700">{item.value}</p>
                                            <p className="text-[10px] text-slate-400">{item.unit}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="card p-6">
                    <h2 className="mb-4 font-bold">แปลงที่อัปเดตล่าสุด</h2>
                    {!latest_plant ? (
                        <p className="py-8 text-center text-sm text-muted">ยังไม่มีแปลงผัก</p>
                    ) : (
                        <Link to={`/growth/${latest_plant.id}`} className="block rounded-2xl border border-slate-100 p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/40">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                                    <Icon name="leaf" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-bold">{latest_plant.name}</p>
                                    <p className="text-xs text-muted">{latest_plant.system_type}</p>
                                </div>
                                <Icon name="chevronRight" className="h-4 w-4 text-slate-300" />
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                                <div className="rounded-xl bg-slate-50 py-2">
                                    <p className="text-[10px] font-semibold text-muted">pH เป้าหมาย</p>
                                    <p className="font-bold text-brand-700">{showNum(latest_plant.ph_target)}</p>
                                </div>
                                <div className="rounded-xl bg-slate-50 py-2">
                                    <p className="text-[10px] font-semibold text-muted">EC เป้าหมาย</p>
                                    <p className="font-bold text-brand-700">{showNum(latest_plant.ec_target)}</p>
                                </div>
                            </div>
                        </Link>
                    )}

                    <div className="mt-4 grid gap-2">
                        <Link to="/growth" className="btn-ghost w-full justify-start">
                            <Icon name="chart" className="h-4 w-4" /> ดูการเจริญเติบโต
                        </Link>
                        <Link to="/cameras" className="btn-ghost w-full justify-start">
                            <Icon name="camera" className="h-4 w-4" /> จัดการกล้อง
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
