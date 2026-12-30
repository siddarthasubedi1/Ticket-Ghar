import { useSearchParams } from "react-router-dom";
import SearchTabs from "../components/home/SearchTabs";
import BusList from "../components/bus/BusList";
import { ErrorState, Skeleton } from "../components/ui/kit";
import { PageHero, SortChips, useSort, Routes, Faq, PAY_FAQ, TICKET_FAQ } from "../components/common/Explore";
import useFetch from "../hooks/fetch";

const SORTERS = {
    cheap: (a, b) => a.fare - b.fare,
    early: (a, b) => new Date(a.departure_at) - new Date(b.departure_at),
    fast: (a, b) => (new Date(a.arrival_at) - new Date(a.departure_at)) - (new Date(b.arrival_at) - new Date(b.departure_at)),
};

export default function TransportSearch({ theme, only, title, intro, search, routes, faq }) {
    const [params] = useSearchParams();
    const query = params.toString();
    const { data, loading, error, reload } = useFetch(() => search(query), [query, only]);
    const [trips, sort, setSort] = useSort(data, SORTERS);
    return (
        <div className="page max-w-5xl">
            <PageHero theme={theme} title={title} intro={intro}><SearchTabs key={query} only={only} initial={Object.fromEntries(params)} /></PageHero>
            {loading ? <div className="space-y-4"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
                : error ? <ErrorState message={error} onRetry={reload} />
                    : <>
                        <SortChips value={sort} onChange={setSort} options={[["default", "Recommended"], ["cheap", "Cheapest"], ["early", "Earliest"], ["fast", "Fastest"]]} />
                        <BusList trips={trips} basePath={`/${only}`} />
                    </>}
            <Routes base={`/${only}`} routes={routes} />
            <Faq items={[...faq, PAY_FAQ, TICKET_FAQ]} />
        </div>
    );
}
