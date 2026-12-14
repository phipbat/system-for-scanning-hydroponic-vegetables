import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { fetchPlant, type Plant } from '../lib/api';
import { formatDateTime, healthOf, num, showNum, storageUrl } from '../lib/format';
import Icon from '../components/Icon';
import { Badge, EmptyState, ErrorBox, Loading, StatCard } from '../components/ui';

/** ชุดเส้นกราฟ — ใช้เฉดเขียวของแบรนด์เป็นหลัก แล้วไล่โทนให้แยกเส้นออกจากกันได้ */
const SERIES = [
    { key: 'plant_height', label: 'ความสูง (ซม.)', color: '#2E7D32' },
    { key: 'canopy_width', label: 'ความกว้างพุ่ม (ซม.)', color: '#66BB6A' },
    { key: 'leaf_width', label: 'ความกว้างใบ (ซม.)', color: '#00897B' },
    { key: 'leaf_count', label: 'จำนวนใบ', color: '#8D6E63' },
    { key: 'fresh_weight_with_root', label: 'น้ำหนักสด (ก.)', color: '#EF6C00' },
] as const;

export default function GrowthDetail() {
    const { id } = useParams();
    const [plant, setPlant] = useState<Plant | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [active, setActive] = useState<string[]>(['plant_height', 'canopy_width']);

    const load = () => {
        if (!id) return;
        setLoading(true);
        setError('');
        fetchPlant(id)
            .then(setPlant)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    };

    useEffect(load, [id]);

    // กราฟใช้ข้อมูล 30 วันล่าสุด เรียงเก่า→ใหม่ เหมือน GrowthController เดิม
    const chartData = useMemo(() => {
        if (!plant?.analyses) return [];
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        return plant.analyses
            .filter(a => new Date(a.timestamp).getTime() >= cutoff)
            .slice()
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .map(a => ({
                label: new Date(a.timestamp).toLocaleString('th-TH', {
                    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                }),
                plant_height: num(a.plant_height),
                canopy_width: num(a.canopy_width),
                leaf_width: num(a.leaf_width),
                leaf_count: a.leaf_count,
                fresh_weight_with_root: num(a.fresh_weight_with_root),
            }));
    }, [plant]);

    const timeline = useMemo(() => (plant?.analyses ?? []).slice(0, 20), [plant]);

    if (loading) return <Loading />;
    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!plant) return null;

    const latest = plant.analyses?.[0];
    const health = healthOf(latest?.health_status);

    const toggle = (key: string) =>
        setActive(prev => (prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]));

    return (
        <>
            <Link to="/growth" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-slate-800">
                <Icon name="chevronLeft" className="h-4 w-4" /> กลับไปรายการแปลง
            </Link>

            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-bold">{plant.name}</h1>
                        {latest && <Badge label={health.label} className={health.className} />}
                    </div>
                    <p className="mt-1 text-sm text-muted">
                        {plant.system_type} · pH เป้าหมาย {showNum(plant.ph_target)} · EC เป้าหมาย {showNum(plant.ec_target)}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon="file" label="บันทึกทั้งหมด" value={plant.analyses?.length ?? 0} unit="ครั้ง" />
                <StatCard icon="ruler" label="ความสูงล่าสุด" value={showNum(latest?.plant_height)} unit="ซม." />
                <StatCard icon="leaf" label="จำนวนใบ" value={latest?.leaf_count ?? '-'} unit="ใบ" />
                <StatCard icon="scale" label="น้ำหนักสด" value={showNum(latest?.fresh_weight_with_root)} unit="กรัม" />
            </div>

            <div className="card mt-6 p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-bold">กราฟการเจริญเติบโต (30 วันล่าสุด)</h2>
                    <div className="flex flex-wrap gap-2">
                        {SERIES.map(s => (
                            <button
                                key={s.key}
                                onClick={() => toggle(s.key)}
                                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                                    active.includes(s.key)
                                        ? 'border-transparent text-white'
                                        : 'border-slate-200 text-slate-400 hover:border-slate-300'
                                }`}
                                style={active.includes(s.key) ? { backgroundColor: s.color } : undefined}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                </div>

                {chartData.length === 0 ? (
                    <EmptyState icon="chart" title="ยังไม่มีข้อมูลใน 30 วันล่าสุด" hint="สแกนจากแอปเพื่อบันทึกค่าการเติบโต" />
                ) : (
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: -12 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F6" />
                                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} tickMargin={8} />
                                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: 12,
                                        border: '1px solid #E2E8F0',
                                        fontSize: 12,
                                        fontFamily: 'inherit',
                                    }}
                                />
                                <Legend wrapperStyle={{ fontSize: 12 }} />
                                {SERIES.filter(s => active.includes(s.key)).map(s => (
                                    <Line
                                        key={s.key}
                                        type="monotone"
                                        dataKey={s.key}
                                        name={s.label}
                                        stroke={s.color}
                                        strokeWidth={2}
                                        dot={{ r: 3 }}
                                        connectNulls
                                    />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            <div className="card mt-6 p-6">
                <h2 className="mb-4 font-bold">ไทม์ไลน์ล่าสุด</h2>
                {timeline.length === 0 ? (
                    <EmptyState title="ยังไม่มีบันทึก" />
                ) : (
                    <div className="space-y-3">
                        {timeline.map(item => {
                            const itemHealth = healthOf(item.health_status);
                            const image = storageUrl(item.image_path);
                            return (
                                <div key={item.id} className="flex gap-4 rounded-2xl border border-slate-100 p-4">
                                    {image ? (
                                        <img src={image} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                                    ) : (
                                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-300">
                                            <Icon name="image" />
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`h-2 w-2 rounded-full ${itemHealth.dot}`} />
                                            <span className="text-sm font-bold">{itemHealth.label}</span>
                                            <span className="text-xs text-muted">{formatDateTime(item.timestamp)}</span>
                                        </div>
                                        {item.diagnosis_summary && (
                                            <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.diagnosis_summary}</p>
                                        )}
                                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                                            <span>สูง {showNum(item.plant_height, 'ซม.')}</span>
                                            <span>พุ่ม {showNum(item.canopy_width, 'ซม.')}</span>
                                            <span>ใบ {item.leaf_count ?? '-'}</span>
                                            <span>น้ำหนัก {showNum(item.fresh_weight_with_root, 'ก.')}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}
