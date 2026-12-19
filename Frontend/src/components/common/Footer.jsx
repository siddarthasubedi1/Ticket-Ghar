import { Link } from "react-router-dom";

const Footer = () => (
    <footer className="mt-12 bg-navy text-slate-300">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
            <div>
                <p className="text-xl font-extrabold text-white">Ticket Ghar</p>
                <p className="mt-2 text-sm">Buses, flights and adventures across Nepal, booked in one place.</p>
            </div>
            <nav className="grid content-start gap-2 text-sm">
                <Link to="/buses" className="hover:text-white">Buses</Link>
                <Link to="/flights" className="hover:text-white">Flights</Link>
                <Link to="/travel" className="hover:text-white">Travel packages</Link>
            </nav>
            <nav className="grid content-start gap-2 text-sm">
                <Link to="/about" className="hover:text-white">About</Link>
                <Link to="/contact" className="hover:text-white">Contact</Link>
                <Link to="/booking" className="hover:text-white">My bookings</Link>
            </nav>
        </div>
        <p className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} Ticket Ghar</p>
    </footer>
);

export default Footer;
