import type { ReactNode } from 'react';
import Icon from './Icon';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
    return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
                <h1 className="text-2xl font-bold">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
            </div>
            {action}
        </div>
    );
}

export function StatCard({ icon, label, value, unit }: { icon: string; label: string; value: ReactNode; unit?: string }) {
    return (
        <div className="card p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                <Icon name={icon} className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-muted">{label}</p>
            <p className="mt-1 text-2xl font-bold text-brand-700">
                {value}
                {unit && <span className="ml-1 text-sm font-medium text-slate-400">{unit}</span>}
            </p>
        </div>
    );
}

export function Loading({ label = 'กำลังโหลด...' }: { label?: string }) {
    return (
        <div className="flex items-center justify-center gap-3 py-16 text-muted">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand-500" />
            <span className="text-sm">{label}</span>
        </div>
    );
}

export function EmptyState({ icon = 'leaf', title, hint }: { icon?: string; title: string; hint?: string }) {
    return (
        <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-slate-200 py-16 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-300">
                <Icon name={icon} className="h-7 w-7" />
            </div>
            <p className="font-semibold text-slate-600">{title}</p>
            {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
        </div>
    );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <div className="flex flex-wrap items-center gap-3 rounded-card border border-red-100 bg-red-50 p-4 text-danger">
            <Icon name="warning" className="h-5 w-5 shrink-0" />
            <span className="flex-1 text-sm font-medium">{message}</span>
            {onRetry && (
                <button onClick={onRetry} className="btn-ghost h-9 bg-white px-3 text-xs">
                    ลองใหม่
                </button>
            )}
        </div>
    );
}

export function Badge({ label, className }: { label: string; className: string }) {
    return (
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${className}`}>
            {label}
        </span>
    );
}
