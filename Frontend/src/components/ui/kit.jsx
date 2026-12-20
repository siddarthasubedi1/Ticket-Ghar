import { useEffect, useRef } from "react";
import { AlertTriangle, Inbox, Loader2, X } from "lucide-react";

export const Skeleton = ({ className = "h-24" }) => <div aria-hidden="true" className={`skeleton rounded-2xl ${className}`} />;

export const PageLoader = () => (
    <div role="status" className="flex min-h-[40vh] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" /><span className="sr-only">Loading</span>
    </div>
);

export const EmptyState = ({ title = "Nothing here yet", text, action }) => (
    <div className="card flex flex-col items-center gap-2 py-12 text-center">
        <Inbox className="h-10 w-10 text-slate-400" aria-hidden="true" />
        <p className="text-lg font-bold">{title}</p>
        {text && <p className="max-w-md text-sm text-slate-600">{text}</p>}
        {action}
    </div>
);

export const ErrorState = ({ message, onRetry }) => (
    <div role="alert" className="card flex flex-col items-center gap-3 py-10 text-center">
        <AlertTriangle className="h-9 w-9 text-danger" aria-hidden="true" />
        <p className="font-semibold text-red-700">{message || "Something went wrong."}</p>
        {onRetry && <button type="button" onClick={onRetry} className="btn-outline btn-sm">Try again</button>}
    </div>
);

const TONES = {
    green: "bg-emerald-100 text-emerald-800", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
    slate: "bg-slate-100 text-slate-700", blue: "bg-sky-100 text-sky-800",
};
const STATUS_TONE = {
    CONFIRMED: "green", PAID: "green", ACTIVE: "green", APPROVED: "green", SCHEDULED: "blue", SUCCESS: "green", COMPLETED: "green",
    PENDING: "amber", UNPAID: "amber", MAINTENANCE: "amber", REQUESTED: "amber", INITIATED: "amber", HELD: "amber",
    CANCELLED: "red", EXPIRED: "slate", INACTIVE: "slate", REJECTED: "red", SUSPENDED: "red", FAILED: "red", BLOCKED: "slate",
    REFUNDED: "blue", DEPARTED: "blue",
};
export const Badge = ({ status, children }) => (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${TONES[STATUS_TONE[status] || "slate"]}`}>
        {children || String(status || "").replaceAll("_", " ")}
    </span>
);

export const StatCard = ({ icon: Icon, label, value, hint }) => (
    <div className="card">
        <div className="flex items-center justify-between text-slate-500">
            <p className="text-sm font-semibold">{label}</p>{Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
        </div>
        <p className="mt-2 text-3xl font-extrabold">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
);

export function Modal({ open, title, onClose, children }) {
    const ref = useRef(null);
    useEffect(() => {
        if (!open) return undefined;
        const prev = document.activeElement;
        ref.current?.focus();
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("keydown", onKey); prev?.focus?.(); };
    }, [open, onClose]);
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/50 p-4 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl outline-none">
                <div className="mb-4 flex items-start justify-between gap-4">
                    <h2 className="text-xl font-extrabold">{title}</h2>
                    <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1 hover:bg-slate-100"><X /></button>
                </div>
                {children}
            </div>
        </div>
    );
}

export function Pager({ page, count, pageSize = 20, onPage }) {
    const pages = Math.max(Math.ceil((count || 0) / pageSize), 1);
    if (pages <= 1) return null;
    return (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3 pt-2 text-sm">
            <span className="text-slate-600">Page {page} of {pages} · {count} results</span>
            <span className="flex gap-2">
                <button type="button" className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
                <button type="button" className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
            </span>
        </nav>
    );
}

export const Field = ({ label, error, children }) => (
    <label className="block text-sm font-semibold text-slate-700">
        {label}{children}
        {error && <span role="alert" className="mt-1 block text-xs font-medium text-red-700">{error}</span>}
    </label>
);
