import { useState } from "react";
import { api, fmtDate, mediaUrl, money } from "../../services/api";
import useFetch from "../../hooks/fetch";
import { Badge, EmptyState, ErrorState, Skeleton } from "../../components/ui/kit";
import { Table, canWrite, useCompany } from "../../components/company/hooks";

const Load = ({ res, children, empty }) => res.loading ? <Skeleton className="h-48" /> : res.error ? <ErrorState message={res.error} onRetry={res.reload} /> : empty ? <EmptyState title={empty} /> : children;

export function Capacity() {
    const res = useFetch(() => api.get("/company/capacity/", { auth: true }), []);
    const d = res.data;
    return (
        <>
            <h1 className="text-2xl font-extrabold">Capacity</h1>
            <p className="text-sm text-slate-600">Remaining places for activities and packages. Seat-based trips are managed from <b>Trips & schedules</b> → Seat map.</p>
            <Load res={res} empty={d && !d.slots.length && !d.departures.length && "No upcoming activity slots or package departures"}>
                {d?.slots.length > 0 && <><h2 className="text-lg font-extrabold">Activity time slots</h2><Table head={["Activity", "Starts", "Capacity", "Booked", "Remaining"]}>{d.slots.map((s) => <tr key={s.id}><td className="px-4 py-3 font-bold">{s.activity_name}</td><td className="px-4 py-3">{fmtDate(s.starts_at, { dateStyle: "medium", timeStyle: "short" })}</td><td className="px-4 py-3">{s.capacity}</td><td className="px-4 py-3">{s.booked_count}</td><td className="px-4 py-3 font-bold">{s.remaining}</td></tr>)}</Table></>}
                {d?.departures.length > 0 && <><h2 className="text-lg font-extrabold">Package departures</h2><Table head={["Package", "Start date", "Capacity", "Booked", "Remaining"]}>{d.departures.map((s) => <tr key={s.id}><td className="px-4 py-3 font-bold">{s.package_title}</td><td className="px-4 py-3">{fmtDate(s.start_date, { dateStyle: "long" })}</td><td className="px-4 py-3">{s.capacity}</td><td className="px-4 py-3">{s.booked_count}</td><td className="px-4 py-3 font-bold">{s.remaining}</td></tr>)}</Table></>}
            </Load>
        </>
    );
}

export function Customers() {
    const res = useFetch(() => api.get("/company/customers/", { auth: true }), []);
    return (<><h1 className="text-2xl font-extrabold">Customers</h1><p className="text-sm text-slate-600">Customers with confirmed bookings. Contact details are masked for privacy.</p>
        <Load res={res} empty={res.data && !res.data.length && "No customers yet"}><Table head={["Name", "Email", "Bookings", "Total spent"]}>{(res.data || []).map((c, i) => <tr key={i}><td className="px-4 py-3 font-bold">{c.name}</td><td className="px-4 py-3">{c.email}</td><td className="px-4 py-3">{c.bookings}</td><td className="px-4 py-3">{money(c.total_spent)}</td></tr>)}</Table></Load></>);
}

export function Revenue() {
    const [group, setGroup] = useState("day");
    const [period, setPeriod] = useState("90d");
    const res = useFetch(() => api.get(`/company/revenue/?group=${group}&period=${period}`, { auth: true }), [group, period]);
    const d = res.data;
    return (
        <>
            <h1 className="text-2xl font-extrabold">Revenue</h1>
            <div className="flex gap-3">
                <label className="label">Group by<select className="field mt-1 h-10" value={group} onChange={(e) => setGroup(e.target.value)}><option value="day">Day</option><option value="month">Month</option></select></label>
                <label className="label">Period<select className="field mt-1 h-10" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="30d">30 days</option><option value="90d">90 days</option><option value="year">This year</option></select></label>
            </div>
            <Load res={res}>
                {d && <><div className="grid gap-4 sm:grid-cols-3">{[["Gross paid", d.gross], ["Refunds", d.refunded], ["Net revenue", d.net]].map(([l, v]) => <div key={l} className="card"><p className="text-sm font-semibold text-slate-500">{l}</p><p className="text-2xl font-extrabold">{money(v)}</p></div>)}</div>
                    {!d.rows.length ? <EmptyState title="No payments in this period" /> : <Table head={["Period", "Payments", "Revenue"]}>{d.rows.map((r) => <tr key={r.period}><td className="px-4 py-3 font-bold">{fmtDate(r.period, group === "month" ? { month: "long", year: "numeric" } : { dateStyle: "medium" })}</td><td className="px-4 py-3">{r.payments}</td><td className="px-4 py-3">{money(r.revenue)}</td></tr>)}</Table>}</>}
            </Load>
        </>
    );
}

