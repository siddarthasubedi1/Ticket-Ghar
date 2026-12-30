import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, ChevronLeft, ChevronRight, Headset, ShieldCheck, Ticket, Bus, Plane, TramFront, Mountain, Map as MapIcon } from "lucide-react";
import SearchTabs from "../components/home/SearchTabs";
import ServiceCard from "../components/common/ServiceCard";
import { Skeleton } from "../components/ui/kit";
import useFetch from "../hooks/fetch";
import { api, mediaUrl, rows } from "../services/api";

const hero = { backgroundImage: "linear-gradient(rgba(20,35,61,.2), rgba(20,35,61,.75)), url('/images/hero.jpg'), url('/images/scene.svg'), linear-gradient(135deg,#14233d,#1f4b6e 60%,#f97316 140%)", backgroundSize: "cover", backgroundPosition: "center" };

const CATS = [["/buses", "Bus tickets", "Comfortable routes across Nepal", Bus], ["/flights", "Flights", "Domestic flights to the hills", Plane],
    ["/cable-car", "Cable cars", "Scenic rides to temples & peaks", TramFront], ["/paragliding", "Adventure", "Paragliding & more", Mountain], ["/travel", "Packages", "Guided multi-day trips", MapIcon]];

const WHY = [[ShieldCheck, "Verified payments", "Bookings confirm only after eSewa or Khalti verifies your payment."], [BadgeCheck, "Approved operators", "Every company is checked and approved by our team."],
    [Ticket, "Instant digital tickets", "QR tickets in your account the moment you pay."], [Headset, "Local support", "Real people to help with changes and refunds."]];

