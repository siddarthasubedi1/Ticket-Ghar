import { Link } from "react-router-dom";
import { BadgeCheck, Bus, Map as MapIcon, Mountain, Plane, RotateCcw, ShieldCheck, Star, Ticket, TramFront, Wind } from "lucide-react";
import SearchTabs from "../components/home/SearchTabs";
import ServiceCard from "../components/common/ServiceCard";
import { ErrorState, Skeleton } from "../components/ui/kit";
import useFetch from "../hooks/fetch";
import { api, mediaUrl, rows } from "../services/api";

const CATEGORIES = [["/buses", "Bus tickets", "Pick your seat", Bus], ["/flights", "Flights", "Domestic routes", Plane], ["/cable-car", "Cable cars", "Temples and viewpoints", TramFront],
    ["/paragliding", "Paragliding", "Tandem flights", Wind], ["/paragliding", "Adventure", "Time-slot activities", Mountain], ["/travel", "Packages", "Multi-day trips", MapIcon]];
const WHY = [[ShieldCheck, "Verified payments", "An online booking is confirmed only after eSewa or Khalti verifies the money."],
    [BadgeCheck, "Approved operators", "Only companies approved by our team can list services."],
    [Ticket, "QR tickets", "Your ticket is in your account as soon as the booking is confirmed."],
    [RotateCcw, "Clear refunds", "Each operator's cancellation rules decide the refund. A cancelled trip is refunded in full."]];

function Section({ title, link, children }) {
    return (
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="section-title">{title}</h2>
                {link && <Link to={link[0]} className="text-sm font-bold text-brand-dark hover:underline">{link[1]}</Link>}
            </div>
            {children}
        </section>
    );
}

const Loading = ({ count = 3, className = "h-72" }) => <div role="status" aria-label="Loading" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: count }, (_, i) => <Skeleton key={i} className={className} />)}</div>;

