import BusCard from "./BusCard";

export default function BusList({ trips, basePath = "/buses" }) {
    if (!trips.length)
        return <div className="card text-center"><p className="font-bold">No trips found</p><p className="text-sm text-slate-600">Try another route or date.</p></div>;
    return <div className="space-y-4">{trips.map((trip) => <BusCard key={trip.id} trip={trip} basePath={basePath} />)}</div>;
}
