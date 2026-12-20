import { useState } from "react";
import { Bus, CalendarClock, CircleDollarSign, Ticket, Users2, Armchair } from "lucide-react";
import { api, money } from "../../services/api";
import useFetch from "../../hooks/fetch";
import { ErrorState, Skeleton, StatCard } from "../../components/ui/kit";

function Bars({ data }) {
    if (!data.length) return <p className="py-10 text-center text-sm text-slate-500">No payments in this period yet.</p>;
    const max = Math.max(...data.map((d) => Number(d.revenue)), 1);
    return (
        <div role="img" aria-label="Revenue per day" className="flex h-48 items-end gap-1 overflow-x-auto pt-4">
            {data.map((d) => (
                <div key={d.date} className="group flex h-full min-w-[1.25rem] flex-1 flex-col justify-end" title={`${d.date}: ${money(d.revenue)}`}>
                    <div className="rounded-t bg-brand transition group-hover:bg-orange-600" style={{ height: `${Math.max((Number(d.revenue) / max) * 100, 3)}%` }} />
                </div>))}
        </div>
    );
}

export default function Overview() {
    const [period, setPeriod] = useState("30d");
    const { data: o, loading, error, reload } = useFetch(() => api.get(`/company/overview/?period=${period}`, { auth: true }), [period]);
    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold">Overview</h1>
                <label className="label flex items-center gap-2">Revenue period
                    <select className="field h-10 w-auto" value={period} onChange={(e) => setPeriod(e.target.value)}>
                        <option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="year">This year</option></select></label>
            </div>
            {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-28" />)}</div>
                : error ? <ErrorState message={error} onRetry={reload} /> : (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <StatCard icon={Bus} label="Vehicles / services" value={o.services.vehicles + o.services.activities + o.services.packages} hint={`${o.services.vehicles} vehicles · ${o.services.activities} activities · ${o.services.packages} packages`} />
                            <StatCard icon={CalendarClock} label="Upcoming schedules" value={o.schedules.upcoming_trips + o.schedules.upcoming_slots + o.schedules.upcoming_departures} hint={`${o.schedules.trips} trips in total`} />
                            <StatCard icon={Ticket} label="Bookings" value={o.bookings.total} hint={`${o.bookings.confirmed || 0} confirmed · ${o.bookings.pending || 0} pending`} />
                            <StatCard icon={Armchair} label="Available capacity" value={o.capacity.available} hint={`of ${o.capacity.total} upcoming (${o.capacity.blocked} blocked)`} />
                            <StatCard icon={Users2} label="Booked / held capacity" value={o.capacity.booked} hint={o.capacity.total ? `${Math.round((o.capacity.booked / o.capacity.total) * 100)}% utilisation` : "No upcoming capacity"} />
                            <StatCard icon={CircleDollarSign} label="Net revenue" value={money(o.revenue.net)} hint={`${money(o.revenue.gross)} paid − ${money(o.revenue.refunded)} refunds`} />
                        </div>
                        <section className="card"><h2 className="text-lg font-extrabold">Daily revenue</h2><Bars data={o.daily} /></section>
                    </>)}
        </>
    );
}
