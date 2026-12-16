
import { Link } from "react-router-dom";
import { useState } from "react";
import { Menu } from "lucide-react";

const Navbar = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const closeMenu = () => setIsMenuOpen(false);

    return (
        <nav className="relative mx-auto flex h-14 w-full items-center justify-between px-4 shadow-sm">
            {/* Logo */}
            <Link
                to="/"
                onClick={closeMenu}
                className="group flex shrink-0 items-center gap-1.5"
            >
                <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-orange-700 text-xl font-bold text-white shadow-sm transition duration-200 group-hover:bg-orange-800 group-hover:shadow-md">
                    T
                </span>

                <span className="text-lg font-semibold text-slate-900 transition-colors duration-200 group-hover:text-orange-700 sm:text-xl md:text-2xl lg:text-3xl">
                    Ticket Ghar
                </span>
            </Link>

            {/* Desktop navigation */}
            <div className="hidden items-center gap-2 whitespace-nowrap text-base font-medium text-slate-700 shadow-amber-500 md:flex md:gap-4 md:font-semibold lg:gap-10 lg:font-bold">
                <Link to="/" className="transition-colors duration-200 hover:text-orange-700">Home</Link>
                <Link to="/buses" className="transition-colors duration-200 hover:text-orange-700">Buses</Link>
                <Link to="/flights" className="transition-colors duration-200 hover:text-orange-700">Flights</Link>
                <Link to="/cable-car" className="transition-colors duration-200 hover:text-orange-700">Cable Car</Link>
                <Link to="/paragliding" className="transition-colors duration-200 hover:text-orange-700">Paragliding</Link>
                <Link to="/travel" className="transition-colors duration-200 hover:text-orange-700">Travel</Link>
                <Link to="/about" className="transition-colors duration-200 hover:text-orange-700">About</Link>
                <Link to="/contact" className="transition-colors duration-200 hover:text-orange-700">Contact</Link>
            </div>

            {/* Desktop buttons */}
            <div className="hidden shrink-0 items-center gap-2 md:flex">
                <Link
                    to="/booking"
                    className="whitespace-nowrap rounded-md border border-slate-500 px-3 py-1.5 text-sm font-medium text-slate-800 transition duration-200 hover:border-slate-900 hover:bg-white hover:shadow-md"
                >
                    My Bookings
                </Link>
                <Link
                    to="/register"
                    className="whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition duration-200 hover:bg-slate-700 hover:shadow-lg"
                >
                    Sign in
                </Link>
            </div>

            {/* Mobile menu button */}
            <button
                type="button"
                onClick={() => setIsMenuOpen((open) => !open)}
                aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-menu"
                className="flex h-10 w-10 items-center justify-center rounded-md text-slate-800 transition duration-200 hover:bg-slate-200 hover:shadow-sm md:hidden"
            >
                <Menu size={28} />
            </button>

            {/* Mobile dropdown menu */}
            <div
                id="mobile-menu"
                className={`${isMenuOpen ? "block" : "hidden"
                    } absolute left-0 right-0 top-full z-50 border-t border-slate-200 bg-[#f8f7f3] shadow-lg md:hidden`}
            >
                <div className="flex flex-col gap-4 px-4 py-4 text-base font-medium text-slate-700">
                    <Link to="/" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Home</Link>
                    <Link to="/buses" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Buses</Link>
                    <Link to="/flights" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Flights</Link>
                    <Link to="/cable-car" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Cable Car</Link>
                    <Link to="/paragliding" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Paragliding</Link>
                    <Link to="/travel" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Travel</Link>
                    <Link to="/about" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">About</Link>
                    <Link to="/contact" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Contact</Link>

                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4">
                        <Link to="/booking" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">My Bookings</Link>
                        <Link to="/register" onClick={closeMenu} className="transition-colors duration-200 hover:text-orange-700">Sign in</Link>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;