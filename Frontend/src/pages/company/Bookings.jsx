import { useState } from "react";
import { api, fmtDate, money } from "../../services/api";
import { Badge, EmptyState, ErrorState, Modal, Pager, Skeleton } from "../../components/ui/kit";
import { DateRange, Table, usePaged } from "../../components/company/hooks";

export default function Bookings() {
    const [filters, setFilters] = useState({ search: "", status: "", date_from: "", date_to: "" });
    const { rowsOf, count, page, setPage, loading, error, reload } = usePaged("/company/bookings/", filters);
    const [open, setOpen] = useState(null);
    const f = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1); };
    return (
        <>
            <h1 className="text-2xl font-extrabold">Bookings</h1>
            <div className="flex flex-wrap items-end gap-3">
                <label className="label">Search<input className="field mt-1 h-10" placeholder="Reference or passenger" value={filters.search} onChange={f("search")} /></label>
                <label className="label">Status<select className="field mt-1 h-10" value={filters.status} onChange={f("status")}><option value="">All</option><option>CONFIRMED</option><option>PENDING</option><option>CANCELLED</option><option>EXPIRED</option></select></label>
                <DateRange value={filters} onChange={(v) => { setFilters(v); setPage(1); }} />
            </div>
            {loading ? <Skeleton className="h-48" /> : error ? <ErrorState message={error} onRetry={reload} /> : !rowsOf.length ? <EmptyState title="No bookings found" /> : (
                <>
                    <Table head={["Reference", "Service", "When", "Customer", "Seats / qty", "Amount", "Booking", "Payment"]}>
                        {rowsOf.map((b) => (
                            <tr key={b.code} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(b)}>
                                <td className="px-4 py-3 font-bold"><button className="underline" onClick={() => setOpen(b)}>{b.code}</button></td><td className="px-4 py-3">{b.service}</td>
                                <td className="px-4 py-3">{fmtDate(b.when, { dateStyle: "medium", timeStyle: b.when?.includes?.("T") ? "short" : undefined })}</td><td className="px-4 py-3">{b.customer.name}</td>
                                <td className="px-4 py-3">{b.seats.length ? b.seats.join(", ") : `×${b.quantity}`}</td><td className="px-4 py-3">{money(b.total_amount)}</td>
                                <td className="px-4 py-3"><Badge status={b.status} /></td><td className="px-4 py-3"><Badge status={b.payment_status} /></td></tr>))}
                    </Table>
                    <Pager page={page} count={count} onPage={setPage} />
                </>)}
            <Modal open={!!open} title={`Booking ${open?.code}`} onClose={() => setOpen(null)}>
                {open && <div className="space-y-3 text-sm">
                    <p><b>{open.service}</b><br />{fmtDate(open.when, { dateStyle: "medium", timeStyle: "short" })}</p>
                    <p><b>Customer:</b> {open.customer.name}<br />{open.customer.email} · {open.customer.phone}</p>
                    <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">{open.passengers.map((p, i) => <li key={i} className="flex justify-between px-3 py-2"><span>{p.name} · {p.age} · {p.gender}</span><span className="font-semibold">{open.seats[i] ? `Seat ${open.seats[i]}` : ""}</span></li>)}</ul>
                    <p className="flex justify-between font-bold"><span>Total</span><span>{money(open.total_amount)}</span></p>
                    <p className="text-xs text-slate-500">Customer email is partly hidden. Full phone numbers are visible to owners and managers only.</p>
                </div>}
            </Modal>
        </>
    );
}
