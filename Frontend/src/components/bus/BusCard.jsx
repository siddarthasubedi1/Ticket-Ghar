import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import ViewDetails from "../booking/ViewDetails";
import { fmtDate, money, mediaUrl } from "../../services/api";

export default function BusCard({ trip, basePath = "/buses" }) {
    return (
        <article className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_8px_28px_-24px_rgba(20,35,61,.55)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_45px_-25px_rgba(20,35,61,.42)] sm:flex-row">
            {trip.vehicle_image && <div className="hover-zoom hidden w-52 shrink-0 overflow-hidden bg-slate-100 sm:block"><img src={mediaUrl(trip.vehicle_image)} alt="" loading="lazy" className="h-full w-full object-cover" /></div>}
            <div className="flex-1 p-5 sm:p-6">
                <p className="flex items-center gap-2 text-sm font-bold text-brand-dark">{trip.operator}
                    {trip.operator_rating ? <span className="flex items-center gap-0.5 text-slate-600"><Star className="h-3.5 w-3.5 fill-brand text-brand" aria-hidden="true" />{trip.operator_rating}</span> : null}
                    {trip.flight_number && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{trip.flight_number}</span>}</p>
                <h2 className="mt-1 text-xl font-extrabold">{trip.origin} to {trip.destination}</h2>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                    <span>{fmtDate(trip.departure_at, { dateStyle: "medium" })}</span>
                    <span>Departs {fmtDate(trip.departure_at, { timeStyle: "short" })}</span>
                    <span>Arrives {fmtDate(trip.arrival_at, { timeStyle: "short" })}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{trip.vehicle_type}</span>
                    {(trip.facilities || []).slice(0, 4).map((f) => <span key={f} className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">{f}</span>)}
                </div>
                <ViewDetails booking={{ trip }} />
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-gradient-to-br from-orange-50 to-white p-5 sm:w-52 sm:flex-col sm:justify-center sm:border-l sm:border-t-0">
                <div className="sm:text-center"><p className="text-xs text-slate-500">From</p><p className="text-2xl font-extrabold">{money(trip.fare)}</p></div>
                <Link to={`${basePath}/${trip.id}`} className="btn h-11 px-5 text-sm">View seats</Link>
            </div>
        </article>
    );
}
