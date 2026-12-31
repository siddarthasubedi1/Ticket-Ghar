import ViewDetails from "./ViewDetails";
import { Badge } from "../ui/kit";
import { fmtDate, money } from "../../services/api";

export function serviceTitle(b) {
    if (b.trip) return `${b.trip.origin} → ${b.trip.destination}`;
    if (b.time_slot) return b.time_slot.activity_name;
    return b.departure?.package_title;
}
export function serviceWhen(b) {
    if (b.trip) return fmtDate(b.trip.departure_at, { dateStyle: "medium", timeStyle: "short" });
    if (b.time_slot) return fmtDate(b.time_slot.starts_at, { dateStyle: "medium", timeStyle: "short" });
    return fmtDate(b.departure?.start_date, { dateStyle: "long" });
}
export function serviceProvider(b) {
    return b.trip?.operator || b.time_slot?.provider_name || b.departure?.provider_name;
}

export function BookingSummary({ booking }) {
    return (
        <section className="card" aria-label="Booking summary">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <p className="text-sm font-semibold text-brand-dark">{serviceProvider(booking)}</p>
                    <h2 className="text-xl font-extrabold">{serviceTitle(booking)}</h2>
                    <p className="text-sm text-slate-600">{serviceWhen(booking)}</p>
                </div>
                <Badge status={booking.status} />
            </div>
            <ul className="mt-4 divide-y divide-slate-100 text-sm">
                {booking.passengers.map((p, i) => (
                    <li key={i} className="flex justify-between py-2"><span>{p.name}, age {p.age}</span><span className="font-semibold">{p.seat_number ? `Seat ${p.seat_number}` : "1 ticket"}</span></li>
                ))}
            </ul>
            <p className="mt-3 flex justify-between border-t border-dashed border-slate-300 pt-3 text-lg font-extrabold"><span>Total for {booking.quantity}</span><span>{money(booking.total_amount)}</span></p>
            <p className="mt-1 text-xs text-slate-500">Booking reference {booking.code}</p>
            <ViewDetails booking={booking} />
        </section>
    );
}
