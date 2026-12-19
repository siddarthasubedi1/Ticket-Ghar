import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";

const links = [
    ["/", "Home"], ["/buses", "Buses"], ["/flights", "Flights"], ["/cable-car", "Cable car"],
    ["/paragliding", "Paragliding"], ["/travel", "Travel"], ["/about", "About"], ["/contact", "Contact"],
];

const Navbar = () => {
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    useLocation(); // re-render after login or logout
    const signedIn = !!sessionStorage.getItem("accessToken");

    const signOut = () => {
        sessionStorage.clear();
        setOpen(false);
        navigate("/");
    };
    const linkClass = ({ isActive }) =>
        `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? "bg-orange-50 text-brand" : "text-slate-700 hover:text-brand"}`;

    return (
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
            <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
                <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-lg font-extrabold text-white">T</span>
                    <span className="text-xl font-extrabold text-navy">Ticket Ghar</span>
                </Link>

                <div className="hidden items-center lg:flex">
                    {links.map(([to, name]) => <NavLink key={to} to={to} end={to === "/"} className={linkClass}>{name}</NavLink>)}
                </div>

                <div className="hidden items-center gap-2 lg:flex">
                    <Link to="/booking" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:border-navy">My bookings</Link>
                    {signedIn
                        ? <button onClick={signOut} className="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white">Sign out</button>
                        : <Link to="/login" className="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white">Sign in</Link>}
                </div>

                <button type="button" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"}
                    aria-expanded={open} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100 lg:hidden">
                    {open ? <X /> : <Menu />}
                </button>
            </nav>

            {open && (
                <div className="border-t border-slate-200 bg-white px-4 pb-4 lg:hidden">
                    <div className="flex flex-col py-2">
                        {[...links, ["/booking", "My bookings"]].map(([to, name]) => (
                            <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)} className={linkClass}>{name}</NavLink>
                        ))}
                    </div>
                    {signedIn
                        ? <button onClick={signOut} className="btn w-full bg-navy hover:bg-slate-800">Sign out</button>
                        : <Link to="/login" onClick={() => setOpen(false)} className="btn w-full">Sign in</Link>}
                </div>
            )}
        </header>
    );
};

export default Navbar;
