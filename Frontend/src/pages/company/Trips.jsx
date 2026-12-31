import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { api, fmtDate, money, rows } from "../../services/api";
import useFetch from "../../hooks/fetch";
import SeatGrid from "../../components/seats/SeatGrid";
import { Badge, EmptyState, ErrorState, Field, Modal, Pager, Skeleton } from "../../components/ui/kit";
import { DateRange, Table, canWrite, useCompany, usePaged } from "../../components/company/hooks";

export function Trips() {
    const company = useCompany();
    const [params] = useSearchParams();
    const [filters, setFilters] = useState({ vehicle: params.get("vehicle") || "", status: "", search: "", date_from: "", date_to: "" });
    const { rowsOf, count, page, setPage, loading, error, reload } = usePaged("/company/trips/", filters);
    const vehicles = useFetch(async () => rows(await api.get("/company/vehicles/?page_size=100", { auth: true })), []);
    const routes = useFetch(() => api.get("/company/routes/", { auth: true }), []);
    const [adding, setAdding] = useState(false);
    const [form, setForm] = useState({ route: "", vehicle: "", departure_at: "", arrival_at: "", fare: "", notes: "" });
    const [newRoute, setNewRoute] = useState({ origin: "", destination: "" });
    const [err, setErr] = useState("");
    const f = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1); };
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const [notice, setNotice] = useState({ ok: true, text: "" });
    const done = (text) => setNotice({ ok: true, text });
    const fail = (e) => setNotice({ ok: false, text: e.message });
    const [back, setBack] = useState(null);
    const [cancelling, setCancelling] = useState(null);
    const sendReturn = async (e) => {
        e.preventDefault();
        try { await api.post("/company/requests/", { kind: "TRIP", data: back }, { auth: true }); done("Return trip request sent to the admin."); }
        catch (er) { fail(er); }
        setBack(null);
    };
    const cancelTrip = async () => {
        try { await api.patch(`/company/trips/${cancelling.id}/`, { status: "CANCELLED" }, { auth: true }); done("Trip cancelled. Its bookings were cancelled and paid ones have a full refund requested."); reload(); }
        catch (er) { fail(er); }
        setCancelling(null);
    };
    const [change, setChange] = useState(null);
    const sendChange = async (e) => {
        e.preventDefault();
        try { await api.post("/company/requests/", { kind: "TRIP", data: change }, { auth: true }); setChange(null); done("Route change sent to the admin."); }
        catch (er) { setChange(null); fail(er); }
    };
    const addRoute = async () => {
        try { await api.post("/company/routes/", newRoute, { auth: true }); setNewRoute({ origin: "", destination: "" }); setAdding(false); done("Route request sent. Request the trip after the admin approves it."); }
        catch (e) { setErr(e.message); }
    };
    const create = async (e) => {
        e.preventDefault(); setErr("");
        try {
            await api.post("/company/trips/", { ...form, route: Number(form.route), vehicle: Number(form.vehicle), departure_at: new Date(form.departure_at).toISOString(), arrival_at: new Date(form.arrival_at).toISOString(), return_departure: form.return_departure || undefined }, { auth: true });
            setAdding(false); done("Trip request sent to the admin for approval.");
        } catch (e2) { setErr(e2.message); }
    };

    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold">Trips & schedules</h1>
                {canWrite(company) && <button className="btn btn-sm" onClick={() => { setErr(""); setAdding(true); }}><Plus className="h-4 w-4" />New trip</button>}</div>
            {notice.text && <p role="status" className={notice.ok ? "notice-ok" : "notice-error"}>{notice.text}</p>}
            <div className="flex flex-wrap items-end gap-3">
                <label className="label">Search route<input className="field mt-1 h-10" value={filters.search} onChange={f("search")} placeholder="Origin or destination" /></label>
                <label className="label">Vehicle<select className="field mt-1 h-10" value={filters.vehicle} onChange={f("vehicle")}><option value="">All</option>{rows(vehicles.data).map((v) => <option key={v.id} value={v.id}>{v.number}</option>)}</select></label>
                <label className="label">Status<select className="field mt-1 h-10" value={filters.status} onChange={f("status")}><option value="">All</option><option>SCHEDULED</option><option>DEPARTED</option><option>COMPLETED</option><option>CANCELLED</option></select></label>
                <DateRange value={filters} onChange={(v) => { setFilters(v); setPage(1); }} />
            </div>
            {loading ? <Skeleton className="h-48" /> : error ? <ErrorState message={error} onRetry={reload} /> : !rowsOf.length ? <EmptyState title="No trips match" /> : (
                <>
                    <Table head={["Route", "Vehicle", "Departure", "Fare", "Seats booked", "Status", ""]}>
                        {rowsOf.map((t) => (
                            <tr key={t.id} className="hover:bg-slate-50"><td className="px-4 py-3 font-bold">{t.origin} → {t.destination}</td><td className="px-4 py-3">{t.vehicle_number}</td>
                                <td className="px-4 py-3">{fmtDate(t.departure_at, { dateStyle: "medium", timeStyle: "short" })}</td><td className="px-4 py-3">{money(t.fare)}</td>
                                <td className="px-4 py-3">{t.seats_booked}/{t.seats_total}{t.seats_held ? <span className="text-slate-500"> (+{t.seats_held} held)</span> : null}</td>
                                <td className="px-4 py-3"><Badge status={t.status} /></td><td className="px-4 py-3 text-right"><Link className="font-bold text-brand-dark underline" to={`/company/trips/${t.id}`}>Seat map</Link>{canWrite(company) && <button className="ml-3 font-bold text-brand-dark underline" onClick={() => setBack({ return_of: t.id, return_departure: "" })}>Add return</button>}{canWrite(company) && <button className="ml-3 font-bold text-brand-dark underline" onClick={() => setChange({ change_of: t.id })}>Change route</button>}{canWrite(company) && t.status === "SCHEDULED" && <button className="ml-3 font-bold text-danger underline" onClick={() => setCancelling(t)}>Cancel trip</button>}</td></tr>))}
                    </Table>
                    <Pager page={page} count={count} onPage={setPage} />
                </>)}
            <Modal open={!!back} title="Request a return trip" onClose={() => setBack(null)}>
                <form onSubmit={sendReturn} className="space-y-3">
                    <label className="label">Return departure<input className="field mt-1" type="datetime-local" required value={back?.return_departure || ""} onChange={(e) => setBack({ ...back, return_departure: e.target.value })} /></label>
                    <button className="btn w-full">Send to admin</button>
                </form>
            </Modal>
            <Modal open={!!cancelling} title="Cancel this trip?" onClose={() => setCancelling(null)}>
                <p className="text-sm text-slate-600">{cancelling && `${cancelling.origin} to ${cancelling.destination}, ${fmtDate(cancelling.departure_at, { dateStyle: "medium", timeStyle: "short" })}.`} Every booking on it will be cancelled and paid bookings get a full refund request. This cannot be undone.</p>
                <div className="mt-5 flex justify-end gap-3"><button className="btn-outline btn-sm" onClick={() => setCancelling(null)}>Keep trip</button><button className="btn-danger btn-sm" onClick={cancelTrip}>Cancel trip</button></div>
            </Modal>
            <Modal open={!!change} title="Request a route change" onClose={() => setChange(null)}>
                <form onSubmit={sendChange} className="space-y-3">
                    {[["origin", "New from"], ["destination", "New to"], ["departure_at", "Departure", "datetime-local"], ["arrival_at", "Arrival", "datetime-local"]].map(([k, label, type = "text"]) => (
                        <label key={k} className="label block">{label}<input className="field mt-1" type={type} required value={change?.[k] || ""} onChange={(e) => setChange({ ...change, [k]: e.target.value })} /></label>))}
                    <button className="btn w-full">Send to admin</button>
                </form>
            </Modal>
            <Modal open={adding} title="New trip" onClose={() => setAdding(false)}>
                <form onSubmit={create} className="space-y-3">
                    {err && <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700">{err}</p>}
                    <Field label="Route"><select className="field mt-1" required value={form.route} onChange={set("route")}><option value="">Select...</option>{(routes.data || []).map((r) => <option key={r.id} value={r.id}>{r.origin} → {r.destination}</option>)}</select></Field>
                    <details className="rounded-lg bg-slate-50 p-3 text-sm"><summary className="cursor-pointer font-semibold">Route not listed? Add it</summary>
                        <div className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2"><input className="field h-10" placeholder="From" value={newRoute.origin} onChange={(e) => setNewRoute({ ...newRoute, origin: e.target.value })} /><input className="field h-10" placeholder="To" value={newRoute.destination} onChange={(e) => setNewRoute({ ...newRoute, destination: e.target.value })} /><button type="button" className="btn btn-sm" onClick={addRoute}>Add</button></div></details>
                    <Field label="Vehicle"><select className="field mt-1" required value={form.vehicle} onChange={set("vehicle")}><option value="">Select...</option>{rows(vehicles.data).filter((v) => v.status === "ACTIVE").map((v) => <option key={v.id} value={v.id}>{v.number} ({v.total_seats} seats)</option>)}</select></Field>
                    <div className="grid grid-cols-2 gap-3"><Field label="Departure"><input className="field mt-1" type="datetime-local" required value={form.departure_at} onChange={set("departure_at")} /></Field><Field label="Arrival"><input className="field mt-1" type="datetime-local" required value={form.arrival_at} onChange={set("arrival_at")} /></Field></div>
                    <Field label="Fare per seat (Rs.)"><input className="field mt-1" type="number" min="1" step="0.01" required value={form.fare} onChange={set("fare")} /></Field>
                    <Field label="Notes for passengers"><input className="field mt-1" value={form.notes} onChange={set("notes")} /></Field>
                    <Field label="Return trip leaves (optional, leave empty for one way)"><input className="field mt-1" type="datetime-local" value={form.return_departure || ""} onChange={set("return_departure")} /></Field>
                    <button className="btn w-full">Send trip request</button>
                </form>
            </Modal>
        </>
    );
}

