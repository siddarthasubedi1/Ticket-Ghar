import { useSearchParams } from "react-router-dom";
import SearchTabs from "../components/home/SearchTabs";
import BusList from "../components/bus/BusList";
import { ErrorState, Skeleton } from "../components/ui/kit";
import useFetch from "../hooks/fetch";
import { searchBuses } from "../services/busService";

export default function Buses() {
    const [params] = useSearchParams();
    const query = params.toString();
    const { data, loading, error, reload } = useFetch(() => searchBuses(query), [query]);
    return (
        <div className="page max-w-5xl">
            <h1 className="text-3xl font-extrabold">Bus tickets</h1>
            <div className="card"><SearchTabs key={query} only="buses" initial={Object.fromEntries(params)} /></div>
            {loading ? <div className="space-y-4"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
                : error ? <ErrorState message={error} onRetry={reload} /> : <BusList trips={data || []} />}
        </div>
    );
}
