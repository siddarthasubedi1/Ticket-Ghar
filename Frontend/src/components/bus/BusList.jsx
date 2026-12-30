import BusCard from "./BusCard";

export default function BusList({ trips, basePath = "/buses" }) {
    if (!trips.length)
        return <div className="card flex flex-col items-center gap-2 text-center"><img src="/images/scene.svg" alt="" className="h-40 w-full rounded-xl object-cover" /><p className="text-xl font-extrabold">No trips found</p><p className="text-sm text-slate-600">Try another date, or see every available route.</p><a href={basePath} className="btn">Show all trips</a></div>;
    return <div className="space-y-4">{trips.map((trip) => <BusCard key={trip.id} trip={trip} basePath={basePath} />)}</div>;
}
