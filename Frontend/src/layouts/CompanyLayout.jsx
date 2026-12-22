import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { BarChart3, Bus, CalendarClock, ChevronRight, Grid3x3, Home, LayoutDashboard, LogOut, Menu, Settings, Star, Ticket, Users, X, Package } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/fetch";
import { api, mediaUrl } from "../services/api";
import { ErrorState, PageLoader } from "../components/ui/kit";

const NAV = [
    ["/company", "Overview", LayoutDashboard, true], ["/company/vehicles", "Vehicles", Bus], ["/company/trips", "Trips & schedules", CalendarClock],
    ["/company/capacity", "Capacity", Grid3x3], ["/company/requests", "Requests", Ticket], ["/company/bookings", "Bookings", Ticket], ["/company/customers", "Customers", Users],
    ["/company/revenue", "Revenue", BarChart3], ["/company/reviews", "Reviews", Star], ["/company/profile", "Company profile", Settings],
];
const LABELS = Object.fromEntries(NAV.map(([to, n]) => [to.split("/")[2] || "", n]));

/** Private company area: a separate layout and navigation from the public site. The API enforces access per request. */
export default function CompanyLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);
    const { data: company, loading, error, reload } = useFetch(() => api.get("/company/me/", { auth: true }), []);

    if (loading) return <PageLoader />;
    if (error) return (
        <div className="page max-w-xl"><ErrorState message={error.includes("approved company") || error.includes("membership") ? "Your company account isn’t active yet. It may still be awaiting approval, or it has been suspended. Contact TicketGhar support." : error} onRetry={reload} />
            <div className="text-center"><button className="btn-outline" onClick={async () => { await logout(); navigate("/login"); }}>Sign out</button></div></div>
    );
    sessionStorage.setItem("companyId", company.id);

    const parts = pathname.split("/").filter(Boolean).slice(1);
    const nav = (
        <nav aria-label="Company" className="flex flex-col gap-1">
            {NAV.map(([to, name, Icon, end]) => (
                <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
                    className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? "bg-brand text-navy" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />{name}</NavLink>))}
        </nav>
    );
    const side = (
        <div className="flex h-full flex-col gap-6 bg-navy p-4 text-white">
            <div className="flex items-center gap-3 px-1 pt-1">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white font-extrabold text-navy">{company.logo ? <img src={mediaUrl(company.logo)} alt="" className="h-full w-full object-cover" /> : company.name[0]}</span>
                <div className="min-w-0"><p className="truncate font-extrabold">{company.name}</p><p className="text-xs text-slate-400">{company.role.toLowerCase()} · {company.provider_type.replaceAll("_", " ").toLowerCase()}</p></div>
            </div>
            {nav}
            <div className="mt-auto space-y-1 border-t border-white/10 pt-4 text-sm">
                <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-slate-300 hover:bg-white/10"><Home className="h-5 w-5" aria-hidden="true" />Public site</Link>
                <button type="button" onClick={async () => { await logout(); navigate("/login"); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-slate-300 hover:bg-white/10"><LogOut className="h-5 w-5" aria-hidden="true" />Sign out</button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-soft lg:grid lg:grid-cols-[16rem_1fr]">
            <aside className="sticky top-0 hidden h-screen lg:block">{side}</aside>
            {open && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} /><div className="absolute inset-y-0 left-0 w-64">{side}</div></div>}
            <div className="min-w-0">
                <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur">
                    <button type="button" className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
                    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm text-slate-600">
                        <Link to="/company" className="font-semibold hover:underline">Dashboard</Link>
                        {parts.map((p, i) => <span key={i} className="flex items-center gap-1"><ChevronRight className="h-4 w-4" aria-hidden="true" /><span className={i === parts.length - 1 ? "font-bold text-navy" : ""}>{i === 0 ? LABELS[p] || p : p}</span></span>)}
                    </nav>
                    <span className="ml-auto hidden text-sm text-slate-600 sm:block">{user.first_name}</span>
                </header>
                <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6"><Outlet context={company} /></main>
            </div>
        </div>
    );
}
