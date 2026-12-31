import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import SearchTabs from "../components/home/SearchTabs";
import BusList from "../components/bus/BusList";
import { ErrorState, Pager, Skeleton } from "../components/ui/kit";
import { PageHero, SortChips, useSort, Routes, Faq, PAY_FAQ, TICKET_FAQ } from "../components/common/Explore";
import useFetch from "../hooks/fetch";

const PAGE = 10;
const SORTERS = {
    cheap: (a, b) => a.fare - b.fare,
    early: (a, b) => new Date(a.departure_at) - new Date(b.departure_at),
    fast: (a, b) => (new Date(a.arrival_at) - new Date(a.departure_at)) - (new Date(b.arrival_at) - new Date(b.departure_at)),
    rated: (a, b) => (b.operator_rating || 0) - (a.operator_rating || 0),
};
const TIMES = [["", "Any time"], ["0-12", "Morning (before 12)"], ["12-17", "Afternoon (12 to 5)"], ["17-24", "Evening (after 5)"]];
const hourInNepal = (iso) => Number(new Date(iso).toLocaleString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kathmandu" }));
const NONE = { operator: "", type: "", time: "", max: "" };

export default function TransportSearch({ theme, only, title, intro, search, routes, faq }) {
    const [params] = useSearchParams();
    const query = params.toString();
    const { data, loading, error, reload } = useFetch(() => search(query ? `${query}&page_size=100` : "page_size=100"), [query, only]);
    const [trips, sort, setSort] = useSort(data, SORTERS);
    const [filters, setFilters] = useState(NONE);
    const [page, setPage] = useState(1);
    const change = (key) => (e) => { setFilters({ ...filters, [key]: e.target.value }); setPage(1); };
    const unique = (key) => [...new Set((data || []).map((t) => t[key]).filter(Boolean))].sort();
    const [from, to] = filters.time ? filters.time.split("-").map(Number) : [0, 24];
    const found = trips.filter((t) => (!filters.operator || t.operator === filters.operator)
        && (!filters.type || t.vehicle_type === filters.type)
        && (!filters.max || Number(t.fare) <= Number(filters.max))
        && hourInNepal(t.departure_at) >= from && hourInNepal(t.departure_at) < to);
    const current = Math.min(page, Math.max(Math.ceil(found.length / PAGE), 1));
    const filtered = Object.values(filters).some(Boolean);
    const clear = <button type="button" className="btn-outline btn-sm" onClick={() => { setFilters(NONE); setPage(1); }}>Clear filters</button>;
    const select = (key, label, options) => (
        <label className="label">{label}<select className="field mt-1" value={filters[key]} onChange={change(key)}>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
    );

    return (
        <div className="page">
            <PageHero theme={theme} title={title} intro={intro}><SearchTabs key={query} only={only} initial={Object.fromEntries(params)} /></PageHero>
            {loading ? <div className="space-y-4" role="status" aria-label="Loading trips"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>
                : error ? <ErrorState message={error} onRetry={reload} />
                    : (
                        <div className="grid items-start gap-6 lg:grid-cols-[15rem_1fr]">
                            <aside className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-1" aria-label="Filters">
                                {select("operator", "Operator", [["", "All operators"], ...unique("operator").map((o) => [o, o])])}
                                {select("type", only === "flights" ? "Aircraft type" : "Bus type", [["", "All types"], ...unique("vehicle_type").map((o) => [o, o])])}
                                {select("time", "Departure time", TIMES)}
                                <label className="label">Maximum fare (Rs.)<input className="field mt-1" type="number" min="0" value={filters.max} onChange={change("max")} placeholder="No limit" /></label>
                                {filtered && clear}
                            </aside>
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-sm font-semibold text-slate-600" role="status">{found.length} {found.length === 1 ? "trip" : "trips"}</p>
                                    <SortChips value={sort} onChange={setSort} options={[["default", "Earliest"], ["cheap", "Cheapest"], ["fast", "Fastest"], ["rated", "Top rated"]]} />
                                </div>
                                <BusList trips={found.slice((current - 1) * PAGE, current * PAGE)} basePath={`/${only}`} action={filtered ? clear : null} />
                                <Pager page={current} count={found.length} pageSize={PAGE} onPage={setPage} />
                            </div>
                        </div>
                    )}
            <Routes base={`/${only}`} routes={routes} />
            <Faq items={[...faq, PAY_FAQ, TICKET_FAQ]} />
        </div>
    );
}