export default function Home() {
    const places = useFetch(async () => rows(await api.get("/catalog/destinations/?featured=true")), []);
    const featured = useFetch(async () => {
        const [a, p] = await Promise.all([api.get("/activities/?page_size=3"), api.get("/packages/?page_size=3")]);
        return [
            ...rows(p).slice(0, 3).map((x) => ({ key: `p${x.id}`, to: `/travel/${x.id}`, title: x.title, meta: [`${x.days} days`], item: x })),
            ...rows(a).slice(0, 3).map((x) => ({ key: `a${x.id}`, to: `${x.activity_type === "CABLE_CAR" ? "/cable-car" : "/paragliding"}/${x.id}`, title: x.name, meta: [x.location, `${x.duration_minutes} min`], item: x })),
        ];
    }, []);
    const operators = useFetch(async () => rows(await api.get("/providers/public/?page_size=8")), []);
    const reviews = useFetch(async () => {
        const list = featured.data;
        if (!list?.length) return [];
        const details = await Promise.all(list.filter((x) => x.item.rating_count > 0).slice(0, 4).map((x) => api.get(x.key[0] === "p" ? `/packages/${x.item.id}/` : `/activities/${x.item.id}/`)));
        return details.flatMap((d) => d.reviews || []).slice(0, 3);
    }, [featured.data]);

    return (
        <>
            <section className="bg-navy bg-cover bg-[position:center_72%] text-white" style={{ backgroundImage: "linear-gradient(90deg, rgb(13 24 44 / .92), rgb(13 24 44 / .45)), url(/images/hero.jpg)" }}>
                <div className="mx-auto max-w-6xl px-4 pb-28 pt-14 sm:px-6 sm:pt-24">
                    <h1 className="max-w-2xl text-4xl font-extrabold sm:text-5xl">Your next journey across Nepal starts here</h1>
                    <p className="mt-4 max-w-xl text-lg text-slate-200">Book buses, flights, cable cars, adventure activities and travel packages in one place.</p>
                </div>
            </section>
            <div className="relative mx-auto -mt-16 max-w-6xl px-4 sm:px-6"><div className="rounded-xl border border-line bg-white p-4 shadow-[0_24px_50px_-30px_rgb(20_35_61/0.5)] sm:p-6"><SearchTabs /></div></div>

            <Section title="What would you like to book?">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {CATEGORIES.map(([to, name, text, Icon]) => (
                        <Link key={name} to={to} className="card card-link p-4">
                            <Icon className="h-6 w-6 text-brand-dark" aria-hidden="true" />
                            <p className="mt-3 font-extrabold">{name}</p><p className="text-xs text-slate-500">{text}</p>
                        </Link>))}
                </div>
            </Section>

            {(places.loading || places.error || places.data?.length > 0) && (
                <Section title="Popular destinations">
                    {places.loading ? <Loading className="h-56" /> : places.error ? <ErrorState message={places.error} onRetry={places.reload} /> : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {places.data.map((d) => (
                                <Link key={d.id} to={`/travel?destination=${d.slug}`} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-navy text-white">
                                    {d.cover && <img src={mediaUrl(d.cover)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                                    <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/90 to-transparent" />
                                    <div className="absolute inset-x-0 bottom-0 p-4"><p className="text-xl font-extrabold">{d.name}</p><p className="line-clamp-2 text-sm text-slate-200">{d.short_description}</p></div>
                                </Link>))}
                        </div>)}
                </Section>)}

            {(featured.loading || featured.error || featured.data?.length > 0) && (
                <Section title="Trips and experiences" link={["/travel", "See all packages"]}>
                    {featured.loading ? <Loading /> : featured.error ? <ErrorState message={featured.error} onRetry={featured.reload} /> : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {featured.data.map((x) => <ServiceCard key={x.key} to={x.to} image={x.item.cover} title={x.title} subtitle={x.item.operator} price={x.item.price} meta={x.meta} rating={x.item.rating_avg} ratingCount={x.item.rating_count} />)}
                        </div>)}
                </Section>)}

            {operators.data?.length > 0 && (
                <Section title="Operators on TicketGhar">
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {operators.data.map((o) => (
                            <li key={o.id} className="card flex items-center gap-3 p-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 font-extrabold">{o.logo ? <img src={mediaUrl(o.logo)} alt="" className="h-full w-full object-contain" /> : o.name[0]}</span>
                                <div className="min-w-0"><p className="truncate font-bold">{o.name}</p><p className="text-xs capitalize text-slate-500">{o.provider_type?.replaceAll("_", " ").toLowerCase()}</p></div>
                            </li>))}
                    </ul>
                </Section>)}

            <Section title="Why book with TicketGhar">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {WHY.map(([Icon, title, text]) => <div key={title} className="border-t-2 border-navy pt-4"><Icon className="h-6 w-6 text-brand-dark" aria-hidden="true" /><p className="mt-2 font-extrabold">{title}</p><p className="text-sm text-slate-600">{text}</p></div>)}
                </div>
            </Section>

            {reviews.data?.length > 0 && (
                <Section title="From travellers">
                    <div className="grid gap-4 md:grid-cols-3">
                        {reviews.data.map((r, i) => <figure key={i} className="card"><p className="flex text-brand" role="img" aria-label={`${r.rating} out of 5 stars`}>{Array.from({ length: r.rating }, (_, n) => <Star key={n} className="h-4 w-4 fill-current" />)}</p><blockquote className="mt-3 text-sm">{r.comment || r.title}</blockquote><figcaption className="mt-3 text-sm font-bold text-slate-500">{r.author}</figcaption></figure>)}
                    </div>
                </Section>)}

            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <div className="flex flex-col items-start justify-between gap-4 rounded-xl bg-navy p-8 text-white sm:flex-row sm:items-center">
                    <div><h2 className="section-title">Keep every ticket in one place</h2><p className="mt-1 text-slate-300">Create a free account to book and manage your trips.</p></div>
                    <div className="flex flex-wrap gap-3"><Link to="/register" className="btn">Create account</Link><Link to="/buses" className="btn-outline">Search buses</Link></div>
                </div>
            </section>
        </>
    );
}