export function Reviews() {
    const res = useFetch(() => api.get("/company/reviews/", { auth: true }), []);
    return (<><h1 className="text-2xl font-extrabold">Reviews</h1>
        <Load res={res} empty={res.data && !res.data.length && "No approved reviews yet"}><ul className="space-y-3">{(res.data || []).map((r) => <li key={r.id} className="card"><p className="font-bold"><span className="text-brand" aria-label={`${r.rating} stars`}>{"★".repeat(r.rating)}</span> {r.title}</p><p className="text-sm text-slate-700">{r.comment}</p><p className="mt-1 text-xs text-slate-500">{r.author} · {fmtDate(r.created_at)}</p></li>)}</ul></Load></>);
}

export function CompanyProfile() {
    const company = useCompany();
    const res = useFetch(() => api.get("/company/profile/", { auth: true }), []);
    const [form, setForm] = useState(null);
    const [msg, setMsg] = useState({ ok: "", err: "" });
    const p = form || res.data;
    const owner = company.role === "OWNER";
    const set = (k) => (e) => setForm({ ...(form || res.data), [k]: e.target.value });
    const save = async (e) => {
        e.preventDefault(); setMsg({ ok: "", err: "" });
        const { email, phone, address, website, tagline, description, operating_locations } = p;
        try { await api.patch("/company/profile/", { email, phone, address, website, tagline, description, operating_locations }, { auth: true }); setMsg({ ok: "Profile saved.", err: "" }); }
        catch (er) { setMsg({ ok: "", err: er.message }); }
    };
    const upload = (field) => async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const body = new FormData();
        body.append(field, file);
        e.target.value = "";
        setMsg({ ok: "", err: "" });
        try { await api.patch("/company/profile/", body, { auth: true, form: true }); setForm(null); res.reload(); setMsg({ ok: "Image saved.", err: "" }); }
        catch (er) { setMsg({ ok: "", err: er.message }); }
    };
    return (
        <>
            <h1 className="text-2xl font-extrabold">Company profile</h1>
            <Load res={res}>{p && (
                <form onSubmit={save} className="card grid gap-4 sm:grid-cols-2">
                    {msg.ok && <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-sm text-emerald-800 sm:col-span-2">{msg.ok}</p>}
                    {msg.err && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700 sm:col-span-2">{msg.err}</p>}
                    <div className="sm:col-span-2 flex flex-wrap items-center gap-3"><b className="text-lg">{p.name}</b><Badge status={p.status} />{p.is_verified && <Badge status="APPROVED">Verified</Badge>}<span className="text-sm text-slate-500">Reg. {p.registration_number}</span></div>
                    {owner && [["logo", "Logo"], ["cover_image", "Cover image"]].map(([k, l]) => (
                        <div key={k}><label className="label">{l}<input type="file" accept="image/*" className="mt-1 block w-full text-sm font-normal" onChange={upload(k)} /></label>
                            {res.data?.[k] && <img src={mediaUrl(res.data[k])} alt={`Current ${l.toLowerCase()}`} className="mt-2 h-20 rounded-lg border border-line object-contain" />}</div>))}
                    {[["email", "Email"], ["phone", "Phone"], ["address", "Address"], ["website", "Website"], ["tagline", "Tagline"]].map(([k, l]) => <label key={k} className="label">{l}<input className="field mt-1" disabled={!owner} value={p[k] || ""} onChange={set(k)} /></label>)}
                    <label className="label sm:col-span-2">Operating locations<textarea className="field mt-1 h-20 py-2" disabled={!owner} value={p.operating_locations || ""} onChange={set("operating_locations")} /></label>
                    <label className="label sm:col-span-2">Description<textarea className="field mt-1 h-28 py-2" disabled={!owner} value={p.description || ""} onChange={set("description")} /></label>
                    {owner ? <button className="btn sm:col-span-2">Save profile</button> : <p className="text-sm text-slate-500 sm:col-span-2">Only the company owner can edit these details. {canWrite(company) ? "" : ""}</p>}
                    <p className="text-xs text-slate-500 sm:col-span-2">Name, registration number and approval status are managed by TicketGhar. Contact us to change them. Change your password under <a className="underline" href="/change-password">account settings</a>.</p>
                </form>)}</Load>
        </>
    );
}
