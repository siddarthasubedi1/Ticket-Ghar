import { Link } from "react-router-dom";

const fmt = (iso, options) => new Date(iso).toLocaleString("en-US", { timeZone: "Asia/Kathmandu", ...options });

export default function BusCard({ trip }) {
    return (
        <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md sm:flex-row">
            <div className="flex-1 p-5">
                <p className="text-sm font-semibold text-brand">{trip.operator}</p>
                <h2 className="mt-1 text-xl font-extrabold">{trip.origin} to {trip.destination}</h2>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                    <span>{fmt(trip.departure_at, { dateStyle: "medium" })}</span>
                    <span>Departs {fmt(trip.departure_at, { timeStyle: "short" })}</span>
                    <span>Arrives {fmt(trip.arrival_at, { timeStyle: "short" })}</span>
                </div>
                <span className="mt-3 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{trip.vehicle_type}</span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t-2 border-dashed border-slate-200 bg-orange-50/60 p-5 sm:w-52 sm:flex-col sm:justify-center sm:border-l-2 sm:border-t-0">
                <div className="sm:text-center"><p className="text-xs text-slate-500">From</p><p className="text-2xl font-extrabold">Rs. {Number(trip.fare).toLocaleString("en-IN")}</p></div>
                <Link to={`/buses/${trip.id}`} className="btn h-11 px-5 text-sm">View seats</Link>
            </div>
        </article>
    );
}
