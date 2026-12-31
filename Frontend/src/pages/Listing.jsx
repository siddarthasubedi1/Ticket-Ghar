import { useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtDate, rows } from "../services/api";
import useFetch from "../hooks/fetch";
import { EmptyState, ErrorState, Pager, Skeleton } from "../components/ui/kit";
import ServiceCard from "../components/common/ServiceCard";
import { PageHero, SortChips, useSort, Faq, PAY_FAQ, TICKET_FAQ } from "../components/common/Explore";

const PAGE = 9;
const places = (n) => (n ? `${n} places left` : "Sold out");
const openSlots = (a) => (a.time_slots || []).filter((s) => s.seats_left > 0);
const openDepartures = (p) => (p.departures || []).filter((d) => d.seats_left > 0);

export const ActivityListing = ({ type, title, intro, base }) => {
    const res = useFetch(async () => rows(await api.get(`/activities/?type=${type}&page_size=100`)), [type]);
    return (
        <ListShell key={type} theme={type === "CABLE_CAR" ? "cable" : "air"} title={title} intro={intro} res={res}
            text={(a) => `${a.name} ${a.operator} ${a.location}`} hasDates={(a) => openSlots(a).length > 0}
            render={(a) => {
                const next = openSlots(a)[0];
                return <ServiceCard to={`${base}/${a.id}`} image={a.cover} title={a.name} subtitle={a.operator} price={a.price}
                    meta={[a.location, `${a.duration_minutes} min`, a.difficulty?.toLowerCase()]} rating={a.rating_avg} ratingCount={a.rating_count}
                    note={next ? `Next: ${fmtDate(next.starts_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "No open dates"} />;
            }} />
    );
};

export const PackageListing = () => {
    const res = useFetch(async () => rows(await api.get("/packages/?page_size=100")), []);
    return (
        <ListShell theme="trip" title="Travel packages" intro="Multi-day trips run by approved operators." res={res}
            text={(p) => `${p.title} ${p.operator} ${(p.destinations || []).join(" ")}`} hasDates={(p) => openDepartures(p).length > 0}
            render={(p) => {
                const next = openDepartures(p)[0];
                return <ServiceCard to={`/travel/${p.id}`} image={p.cover} title={p.title} subtitle={p.operator} price={p.price}
                    meta={[`${p.days} days`, p.difficulty?.toLowerCase(), ...(p.destinations || []).slice(0, 2)]} rating={p.rating_avg} ratingCount={p.rating_count}
                    note={next ? `${fmtDate(next.start_date, { day: "numeric", month: "short" })}, ${places(next.seats_left)}` : "No open dates"} />;
            }} />
    );
};

const SORTERS = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, rated: (a, b) => (b.rating_avg || 0) - (a.rating_avg || 0) };

function ListShell({ theme, title, intro, res, render, text, hasDates }) {
    const { data, loading, error, reload } = res;
    const [sorted, sort, setSort] = useSort(data, SORTERS);
    const [search, setSearch] = useState("");
    const [level, setLevel] = useState("");
    const [open, setOpen] = useState(false);
    const [page, setPage] = useState(1);
    const found = sorted.filter((i) => text(i).toLowerCase().includes(search.trim().toLowerCase()) && (!level || i.difficulty === level) && (!open || hasDates(i)));
    const current = Math.min(page, Math.max(Math.ceil(found.length / PAGE), 1));
    const reset = () => { setSearch(""); setLevel(""); setOpen(false); setPage(1); };

    return (
        <div className="page">
            <PageHero theme={theme} title={title} intro={intro}>
                <div className="flex flex-wrap items-end gap-3">
                    <label className="label min-w-48 flex-1">Search<input className="field mt-1" type="search" placeholder="Name, place or operator" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></label>
                    <label className="label">Difficulty<select className="field mt-1" value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}><option value="">All levels</option><option value="EASY">Easy</option><option value="MODERATE">Moderate</option><option value="HARD">Challenging</option></select></label>
                    <label className="flex h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-navy" checked={open} onChange={(e) => { setOpen(e.target.checked); setPage(1); }} />Has open dates</label>
                </div>
            </PageHero>
            {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-80" />)}</div>
                : error ? <ErrorState message={error} onRetry={reload} />
                    : !sorted.length ? <EmptyState title="Nothing available yet" text="No approved operators have published listings here. Please check back soon." action={<Link to="/" className="btn mt-2">Back to home</Link>} />
                        : <>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm font-semibold text-slate-600" role="status">{found.length} of {sorted.length} shown</p>
                                <SortChips value={sort} onChange={setSort} options={[["default", "By name"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["rated", "Top rated"]]} />
                            </div>
                            {!found.length ? <EmptyState title="No matches" text="Try a different search or filter." action={<button type="button" className="btn-outline btn-sm" onClick={reset}>Clear filters</button>} />
                                : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{found.slice((current - 1) * PAGE, current * PAGE).map((i) => <div key={i.id}>{render(i)}</div>)}</div>}
                            <Pager page={current} count={found.length} pageSize={PAGE} onPage={setPage} />
                        </>}
            <Faq items={[PAY_FAQ, TICKET_FAQ]} />
        </div>
    );
}
