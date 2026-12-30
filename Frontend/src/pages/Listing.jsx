import { Link } from "react-router-dom";
import { api, rows } from "../services/api";
import useFetch from "../hooks/fetch";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/kit";
import ViewDetails from "../components/booking/ViewDetails";
import ServiceCard from "../components/common/ServiceCard";
import { PageHero, SortChips, useSort, Faq, PAY_FAQ, TICKET_FAQ } from "../components/common/Explore";

export const ActivityListing = ({ type, title, intro, base }) => {
    const { data, loading, error, reload } = useFetch(async () => rows(await api.get(`/activities/?type=${type}`)), [type]);
    return (
        <ListShell theme={type === "CABLE_CAR" ? "cable" : "air"} title={title} intro={intro} loading={loading} error={error} reload={reload} items={data}
            render={(a) => <div key={a.id}><ServiceCard to={`${base}/${a.id}`} image={a.cover} title={a.name} subtitle={a.operator} price={a.price}
                meta={[a.location, `${a.duration_minutes} min`, a.difficulty]} rating={a.rating_avg} ratingCount={a.rating_count} /><ViewDetails booking={{ time_slot: { activity_id: a.id } }} /></div>} />
    );
};

export const PackageListing = () => {
    const { data, loading, error, reload } = useFetch(async () => rows(await api.get("/packages/")), []);
    return (
        <ListShell theme="trip" title="Travel packages" intro="Guided trips with transport, stays and itineraries sorted for you." loading={loading} error={error} reload={reload} items={data}
            render={(p) => <div key={p.id}><ServiceCard to={`/travel/${p.id}`} image={p.cover} title={p.title} subtitle={p.operator} price={p.price} priceLabel="From"
                meta={[`${p.days} days`, p.difficulty]} rating={p.rating_avg} ratingCount={p.rating_count} /><ViewDetails booking={{ departure: { package_id: p.id } }} /></div>} />
    );
};

const SORTERS = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, rated: (a, b) => (b.rating_avg || 0) - (a.rating_avg || 0) };

function ListShell({ theme, title, intro, loading, error, reload, items, render }) {
    const [sorted, sort, setSort] = useSort(items, SORTERS);
    return (
        <div className="page">
            <PageHero theme={theme} title={title} intro={intro} />
            {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}</div>
                : error ? <ErrorState message={error} onRetry={reload} />
                    : !sorted.length ? <EmptyState title="Nothing available yet" text="No approved operators have published listings here. Please check back soon." action={<Link to="/" className="btn mt-2">Back to home</Link>} />
                        : <>
                            <SortChips value={sort} onChange={setSort} options={[["default", "Recommended"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["rated", "Top rated"]]} />
                            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{sorted.map(render)}</div>
                        </>}
            <Faq items={[PAY_FAQ, TICKET_FAQ]} />
        </div>
    );
}
