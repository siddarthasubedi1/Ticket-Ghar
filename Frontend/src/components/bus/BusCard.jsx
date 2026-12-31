import { Link } from "react-router-dom";
import { Plane, Bus, Star } from "lucide-react";
import ViewDetails from "../booking/ViewDetails";
import { duration, fmtDate, money, mediaUrl } from "../../services/api";

const time = { hour: "2-digit", minute: "2-digit" };

export default function BusCard({ trip, basePath = "/buses" }) {
    const Icon = basePath === "/flights" ? Plane : Bus;
    return (
        <article className="card flex flex-col overflow-visible p-0 sm:flex-row">
            {trip.vehicle_image && <img src={mediaUrl(trip.vehicle_image)} alt="" loading="lazy" className="hidden w-44 shrink-0 rounded-l-xl object-cover lg:block" />}
            <div className="min-w-0 flex-1 p-5">
                <p className="flex flex-wrap items-center gap-2 font-bold">{trip.operator}
                    {trip.operator_rating ? <span className="flex items-center gap-1 text-sm text-slate-600"><Star className="h-3.5 w-3.5 fill-brand text-brand" aria-label="Rating" />{trip.operator_rating}</span> : null}
                    <span className="tag">{trip.flight_number || trip.vehicle_type}</span></p>
                <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-3">
                    <div><p className="text-xl font-extrabold">{fmtDate(trip.departure_at, time)}</p><h2 className="text-sm font-semibold text-slate-600">{trip.origin}</h2></div>
                    <div className="text-center text-xs font-semibold text-slate-500">
                        <span className="flex items-center gap-2 before:h-px before:flex-1 before:bg-slate-300 after:h-px after:flex-1 after:bg-slate-300"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                        {duration(trip.departure_at, trip.arrival_at)}
                    </div>
                    <div className="text-right"><p className="text-xl font-extrabold">{fmtDate(trip.arrival_at, time)}</p><p className="text-sm font-semibold text-slate-600">{trip.destination}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-sm text-slate-600">{fmtDate(trip.departure_at, { weekday: "short", day: "numeric", month: "short" })}</span>
                    {(trip.facilities || []).slice(0, 4).map((f) => <span key={f} className="tag">{f}</span>)}
                </div>
                <ViewDetails booking={{ trip }} />
            </div>
            <div className="stub flex items-center justify-between gap-4 p-5 sm:w-48 sm:flex-col sm:justify-center">
                <div className="sm:text-center"><p className="text-xs text-slate-500">Per seat</p><p className="text-2xl font-extrabold">{money(trip.fare)}</p></div>
                <Link to={`${basePath}/${trip.id}`} className="btn">View seats</Link>
            </div>
        </article>
    );
}
