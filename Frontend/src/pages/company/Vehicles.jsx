import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { api, mediaUrl } from "../../services/api";
import useFetch from "../../hooks/fetch";
import { Badge, EmptyState, ErrorState, Field, Modal, Pager, Skeleton } from "../../components/ui/kit";
import { Table, canWrite, useCompany, usePaged } from "../../components/company/hooks";

const TYPES = [["GENERAL", "General"], ["EXTERIOR", "Exterior"], ["INTERIOR", "Interior"], ["SEAT_LAYOUT", "Seat layout"]];

export function Vehicles() {
    const company = useCompany();
    const [filters, setFilters] = useState({ search: "", status: "" });
    const { rowsOf, count, page, setPage, loading, error, reload } = usePaged("/company/vehicles/", filters);
    const [adding, setAdding] = useState(false);
    const [form, setForm] = useState({ number: "", vehicle_type: "", model_name: "", total_seats: 40, seat_columns: 4, aisle_after: 2 });
    const [err, setErr] = useState("");
    const [sent, setSent] = useState(false);
    const vehicleBased = ["BUS", "FLIGHT"].includes(company.provider_type);

    const create = async (e) => {
        e.preventDefault(); setErr("");
        try { await api.post("/company/vehicles/", { ...form, total_seats: Number(form.total_seats), seat_columns: Number(form.seat_columns), aisle_after: Number(form.aisle_after) }, { auth: true }); setAdding(false); setSent(true); }
        catch (e2) { setErr(e2.message); }
    };
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold">Vehicles</h1>
                {canWrite(company) && vehicleBased && <button className="btn btn-sm" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Add vehicle</button>}
            </div>
            {sent && <p role="status" className="notice-ok">Vehicle request sent to the admin for approval.</p>}
            {!vehicleBased && <p className="card text-sm text-slate-600">Your company offers activities or packages, which are managed under <Link className="font-bold underline" to="/company/capacity">Capacity</Link>.</p>}
            <div className="flex flex-wrap items-end gap-3">
                <label className="label">Search<input className="field mt-1 h-10" placeholder="Number or model" value={filters.search} onChange={(e) => { setFilters({ ...filters, search: e.target.value }); setPage(1); }} /></label>
                <label className="label">Status<select className="field mt-1 h-10" value={filters.status} onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}><option value="">All</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="MAINTENANCE">Maintenance</option></select></label>
            </div>
            {loading ? <Skeleton className="h-48" /> : error ? <ErrorState message={error} onRetry={reload} /> : !rowsOf.length ? <EmptyState title="No vehicles" text={vehicleBased ? "Add your first vehicle to start scheduling trips." : undefined} /> : (
                <>
                    <Table head={["Registration", "Model / type", "Seats", "Upcoming trips", "Status", ""]}>
                        {rowsOf.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-bold">{v.number}</td><td className="px-4 py-3">{v.model_name || "-"} <span className="text-slate-500">{v.vehicle_type}</span></td>
                                <td className="px-4 py-3">{v.total_seats}</td><td className="px-4 py-3">{v.upcoming_trips}</td><td className="px-4 py-3"><Badge status={v.status} /></td>
                                <td className="px-4 py-3 text-right"><Link className="font-bold text-brand-dark underline" to={`/company/vehicles/${v.id}`}>Open</Link></td>
                            </tr>))}
                    </Table>
                    <Pager page={page} count={count} onPage={setPage} />
                </>)}
            <Modal open={adding} title="Add vehicle" onClose={() => setAdding(false)}>
                <form onSubmit={create} className="space-y-3">
                    {err && <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700">{err}</p>}
                    <Field label="Registration number"><input className="field mt-1" required value={form.number} onChange={set("number")} /></Field>
                    <Field label="Vehicle type (e.g. Deluxe AC)"><input className="field mt-1" required value={form.vehicle_type} onChange={set("vehicle_type")} /></Field>
                    <Field label="Model"><input className="field mt-1" value={form.model_name} onChange={set("model_name")} /></Field>
                    <div className="grid grid-cols-3 gap-3">
                        <Field label="Seats"><input className="field mt-1" type="number" min="1" required value={form.total_seats} onChange={set("total_seats")} /></Field>
                        <Field label="Columns"><input className="field mt-1" type="number" min="1" max="10" value={form.seat_columns} onChange={set("seat_columns")} /></Field>
                        <Field label="Aisle after col."><input className="field mt-1" type="number" min="0" max="9" value={form.aisle_after} onChange={set("aisle_after")} /></Field>
                    </div>
                    <p className="text-xs text-slate-500">Seats are generated from these numbers (e.g. 4 columns, aisle after 2 gives a 2+2 layout).</p>
                    <button className="btn w-full">Send vehicle request</button>
                </form>
            </Modal>
        </>
    );
}

