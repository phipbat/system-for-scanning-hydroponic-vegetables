import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchChatSession, sendChatMessage, type ChatMessage } from '../lib/api';
import { formatFromMillis, storageUrl } from '../lib/format';
import Icon from '../components/Icon';
import { ErrorBox, Loading } from '../components/ui';

export default function ChatDetail() {
    const { id } = useParams();
    const [title, setTitle] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const load = () => {
        if (!id) return;
        setLoading(true);
        setError('');
        fetchChatSession(id)
            .then(session => {
                setTitle(session.title);
                setMessages(session.messages ?? []);
            })
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    };

    useEffect(load, [id]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length, sending]);

    const handleSend = async (event: FormEvent) => {
        event.preventDefault();
        const text = draft.trim();
        if (!id || !text || sending) return;

        setDraft('');
        setSending(true);
        setError('');
        try {
            const { userMessage, botMessage } = await sendChatMessage(id, text);
            setMessages(prev => [...prev, userMessage, botMessage]);
        } catch (err: any) {
            setError(err.message);
            setDraft(text); // คืนข้อความให้ผู้ใช้ ไม่ให้พิมพ์ใหม่
        } finally {
            setSending(false);
        }
    };

    if (loading) return <Loading />;

    return (
        <div className="flex h-[calc(100vh-8rem)] flex-col">
            <Link to="/history?type=chat" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-slate-800">
                <Icon name="chevronLeft" className="h-4 w-4" /> กลับไปรายการแชท
            </Link>

            <div className="card flex min-h-0 flex-1 flex-col">
                <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                        <Icon name="robot" />
                    </div>
                    <div className="min-w-0">
                        <p className="truncate font-bold">{title}</p>
                        <p className="text-xs text-muted">PlantoEye AI · ผู้ช่วยเกษตรอัจฉริยะ</p>
                    </div>
                </div>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                    {messages.map(msg => {
                        const isUser = msg.sender === 'user';
                        const image = storageUrl(msg.image_path);
                        return (
                            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                                    isUser ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-800'
                                }`}>
                                    {image && (
                                        <img src={image} alt="" className="mb-2 max-h-60 rounded-xl object-cover" />
                                    )}
                                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                                    <p className={`mt-1.5 text-[10px] ${isUser ? 'text-white/60' : 'text-slate-400'}`}>
                                        {formatFromMillis(msg.timestamp)}
                                    </p>
                                </div>
                            </div>
                        );
                    })}

                    {sending && (
                        <div className="flex justify-start">
                            <div className="rounded-2xl bg-slate-100 px-4 py-3">
                                <span className="flex gap-1">
                                    {[0, 150, 300].map(delay => (
                                        <span
                                            key={delay}
                                            className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                                            style={{ animationDelay: `${delay}ms` }}
                                        />
                                    ))}
                                </span>
                            </div>
                        </div>
                    )}
                    <div ref={bottomRef} />
                </div>

                {error && <div className="px-5 pb-3"><ErrorBox message={error} /></div>}

                <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-100 p-4">
                    <input
                        className="field flex-1"
                        placeholder="พิมพ์คำถามถึง AI..."
                        value={draft}
                        onChange={e => setDraft(e.target.value)}
                        maxLength={2000}
                        disabled={sending}
                    />
                    <button type="submit" className="btn-primary w-12 px-0" disabled={sending || !draft.trim()} aria-label="ส่ง">
                        <Icon name="send" className="h-4 w-4" />
                    </button>
                </form>
            </div>
        </div>
    );
}
