import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { createPlant, deletePlant, fetchPlants, type Plant } from '../lib/api';
import { formatDate, healthOf, showNum } from '../lib/format';
import Icon from '../components/Icon';
import { Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../components/ui';

export default function Growth() {
    const [plants, setPlants] = useState<Plant[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ name: '', system_type: 'NFT', ph_target: '6.0', ec_target: '1.50' });

    const load = () => {
        setLoading(true);
        setError('');
        fetchPlants()
            .then(setPlants)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    };

    useEffect(load, []);

    const handleCreate = async (event: FormEvent) => {
        event.preventDefault();
        setSaving(true);
        try {
            await createPlant({
                name: form.name.trim(),
                system_type: form.system_type,
                ph_target: Number(form.ph_target),
                ec_target: Number(form.ec_target),
            });
            setForm({ name: '', system_type: 'NFT', ph_target: '6.0', ec_target: '1.50' });
            setShowForm(false);
            load();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (plant: Plant) => {
        if (!confirm(`ลบแปลง "${plant.name}" และข้อมูลที่เกี่ยวข้องทั้งหมด?`)) return;
        try {
            await deletePlant(plant.id);
            load();
        } catch (err: any) {
            setError(err.message);
        }
    };

    return (
        <>
            <PageHeader
                title="การเจริญเติบโต"
                subtitle="ติดตามพัฒนาการของแปลงผักแต่ละแปลง"
                action={
                    <button className="btn-primary" onClick={() => setShowForm(v => !v)}>
                        <Icon name="plus" className="h-4 w-4" /> เพิ่มแปลงใหม่
                    </button>
                }
            />

            {error && <div className="mb-4"><ErrorBox message={error} onRetry={load} /></div>}

            {showForm && (
                <form onSubmit={handleCreate} className="card mb-6 grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2">
                        <label className="label">ชื่อแปลง</label>
                        <input className="field" value={form.name} required
                               onChange={e => setForm({ ...form, name: e.target.value })} />
                    </div>
                    <div>
                        <label className="label">ระบบปลูก</label>
                        <select className="field" value={form.system_type}
                                onChange={e => setForm({ ...form, system_type: e.target.value })}>
                            <option value="NFT">NFT</option>
                            <option value="DFT">DFT</option>
                            <option value="DWC">DWC</option>
                            <option value="Substrate">Substrate</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="label">pH</label>
                            <input className="field" type="number" step="0.1" value={form.ph_target}
                                   onChange={e => setForm({ ...form, ph_target: e.target.value })} />
                        </div>
                        <div>
                            <label className="label">EC</label>
                            <input className="field" type="number" step="0.01" value={form.ec_target}
                                   onChange={e => setForm({ ...form, ec_target: e.target.value })} />
                        </div>
                    </div>
                    <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                        <button type="submit" className="btn-primary" disabled={saving || !form.name.trim()}>
                            {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>ยกเลิก</button>
                    </div>
                </form>
            )}

            {loading ? (
                <Loading />
            ) : plants.length === 0 ? (
                <EmptyState title="ยังไม่มีแปลงผัก" hint="กดปุ่มเพิ่มแปลงใหม่เพื่อเริ่มต้น" />
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {plants.map(plant => {
                        const latest = plant.latestAnalysis;
                        const health = healthOf(latest?.health_status);
                        return (
                            <div key={plant.id} className="card flex flex-col p-5">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                                        <Icon name="leaf" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-bold">{plant.name}</p>
                                        <p className="text-xs text-muted">
                                            {plant.system_type} · ปลูก {formatDate(plant.planted_at)}
                                        </p>
                                    </div>
                                    {latest && <Badge label={health.label} className={health.className} />}
                                </div>

                                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                                    <div className="rounded-xl bg-slate-50 py-2">
                                        <p className="text-[10px] font-semibold text-muted">บันทึก</p>
                                        <p className="font-bold text-brand-700">{plant.analyses_count ?? 0}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 py-2">
                                        <p className="text-[10px] font-semibold text-muted">สูงล่าสุด</p>
                                        <p className="font-bold text-brand-700">{showNum(latest?.plant_height)}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 py-2">
                                        <p className="text-[10px] font-semibold text-muted">น้ำหนัก</p>
                                        <p className="font-bold text-brand-700">{showNum(latest?.fresh_weight_with_root)}</p>
                                    </div>
                                </div>

                                <div className="mt-4 flex gap-2">
                                    <Link to={`/growth/${plant.id}`} className="btn-primary h-10 flex-1 text-sm">
                                        ดูรายละเอียด
                                    </Link>
                                    <button onClick={() => handleDelete(plant)} className="btn-danger h-10 w-10 px-0" aria-label="ลบแปลง">
                                        <Icon name="trash" className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}
