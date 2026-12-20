import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Ticket, UserRound, X } from "lucide-react";
import { homeFor, useAuth } from "../../context/AuthContext";

const links = [["/", "Home"], ["/buses", "Buses"], ["/flights", "Flights"], ["/cable-car", "Cable car"], ["/paragliding", "Adventure"], ["/travel", "Packages"], ["/contact", "Contact"]];

function AccountMenu({ user, onSignOut }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
        const close = (e) => (!ref.current?.contains(e.target) || e.type === "keydown") && (e.type !== "keydown" || e.key === "Escape") && setOpen(false);
        document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
        return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
    }, []);
    const item = "flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold hover:bg-slate-50";
    return (
        <div ref={ref} className="relative">
            <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold hover:border-navy">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{user.first_name?.[0]?.toUpperCase() || "U"}</span>
                <span className="max-w-24 truncate">{user.first_name}</span><ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
            {open && (
                <div role="menu" className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl bg-white py-1 shadow-xl ring-1 ring-slate-200" onClick={() => setOpen(false)}>
                    <p className="truncate border-b border-slate-100 px-4 py-2 text-xs text-slate-500">{user.email}</p>
                    {user.role === "COMPANY" && <Link role="menuitem" to="/company" className={item}><LayoutDashboard className="h-4 w-4" />Company dashboard</Link>}
                    {(user.role === "ADMIN" || user.role === "AGENT") && <Link role="menuitem" to="/staff" className={item}><LayoutDashboard className="h-4 w-4" />Staff area</Link>}
                    <Link role="menuitem" to="/booking" className={item}><Ticket className="h-4 w-4" />My bookings</Link>
                    <Link role="menuitem" to="/profile" className={item}><UserRound className="h-4 w-4" />Profile</Link>
                    <button role="menuitem" type="button" onClick={onSignOut} className={`${item} text-red-700`}><LogOut className="h-4 w-4" />Sign out</button>
                </div>
            )}
        </div>
    );
}

export default function Navbar() {
    const [open, setOpen] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const signOut = async () => { setOpen(false); await logout(); navigate("/"); };
    const linkClass = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? "bg-orange-50 text-brand-dark" : "text-slate-700 hover:text-brand-dark"}`;

    return (
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
            <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
                <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-lg font-extrabold text-navy">T</span>
                    <span className="text-xl font-extrabold text-navy">Ticket Ghar</span>
                </Link>
                <div className="hidden items-center lg:flex">{links.map(([to, name]) => <NavLink key={to} to={to} end={to === "/"} className={linkClass}>{name}</NavLink>)}</div>
                <div className="hidden items-center gap-2 lg:flex">
                    {user ? <AccountMenu user={user} onSignOut={signOut} /> : <>
                        <Link to="/login" className="rounded-xl px-4 py-2 text-sm font-semibold hover:text-brand-dark">Sign in</Link>
                        <Link to="/register" className="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">Register</Link></>}
                </div>
                <button type="button" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100 lg:hidden">{open ? <X /> : <Menu />}</button>
            </nav>
            {open && (
                <div className="border-t border-slate-200 bg-white px-4 pb-4 lg:hidden">
                    <div className="flex flex-col py-2">
                        {[...links, ...(user ? [["/booking", "My bookings"], ...(user.role === "COMPANY" ? [["/company", "Company dashboard"]] : []), ...(user.role === "ADMIN" || user.role === "AGENT" ? [["/staff", "Staff area"]] : [])] : [])].map(([to, name]) => (
                            <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)} className={linkClass}>{name}</NavLink>))}
                    </div>
                    {user ? <button onClick={signOut} className="btn-navy w-full">Sign out</button>
                        : <div className="grid grid-cols-2 gap-2"><Link to="/login" onClick={() => setOpen(false)} className="btn-outline">Sign in</Link><Link to="/register" onClick={() => setOpen(false)} className="btn">Register</Link></div>}
                </div>
            )}
        </header>
    );
}
export { homeFor };
