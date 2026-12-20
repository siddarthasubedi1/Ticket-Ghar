import { useSearchParams } from "react-router-dom";
import BusList from "../components/bus/BusList";
import { ErrorState, Skeleton } from "../components/ui/kit";
import SearchTabs from "../components/home/SearchTabs";
import useFetch from "../hooks/fetch";
import { searchFlights } from "../services/busService";

export default function Flights() {
    const [params] = useSearchParams();
    const query = params.toString();
    const { data, loading, error, reload } = useFetch(() => searchFlights(query), [query]);
    return (
        <div className="page max-w-5xl">
            <h1 className="text-3xl font-extrabold">Flights</h1>
            <div className="card"><SearchTabs key={query} only="flights" initial={Object.fromEntries(params)} /></div>
            {loading ? <div className="space-y-4"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
                : error ? <ErrorState message={error} onRetry={reload} /> : <BusList trips={data || []} basePath="/flights" />}
        </div>
    );
}