function Carousel({ items }) {
    const ref = useRef(null);
    const go = (dir) => ref.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
    return (
        <div className="relative">
            <div ref={ref} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:none]" tabIndex={0} aria-label="Popular destinations">
                {items.map((d) => (
                    <Link key={d.id} to={`/travel?destination=${d.slug}`} className="tile group relative h-80 w-72 shrink-0 snap-start overflow-hidden rounded-2xl bg-gradient-to-br from-navy to-slate-600">
                        {d.cover && <img src={mediaUrl(d.cover)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                        <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/10 to-transparent" />
                        <div className="absolute bottom-0 p-4 text-white"><p className="text-xs font-semibold uppercase tracking-wide text-orange-300">{d.region}</p><p className="text-xl font-extrabold">{d.name}</p><p className="line-clamp-2 text-sm text-slate-200">{d.short_description}</p></div>
                    </Link>
                ))}
            </div>
            <button type="button" aria-label="Previous destinations" onClick={() => go(-1)} className="absolute -left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg hover:bg-slate-50 md:flex"><ChevronLeft /></button>
            <button type="button" aria-label="Next destinations" onClick={() => go(1)} className="absolute -right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg hover:bg-slate-50 md:flex"><ChevronRight /></button>
        </div>
    );
}

function Hero({ places }) {
    const slides = places.filter((p) => p.cover).slice(0, 5);
    const [n, setN] = useState(0);
    useEffect(() => {
        if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
        const id = setInterval(() => setN((x) => x + 1), 5000);
        return () => clearInterval(id);
    }, [slides.length]);
    const active = slides.length ? n % slides.length : 0;
    return (
        <section style={hero} className="relative overflow-hidden text-white">
            {slides.map((p, i) => <img key={p.id} src={mediaUrl(p.cover)} alt="" className={`slide absolute inset-0 h-full w-full object-cover ${i === active ? "scale-110 opacity-100" : "scale-100 opacity-0"}`} />)}
            <div className="absolute inset-0 bg-gradient-to-b from-navy/40 to-navy/80" />
            <div className="relative mx-auto max-w-6xl px-4 pb-32 pt-20 text-center sm:pt-28">
                <p className="font-serif text-lg italic text-orange-300">Explore the beautiful places of Nepal</p>
                <h1 className="mt-2 font-serif text-4xl font-bold sm:text-6xl">{slides[active]?.name || "Book every journey in one ghar"}</h1>
                <p className="mx-auto mt-4 max-w-xl text-lg text-slate-200">{slides[active]?.short_description || "Buses, flights, cable cars, paragliding and travel packages."}</p>
                <div className="mt-6 flex justify-center gap-2">{slides.map((p, i) => <button key={p.id} type="button" aria-label={`Show ${p.name}`} onClick={() => setN(i)} className={`h-2 rounded-full transition-all ${i === active ? "w-8 bg-brand" : "w-2 bg-white/60"}`} />)}</div>
            </div>
        </section>
    );
}

const Section = ({ title, link, children }) => (
    <section className="rise mx-auto max-w-6xl px-4 py-12">
        <div className="mb-5 flex items-end justify-between gap-3"><h2 className="border-b-4 border-brand pb-1 font-serif text-2xl font-bold sm:text-3xl">{title}</h2>{link && <Link to={link[0]} className="text-sm font-bold text-brand-dark underline">{link[1]}</Link>}</div>{children}
    </section>
);

export default function Home() {
    const dest = useFetch(async () => rows(await api.get("/catalog/destinations/?featured=true")), []);
    const featured = useFetch(async () => {
        const [a, p] = await Promise.all([api.get("/activities/?page_size=3"), api.get("/packages/?page_size=3")]);
        return { activities: rows(a).slice(0, 3), packages: rows(p).slice(0, 3) };
    }, []);
    const ops = useFetch(async () => rows(await api.get("/providers/public/")).slice(0, 8), []);
    const reviews = useFetch(async () => {
        const f = featured.data; if (!f) return [];
        const details = await Promise.all([...f.activities.slice(0, 2).map((a) => api.get(`/activities/${a.id}/`)), ...f.packages.slice(0, 2).map((p) => api.get(`/packages/${p.id}/`))]);
        return details.flatMap((d) => d.reviews || []).slice(0, 3);
    }, [featured.data]);

    return (
        <>
            <Hero places={dest.data || []} />
            <div className="relative z-10 mx-auto -mt-16 max-w-5xl px-4"><div className="rounded-2xl bg-white p-5 text-navy shadow-xl ring-1 ring-slate-200"><SearchTabs /></div></div>

            <Section title="Everything for your trip">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {CATS.map(([to, name, text, Icon]) => (
                        <Link key={to} to={to} className="group rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-brand-dark transition group-hover:bg-brand group-hover:text-navy"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                            <p className="mt-3 font-extrabold">{name}</p><p className="text-sm text-slate-600">{text}</p>
                        </Link>))}
                </div>
            </Section>

            {(dest.loading || dest.data?.length > 0) && (
                <Section title="Popular destinations">
                    {dest.loading ? <div className="flex gap-4"><Skeleton className="h-64 w-72" /><Skeleton className="h-64 w-72" /><Skeleton className="hidden h-64 w-72 sm:block" /></div> : <Carousel items={dest.data} />}
                </Section>)}

            {(featured.loading || featured.data?.activities.length + featured.data?.packages.length > 0) && (
                <Section title="Featured trips & experiences" link={["/travel", "View all packages"]}>
                    {featured.loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div> : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {featured.data.packages.map((p) => <ServiceCard key={`p${p.id}`} to={`/travel/${p.id}`} image={p.cover} title={p.title} subtitle={p.operator} price={p.price} meta={[`${p.days} days`, p.difficulty]} rating={p.rating_avg} ratingCount={p.rating_count} />)}
                            {featured.data.activities.map((a) => <ServiceCard key={`a${a.id}`} to={`${a.activity_type === "CABLE_CAR" ? "/cable-car" : "/paragliding"}/${a.id}`} image={a.cover} title={a.name} subtitle={a.operator} price={a.price} meta={[a.location, `${a.duration_minutes} min`]} rating={a.rating_avg} ratingCount={a.rating_count} />)}
                        </div>)}
                </Section>)}

            {ops.data?.length > 0 && (
                <Section title="Popular operators">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {ops.data.map((o) => (
                            <div key={o.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 font-extrabold text-navy">{o.logo ? <img src={mediaUrl(o.logo)} alt="" className="h-full w-full object-cover" /> : o.name[0]}</span>
                                <div className="min-w-0"><p className="truncate font-bold">{o.name}</p><p className="text-xs text-slate-500">{o.provider_type?.replaceAll("_", " ")}</p></div>
                            </div>))}
                    </div>
                </Section>)}

            <Section title="Why choose TicketGhar">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {WHY.map(([Icon, t, d]) => <div key={t} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200"><Icon className="h-7 w-7 text-brand-dark" aria-hidden="true" /><p className="mt-3 font-extrabold">{t}</p><p className="text-sm text-slate-600">{d}</p></div>)}
                </div>
            </Section>

            {reviews.data?.length > 0 && (
                <Section title="What travellers say">
                    <div className="grid gap-4 md:grid-cols-3">
                        {reviews.data.map((r, i) => <figure key={i} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200"><p aria-label={`${r.rating} out of 5 stars`} className="text-brand">{"★".repeat(r.rating)}</p><blockquote className="mt-2 text-sm text-slate-700">{r.comment || r.title}</blockquote><figcaption className="mt-3 text-xs font-bold text-slate-500">{r.author}</figcaption></figure>)}
                    </div>
                </Section>)}

            <section className="mx-auto my-10 max-w-6xl px-4">
                <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-navy p-8 text-white sm:flex-row sm:items-center sm:p-12">
                    <div><h2 className="text-2xl font-extrabold sm:text-3xl">Ready for your next trip?</h2><p className="mt-1 text-slate-300">Create a free account to book faster and keep every ticket in one place.</p></div>
                    <div className="flex gap-3"><Link to="/register" className="btn">Create account</Link><Link to="/buses" className="inline-flex h-12 items-center rounded-xl border border-white/40 px-6 font-semibold hover:bg-white/10">Search buses</Link></div>
                </div>
            </section>
        </>
    );
}
