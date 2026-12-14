import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { deleteAnalysis, deleteChatSession, fetchHistory } from '../lib/api';
import { formatDateTime, formatFromMillis, healthOf, showNum, storageUrl } from '../lib/format';
import Icon from '../components/Icon';
import { EmptyState, ErrorBox, Loading, PageHeader } from '../components/ui';

const TABS = [
    { key: 'all', label: 'ทั้งหมด' },
    { key: 'growth', label: 'การเจริญเติบโต' },
    { key: 'disease', label: 'วิเคราะห์โรค' },
    { key: 'chat', label: 'แชทบอท AI' },
] as const;

export default function History() {
    const [params, setParams] = useSearchParams();
    const type = params.get('type') ?? 'all';

    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = () => {
        setLoading(true);
        setError('');
        fetchHistory(type)
            .then(setRows)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    };

    useEffect(load, [type]);

    const removeAnalysis = async (id: number) => {
        if (!confirm('ลบรายการวิเคราะห์นี้?')) return;
        try {
            await deleteAnalysis(id);
            load();
        } catch (err: any) {
            setError(err.message);
        }
    };

    const removeChat = async (id: string) => {
        if (!confirm('ลบบทสนทนานี้?')) return;
        try {
            await deleteChatSession(id);
            load();
        } catch (err: any) {
            setError(err.message);
        }
    };

    return (
        <>
            <PageHeader title="ประวัติการวิเคราะห์" subtitle="ย้อนดูผลสแกนและบทสนทนากับ AI" />

            <div className="mb-5 flex flex-wrap gap-2">
                {TABS.map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setParams(tab.key === 'all' ? {} : { type: tab.key })}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                            type === tab.key
                                ? 'bg-brand-500 text-white'
                                : 'border border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {error && <div className="mb-4"><ErrorBox message={error} onRetry={load} /></div>}

            {loading ? (
                <Loading />
            ) : rows.length === 0 ? (
                <EmptyState
                    icon={type === 'chat' ? 'robot' : 'file'}
                    title={type === 'chat' ? 'ยังไม่มีบทสนทนา' : 'ยังไม่มีประวัติการวิเคราะห์'}
                    hint="ข้อมูลจะปรากฏเมื่อมีการสแกนหรือแชทจากแอปมือถือ"
                />
            ) : type === 'chat' ? (
                <div className="space-y-3">
                    {rows.map(session => (
                        <div key={session.id} className="card flex items-center gap-4 p-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                                <Icon name="robot" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-bold">{session.title}</p>
                                <p className="truncate text-sm text-muted">{session.last_message || 'ไม่มีข้อความ'}</p>
                                <p className="mt-0.5 text-xs text-slate-400">{formatFromMillis(session.timestamp)}</p>
                            </div>
                            <Link to={`/history/chat/${session.id}`} className="btn-ghost h-10 text-sm">เปิด</Link>
                            <button onClick={() => removeChat(session.id)} className="btn-danger h-10 w-10 px-0" aria-label="ลบ">
                                <Icon name="trash" className="h-4 w-4" />
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="space-y-3">
                    {rows.map(item => {
                        const health = healthOf(item.health_status);
                        const image = storageUrl(item.image_path);
                        return (
                            <div key={item.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                                {image ? (
                                    <img src={image} alt="" className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-20" />
                                ) : (
                                    <div className="flex h-20 w-full items-center justify-center rounded-xl bg-slate-50 text-slate-300 sm:w-20">
                                        <Icon name="image" />
                                    </div>
                                )}

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`h-2 w-2 rounded-full ${health.dot}`} />
                                        <p className="font-bold">{item.plants?.name ?? item.plant_name}</p>
                                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${health.className}`}>
                                            {health.label}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-xs text-muted">
                                        {formatDateTime(item.timestamp)} · {item.source}
                                    </p>
                                    {item.diagnosis_summary && (
                                        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{item.diagnosis_summary}</p>
                                    )}
                                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                                        <span>สูง {showNum(item.plant_height, 'ซม.')}</span>
                                        <span>พุ่ม {showNum(item.canopy_width, 'ซม.')}</span>
                                        <span>ใบ {item.leaf_count ?? '-'}</span>
                                        <span>น้ำหนัก {showNum(item.fresh_weight_with_root, 'ก.')}</span>
                                    </div>
                                </div>

                                <button onClick={() => removeAnalysis(item.id)} className="btn-danger h-10 w-10 shrink-0 px-0" aria-label="ลบ">
                                    <Icon name="trash" className="h-4 w-4" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}
