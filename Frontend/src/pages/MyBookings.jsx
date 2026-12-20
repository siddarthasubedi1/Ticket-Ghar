import { useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtDate, money, rows } from "../services/api";
import useFetch from "../hooks/fetch";
import { Badge, EmptyState, ErrorState, Skeleton } from "../components/ui/kit";
import { serviceTitle, serviceWhen } from "../components/booking/BookingSummary";

const TABS = [["ALL", "All"], ["CONFIRMED", "Confirmed"], ["PENDING", "Awaiting payment"], ["CANCELLED", "Cancelled"]];

export default function MyBookings() {
    const { data, loading, error, reload } = useFetch(async () => rows(await api.get("/bookings/my/?page_size=100", { auth: true })), []);
    const [tab, setTab] = useState("ALL");
    const list = (data || []).filter((b) => tab === "ALL" || b.status === tab || (tab === "CANCELLED" && b.status === "EXPIRED"));
    return (
        <div className="page max-w-4xl">
            <h1 className="text-3xl font-extrabold">My bookings</h1>
            <div role="tablist" className="flex flex-wrap gap-2">
                {TABS.map(([id, name]) => (
                    <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                        className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === id ? "bg-navy text-white" : "bg-white ring-1 ring-slate-200 hover:ring-navy"}`}>{name}</button>
                ))}
            </div>
            {loading ? <div className="space-y-3"><Skeleton /><Skeleton /></div>
                : error ? <ErrorState message={error} onRetry={reload} />
                    : !list.length ? <EmptyState title="No bookings here" text="When you book a bus, flight, activity or package, it will show up here." action={<Link to="/" className="btn mt-2">Start searching</Link>} />
                        : <ul className="space-y-3">{list.map((b) => (
                            <li key={b.code}>
                                <Link to={`/booking/${b.code}`} className="card flex flex-wrap items-center justify-between gap-3 transition hover:shadow-md">
                                    <div>
                                        <p className="text-xs font-semibold text-slate-500">{b.code}</p>
                                        <p className="text-lg font-extrabold">{serviceTitle(b)}</p>
                                        <p className="text-sm text-slate-600">{serviceWhen(b)} · {b.quantity} {b.quantity > 1 ? "tickets" : "ticket"}</p>
                                    </div>
                                    <div className="text-right"><Badge status={b.status} /><p className="mt-1 font-extrabold">{money(b.total_amount)}</p>
                                        <p className="text-xs text-slate-500">Booked {fmtDate(b.created_at)}</p></div>
                                </Link>
                            </li>))}</ul>}
        </div>
    );
}
