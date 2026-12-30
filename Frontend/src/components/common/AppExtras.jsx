import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import useEffects from "./useEffects";
import { ArrowUp, Bus, Home, Plane, Ticket, UserRound } from "lucide-react";

const TABS = [["/", "Home", Home], ["/buses", "Buses", Bus], ["/flights", "Flights", Plane], ["/booking", "Bookings", Ticket], ["/profile", "Profile", UserRound]];

export default function AppExtras() {
    const { pathname } = useLocation();
    const [scrolled, setScrolled] = useState(false);
    useEffects();
    useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]);
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 600);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);
    return (
        <>
            {scrolled && <button type="button" className="to-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0 })}><ArrowUp className="h-5 w-5" /></button>}
            <nav className="tabbar" aria-label="Quick links">
                {TABS.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === "/"}><Icon className="h-5 w-5" aria-hidden="true" />{label}</NavLink>)}
            </nav>
        </>
    );
}

export function PageFade({ children }) {
    const { pathname } = useLocation();
    return <div key={pathname} className="page-enter">{children}</div>;
}
