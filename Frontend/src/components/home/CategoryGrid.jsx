import { Link } from "react-router-dom";
import { Bus, Plane, CableCar, Wind, Map } from "lucide-react";

const categories = [
    ["buses", "Buses", "Daily routes across Nepal", Bus], ["flights", "Flights", "Domestic flights", Plane],
    ["cable-car", "Cable car", "Hilltop temple rides", CableCar], ["paragliding", "Paragliding", "Fly over Pokhara", Wind],
    ["travel", "Travel packages", "Guided tours", Map],
];

export default function CategoryGrid() {
    return (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            {categories.map(([path, name, text, Icon]) => (
                <Link key={path} to={`/${path}`} className="card group transition hover:-translate-y-1 hover:shadow-md">
                    <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-brand transition group-hover:bg-brand group-hover:text-white"><Icon size={22} /></span>
                    <p className="font-bold">{name}</p>
                    <p className="mt-1 hidden text-sm text-slate-500 sm:block">{text}</p>
                </Link>
            ))}
        </div>
    );
}
