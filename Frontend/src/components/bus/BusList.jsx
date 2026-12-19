import BusCard from "./BusCard";

export default function BusList({ trips }) {
    if (!trips.length)
        return <div className="card text-center"><p className="font-bold">No buses found</p><p className="text-sm text-slate-600">Try another route or date.</p></div>;
    return <div className="space-y-4">{trips.map((trip) => <BusCard key={trip.id} trip={trip} />)}</div>;
}
