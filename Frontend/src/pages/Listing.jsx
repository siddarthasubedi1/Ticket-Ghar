import { Link } from "react-router-dom";
import { api, rows } from "../services/api";
import useFetch from "../hooks/fetch";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/kit";
import ViewDetails from "../components/booking/ViewDetails";
import ServiceCard from "../components/common/ServiceCard";

export const ActivityListing = ({ type, title, intro, base }) => {
    const { data, loading, error, reload } = useFetch(async () => rows(await api.get(`/activities/?type=${type}`)), [type]);
    return (
        <ListShell title={title} intro={intro} loading={loading} error={error} reload={reload} items={data}
            render={(a) => <div key={a.id}><ServiceCard to={`${base}/${a.id}`} image={a.cover} title={a.name} subtitle={a.operator} price={a.price}
                meta={[a.location, `${a.duration_minutes} min`, a.difficulty]} rating={a.rating_avg} ratingCount={a.rating_count} /><ViewDetails booking={{ time_slot: { activity_id: a.id } }} /></div>} />
    );
};

export const PackageListing = () => {
    const { data, loading, error, reload } = useFetch(async () => rows(await api.get("/packages/")), []);
    return (
        <ListShell title="Travel packages" intro="Guided trips with transport, stays and itineraries sorted for you." loading={loading} error={error} reload={reload} items={data}
            render={(p) => <div key={p.id}><ServiceCard to={`/travel/${p.id}`} image={p.cover} title={p.title} subtitle={p.operator} price={p.price} priceLabel="From"
                meta={[`${p.days} days`, p.difficulty]} rating={p.rating_avg} ratingCount={p.rating_count} /><ViewDetails booking={{ departure: { package_id: p.id } }} /></div>} />
    );
};

function ListShell({ title, intro, loading, error, reload, items, render }) {
    return (
        <div className="page">
            <header><h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1><p className="mt-2 max-w-2xl text-slate-600">{intro}</p></header>
            {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}</div>
                : error ? <ErrorState message={error} onRetry={reload} />
                    : !items?.length ? <EmptyState title="Nothing available yet" text="No approved operators have published listings here. Please check back soon." action={<Link to="/" className="btn mt-2">Back to home</Link>} />
                        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(render)}</div>}
        </div>
    );
}
