import BusCard from "./BusCard";
import { EmptyState } from "../ui/kit";

export default function BusList({ trips, basePath = "/buses", action }) {
    if (!trips.length) return <EmptyState title="No trips found" text="Try another date or route, or clear your filters." action={action} />;
    return <div className="space-y-4">{trips.map((trip) => <BusCard key={trip.id} trip={trip} basePath={basePath} />)}</div>;
}