export function TripSeats() {
    const { id } = useParams();
    const company = useCompany();
    const trip = useFetch(() => api.get(`/company/trips/${id}/`, { auth: true }), [id]);
    const map = useFetch(() => api.get(`/company/trips/${id}/seats/`, { auth: true }), [id]);
    const [selected, setSelected] = useState([]);
    const [msg, setMsg] = useState("");
    if (map.loading || trip.loading) return <Skeleton className="h-64" />;
    if (map.error || trip.error) return <ErrorState message={map.error || trip.error} onRetry={() => { map.reload(); trip.reload(); }} />;
    const seats = map.data.seats;
    const byId = Object.fromEntries(seats.map((s) => [s.id, s]));
    const counts = seats.reduce((a, s) => ({ ...a, [s.status]: (a[s.status] || 0) + 1 }), {});
    const toggle = (sid) => setSelected((x) => (x.includes(sid) ? x.filter((i) => i !== sid) : [...x, sid]));
    const act = async (blocked) => {
        setMsg("");
        try { await api.post(`/company/trips/${id}/seats/`, { seat_ids: selected, blocked }, { auth: true }); setSelected([]); map.reload(); }
        catch (e) { setMsg(e.message); }
    };
    const write = canWrite(company);
    const t = trip.data;
    return (
        <>
            <Link to="/company/trips" className="text-sm font-semibold underline">← Trips</Link>
            <h1 className="text-2xl font-extrabold">{t.origin} → {t.destination} <Badge status={t.status} /></h1>
            <p className="text-slate-600">{map.data.vehicle} · {fmtDate(t.departure_at, { dateStyle: "medium", timeStyle: "short" })} · {money(t.fare)} per seat</p>
            <div className="flex flex-wrap gap-3 text-sm">{["AVAILABLE", "BOOKED", "HELD", "BLOCKED"].map((k) => <span key={k} className="flex items-center gap-2"><Badge status={k} /> {counts[k] || 0}</span>)}</div>
            {msg && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{msg}</p>}
            <SeatGrid seats={seats} selected={selected} readOnly={!write} isDisabled={(s) => ["BOOKED", "HELD"].includes(s.status)}
                onToggle={(sid) => toggle(sid)} renderTitle={(s) => byId[s.id]?.passenger ? `${byId[s.id].passenger} (${byId[s.id].booking})` : byId[s.id]?.status} />
            {write && <div className="flex flex-wrap items-center gap-3"><p className="text-sm text-slate-600">{selected.length} selected</p>
                <button className="btn-navy btn-sm" disabled={!selected.length} onClick={() => act(true)}>Block selected</button>
                <button className="btn-outline btn-sm" disabled={!selected.length} onClick={() => act(false)}>Unblock selected</button></div>}
            <p className="text-xs text-slate-500">Booked and held seats can’t be blocked. Hover a taken seat to see the passenger.</p>
        </>
    );
}
