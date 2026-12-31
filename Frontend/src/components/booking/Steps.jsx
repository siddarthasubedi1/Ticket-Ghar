const STEPS = ["Seats and travellers", "Payment", "Ticket"];

export default function Steps({ current }) {
    return (
        <ol className="flex gap-2 text-sm font-semibold" aria-label="Booking progress">
            {STEPS.map((name, i) => (
                <li key={name} aria-current={i === current ? "step" : undefined} className={`flex-1 border-t-4 pt-2 ${i <= current ? "border-brand text-navy" : "border-line text-slate-400"}`}>{name}</li>
            ))}
        </ol>
    );
}
