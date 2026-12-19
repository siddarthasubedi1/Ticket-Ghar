import { useSearchParams } from "react-router-dom";
import SearchForm from "../components/home/SearchForm";
import BusList from "../components/bus/BusList";
import useFetch from "../hooks/fetch";
import { searchBuses } from "../services/busService";

const Skeleton = () => <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />;

export default function Buses() {
    const [params] = useSearchParams();
    const query = params.toString();
    const { data, loading, error } = useFetch(() => searchBuses(query), [query]);

    return (
        <div className="page">
            <h1 className="text-3xl font-extrabold">Bus tickets</h1>
            <div className="card"><SearchForm key={query} initial={Object.fromEntries(params)} /></div>
            {loading ? <div className="space-y-4"><Skeleton /><Skeleton /></div>
                : error ? <p role="alert" className="card text-red-700">{error}</p>
                    : <BusList trips={data || []} />}
        </div>
    );
}
