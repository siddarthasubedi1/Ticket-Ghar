import { Link } from "react-router-dom";
import { Mail, MapPin, ShieldCheck } from "lucide-react";

const col = "grid content-start gap-2 text-sm";
const Footer = () => (
    <footer className="mt-10 bg-navy-deep text-slate-300">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
            <div>
                <p className="flex items-center gap-2 text-xl font-extrabold text-white"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-navy">T</span>Ticket Ghar</p>
                <p className="mt-3 text-sm">Buses, flights, cable cars, paragliding and travel packages across Nepal, booked in one place.</p>
                <p className="mt-3 flex items-center gap-2 text-xs"><ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />Online payments verified with eSewa and Khalti</p>
            </div>
            <nav aria-label="Book" className={col}><p className="font-bold text-white">Book</p>
                <Link to="/buses" className="hover:text-white">Buses</Link><Link to="/flights" className="hover:text-white">Flights</Link>
                <Link to="/cable-car" className="hover:text-white">Cable car</Link><Link to="/paragliding" className="hover:text-white">Adventure</Link><Link to="/travel" className="hover:text-white">Travel packages</Link></nav>
            <nav aria-label="Company" className={col}><p className="font-bold text-white">TicketGhar</p>
                <Link to="/about" className="hover:text-white">About</Link><Link to="/contact" className="hover:text-white">Contact</Link>
                <Link to="/booking" className="hover:text-white">My bookings</Link><Link to="/login" className="hover:text-white">Operator login</Link></nav>
            <div className={col}><p className="font-bold text-white">Get in touch</p>
                <Link to="/contact" className="flex items-center gap-2 hover:text-white"><Mail className="h-4 w-4" aria-hidden="true" />Send us a message</Link>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4" aria-hidden="true" />Nepal</span></div>
        </div>
        <p className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} Ticket Ghar. All rights reserved.</p>
    </footer>
);

export default Footer;
