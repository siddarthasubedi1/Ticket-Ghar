import { Link, useParams } from "react-router-dom";
import { api, money } from "../services/api";
import useFetch from "../hooks/fetch";
import { ErrorState, PageLoader } from "../components/ui/kit";
import CapacityBooking from "../components/booking/CapacityBooking";

const List = ({ title, items }) => items?.length ? (
    <section><h2 className="mb-2 text-lg font-extrabold">{title}</h2><ul className="list-inside list-disc space-y-1 text-slate-700">{items.map((x) => <li key={x}>{x}</li>)}</ul></section>
) : null;

function Gallery({ images }) {
    if (!images?.length) return <div className="h-64 rounded-2xl bg-gradient-to-br from-navy to-slate-600" aria-hidden="true" />;
    return (
        <div className="grid gap-2 sm:grid-cols-3">
            {images.slice(0, 3).map((im, i) => (
                <div key={im.id} className={`group hover-zoom overflow-hidden rounded-2xl ${i === 0 ? "sm:col-span-2 sm:row-span-2" : ""}`}>
                    <img src={im.image} alt={im.alt_text || im.caption || ""} loading={i ? "lazy" : "eager"} className="h-full max-h-96 w-full object-cover" />
                </div>
            ))}
        </div>
    );
}

const Reviews = ({ reviews }) => reviews?.length ? (
    <section><h2 className="mb-2 text-lg font-extrabold">Traveller reviews</h2>
        <ul className="space-y-3">{reviews.map((r, i) => <li key={i} className="rounded-xl bg-white p-4 ring-1 ring-slate-200"><p className="font-bold">{"★".repeat(r.rating)} {r.title}</p><p className="text-sm text-slate-700">{r.comment}</p><p className="mt-1 text-xs text-slate-500">{r.author}</p></li>)}</ul></section>
) : null;

const Faqs = ({ faqs }) => faqs?.length ? (
    <section><h2 className="mb-2 text-lg font-extrabold">Questions</h2>
        {faqs.map((f) => <details key={f.question} className="border-b border-slate-200 py-2"><summary className="cursor-pointer font-semibold">{f.question}</summary><p className="mt-1 text-sm text-slate-700">{f.answer}</p></details>)}</section>
) : null;

export function ActivityDetail() {
    const { id } = useParams();
    const { data: a, loading, error, reload } = useFetch(() => api.get(`/activities/${id}/`), [id]);
    if (loading) return <PageLoader />;
    if (error) return <div className="page"><ErrorState message={error} onRetry={reload} /></div>;
    return (
        <div className="page">
            <Link to={a.activity_type === "CABLE_CAR" ? "/cable-car" : "/paragliding"} className="text-sm font-semibold underline">← All {a.activity_type === "CABLE_CAR" ? "cable cars" : "paragliding"}</Link>
            <Gallery images={a.images} />
            <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
                <div className="space-y-6">
                    <header><p className="text-sm font-bold text-brand-dark">{a.operator}</p><h1 className="text-3xl font-extrabold">{a.name}</h1>
                        <p className="text-slate-600">{a.location} · {a.duration_minutes} min · {a.difficulty} · {money(a.price)} per person</p></header>
                    <p className="whitespace-pre-line text-slate-700">{a.description}</p>
                    <List title="Highlights" items={a.highlights} /><List title="Included" items={a.included} /><List title="Not included" items={a.not_included} />
                    {a.meeting_point && <p><b>Meeting point:</b> {a.meeting_point}</p>}
                    {(a.min_age || a.max_weight_kg) && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{a.min_age && <>Minimum age {a.min_age}. </>}{a.max_weight_kg && <>Maximum weight {a.max_weight_kg} kg.</>} {a.safety_info}</p>}
                    <Faqs faqs={a.faqs} /><Reviews reviews={a.reviews} />
                </div>
                <aside className="lg:sticky lg:top-24 lg:self-start">
                    <CapacityBooking kind="slot" options={a.time_slots} unitPrice={Number(a.price)} needsWeight={!!a.max_weight_kg || a.activity_type === "PARAGLIDING"} />
                </aside>
            </div>
        </div>
    );
}

export function PackageDetail() {
    const { id } = useParams();
    const { data: p, loading, error, reload } = useFetch(() => api.get(`/packages/${id}/`), [id]);
    if (loading) return <PageLoader />;
    if (error) return <div className="page"><ErrorState message={error} onRetry={reload} /></div>;
    return (
        <div className="page">
            <Link to="/travel" className="text-sm font-semibold underline">← All packages</Link>
            <Gallery images={p.images} />
            <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
                <div className="space-y-6">
                    <header><p className="text-sm font-bold text-brand-dark">{p.operator}</p><h1 className="text-3xl font-extrabold">{p.title}</h1>
                        <p className="text-slate-600">{p.days} days · {p.difficulty}{p.max_group_size ? ` · groups up to ${p.max_group_size}` : ""} · {money(p.price)} per person</p></header>
                    <p className="whitespace-pre-line text-slate-700">{p.description || p.summary}</p>
                    <List title="Highlights" items={p.highlights} /><List title="Inclusions" items={p.inclusions} /><List title="Exclusions" items={p.exclusions} />
                    {p.itinerary?.length > 0 && <section><h2 className="mb-2 text-lg font-extrabold">Itinerary</h2>
                        <ol className="space-y-3">{p.itinerary.map((d) => <li key={d.day_number} className="rounded-xl bg-white p-4 ring-1 ring-slate-200"><p className="font-bold">Day {d.day_number}: {d.title}</p><p className="text-sm text-slate-700">{d.description}</p>{(d.meals || d.accommodation) && <p className="mt-1 text-xs text-slate-500">{d.meals} {d.accommodation && `· Stay: ${d.accommodation}`}</p>}</li>)}</ol></section>}
                    <Faqs faqs={p.faqs} /><Reviews reviews={p.reviews} />
                </div>
                <aside className="lg:sticky lg:top-24 lg:self-start"><CapacityBooking kind="departure" options={p.departures} unitPrice={Number(p.price)} /></aside>
            </div>
        </div>
    );
}
