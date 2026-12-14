import { useEffect, useState, type FormEvent } from 'react';
import { createCamera, deleteCamera, fetchCameras, type Camera } from '../lib/api';
import { formatDate } from '../lib/format';
import Icon from '../components/Icon';
import { EmptyState, ErrorBox, Loading, PageHeader } from '../components/ui';

export default function Cameras() {
    const [cameras, setCameras] = useState<Camera[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ name: '', stream_url: '' });
    const [preview, setPreview] = useState<Camera | null>(null);

    const load = () => {
        setLoading(true);
        setError('');
        fetchCameras()
            .then(setCameras)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    };

    useEffect(load, []);

    const handleAdd = async (event: FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            await createCamera({ name: form.name.trim(), stream_url: form.stream_url.trim() });
            setForm({ name: '', stream_url: '' });
            load();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (camera: Camera) => {
        if (!confirm(`ลบกล้อง "${camera.name}"?`)) return;
        try {
            await deleteCamera(camera.id);
            if (preview?.id === camera.id) setPreview(null);
            load();
        } catch (err: any) {
            setError(err.message);
        }
    };

    return (
        <>
            <PageHeader title="จัดการกล้อง" subtitle="เพิ่ม ลบ และดูภาพสดจากกล้อง IP" />

            {error && <div className="mb-4"><ErrorBox message={error} onRetry={load} /></div>}

            <form onSubmit={handleAdd} className="card mb-6 grid gap-4 p-6 sm:grid-cols-[1fr_2fr_auto]">
                <div>
                    <label className="label">ชื่อกล้อง</label>
                    <input className="field" value={form.name} required
                           onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                    <label className="label">Stream URL</label>
                    <input className="field" placeholder="rtsp://..." value={form.stream_url}
                           onChange={e => setForm({ ...form, stream_url: e.target.value })} />
                </div>
                <div className="flex items-end">
                    <button type="submit" className="btn-primary w-full sm:w-auto" disabled={saving || !form.name.trim()}>
                        <Icon name="plus" className="h-4 w-4" />
                        {saving ? 'กำลังเพิ่ม...' : 'เพิ่มกล้อง'}
                    </button>
                </div>
            </form>

            {preview && (
                <div className="card mb-6 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                        <div className="flex items-center gap-2">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />
                            <p className="font-bold">ภาพสด · {preview.name}</p>
                        </div>
                        <button onClick={() => setPreview(null)} className="btn-ghost h-9 text-xs">ปิด</button>
                    </div>
                    {/* ใช้ live-viewer ตัวเดียวกับที่แอปมือถือเปิดใน WebView */}
                    <iframe
                        key={preview.id}
                        src={`/api/camera/live-viewer/${preview.id}`}
                        className="aspect-video w-full bg-black"
                        title={`กล้อง ${preview.name}`}
                    />
                </div>
            )}

            {loading ? (
                <Loading />
            ) : cameras.length === 0 ? (
                <EmptyState icon="camera" title="ยังไม่มีกล้อง" hint="เพิ่มกล้องตัวแรกด้วยแบบฟอร์มด้านบน" />
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {cameras.map(camera => (
                        <div key={camera.id} className="card p-5">
                            <div className="flex items-start gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                                    <Icon name="camera" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-bold">{camera.name}</p>
                                    <p className="text-xs text-muted">
                                        {camera.connection_type} · เพิ่มเมื่อ {formatDate(camera.created_at)}
                                    </p>
                                </div>
                                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                    camera.status === 'active' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'
                                }`}>
                                    {camera.status === 'active' ? 'ใช้งาน' : 'ปิด'}
                                </span>
                            </div>

                            {camera.stream_url && (
                                <p className="mt-3 truncate rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-500">
                                    {camera.stream_url}
                                </p>
                            )}

                            <div className="mt-4 flex gap-2">
                                <button onClick={() => setPreview(camera)} className="btn-primary h-10 flex-1 text-sm">
                                    ดูภาพสด
                                </button>
                                <button onClick={() => handleDelete(camera)} className="btn-danger h-10 w-10 px-0" aria-label="ลบกล้อง">
                                    <Icon name="trash" className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}