export function VehicleDetail() {
    const { id } = useParams();
    const company = useCompany();
    const { data: v, loading, error, reload } = useFetch(() => api.get(`/company/vehicles/${id}/`, { auth: true }), [id]);
    const [kind, setKind] = useState("EXTERIOR");
    const [msg, setMsg] = useState("");
    if (loading) return <Skeleton className="h-64" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    const write = canWrite(company);
    const patch = async (body) => { setMsg(""); try { await api.patch(`/company/vehicles/${id}/`, body, { auth: true }); reload(); } catch (e) { setMsg(e.message); } };
    const upload = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        const fd = new FormData(); fd.append("image", file); fd.append("image_type", kind);
        try { await api.post(`/company/vehicles/${id}/photos/`, fd, { auth: true, form: true }); reload(); } catch (err) { setMsg(err.message); }
        e.target.value = "";
    };
    const remove = async (photo) => { try { await api.del(`/company/vehicles/${id}/photos/?photo=${photo}`, { auth: true }); reload(); } catch (err) { setMsg(err.message); } };
    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold">{v.number} <Badge status={v.status} /></h1>
                <Link to={`/company/trips?vehicle=${v.id}`} className="btn-outline btn-sm">Trips for this vehicle</Link>
            </div>
            {msg && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{msg}</p>}
            <section className="card grid gap-4 sm:grid-cols-4">
                <div><p className="text-xs text-slate-500">Model</p><p className="font-bold">{v.model_name || "-"}</p></div>
                <div><p className="text-xs text-slate-500">Type</p><p className="font-bold">{v.vehicle_type}</p></div>
                <div><p className="text-xs text-slate-500">Capacity</p><p className="font-bold">{v.total_seats} seats</p></div>
                <div><p className="text-xs text-slate-500">Layout</p><p className="font-bold">{v.seat_columns} columns, aisle after {v.aisle_after}</p></div>
                {write && <label className="label sm:col-span-2">Status<select className="field mt-1" value={v.status} onChange={(e) => patch({ status: e.target.value })}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="MAINTENANCE">Under maintenance</option></select></label>}
            </section>
            <section className="card space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-lg font-extrabold">Photographs</h2>
                    {write && <div className="flex items-end gap-2"><label className="label">Type<select className="field mt-1 h-10" value={kind} onChange={(e) => setKind(e.target.value)}>{TYPES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
                        <label className="btn btn-sm cursor-pointer">Upload<input type="file" accept="image/*" className="sr-only" onChange={upload} /></label></div>}</div>
                {!v.photos.length ? <p className="text-sm text-slate-500">No photos yet.</p> : TYPES.map(([k, n]) => {
                    const list = v.photos.filter((p) => p.image_type === k); if (!list.length) return null;
                    return <div key={k}><h3 className="mb-2 text-sm font-bold text-slate-600">{n}</h3><div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {list.map((p) => <figure key={p.id} className="group hover-zoom relative overflow-hidden rounded-xl"><img src={mediaUrl(p.url)} alt={p.caption || `${n} photo`} className="h-36 w-full object-cover" loading="lazy" />
                            {write && <button type="button" onClick={() => remove(p.id)} className="absolute right-2 top-2 rounded-lg bg-white/90 px-2 py-1 text-xs font-bold text-red-700 opacity-0 focus:opacity-100 group-hover:opacity-100">Delete</button>}</figure>)}</div></div>;
                })}
            </section>
        </>
    );
}
