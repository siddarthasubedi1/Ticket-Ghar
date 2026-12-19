import { ShieldCheck, Zap, Ticket } from "lucide-react";
import SearchForm from "../components/home/SearchForm";
import CategoryGrid from "../components/home/CategoryGrid";

const perks = [
    [Zap, "Quick booking", "Search, pick your seat and hold it in a minute."],
    [ShieldCheck, "Verified operators", "Only approved companies appear on Ticket Ghar."],
    [Ticket, "One place", "Buses, flights and activities with one account."],
];

export default function Home() {
    return (
        <>
            <section className="bg-gradient-to-br from-navy via-[#1d3358] to-[#7c2d12] px-4 pb-24 pt-14 text-white sm:pt-20">
                <div className="mx-auto max-w-5xl">
                    <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">Book your next trip across Nepal</h1>
                    <p className="mt-4 max-w-xl text-slate-200">Buses, flights, cable cars and paragliding, all in one place.</p>
                </div>
            </section>
            <div className="page -mt-14 space-y-12">
                <div className="card p-4 shadow-lg sm:p-6"><SearchForm /></div>
                <section><h2 className="mb-4 text-2xl font-extrabold">What are you looking for?</h2><CategoryGrid /></section>
                <section className="grid gap-4 md:grid-cols-3">
                    {perks.map(([Icon, title, text]) => (
                        <div key={title} className="flex gap-4">
                            <Icon className="mt-1 shrink-0 text-brand" />
                            <div><h3 className="font-bold">{title}</h3><p className="text-sm text-slate-600">{text}</p></div>
                        </div>
                    ))}
                </section>
            </div>
        </>
    );
}
