export default function SeatGrid({ seats, selected, onToggle }) {
    return (
        <div className="card w-fit max-w-full overflow-x-auto">
            <div className="mb-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1"><i className="h-4 w-4 rounded border bg-white" />Free</span>
                <span className="flex items-center gap-1"><i className="h-4 w-4 rounded bg-brand" />Yours</span>
                <span className="flex items-center gap-1"><i className="h-4 w-4 rounded bg-slate-300" />Taken</span>
            </div>
            <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(2, 3rem) 1.5rem repeat(2, 3rem)" }}>
                {seats.map((seat) => {
                    const picked = selected.includes(seat.id);
                    const taken = seat.status !== "AVAILABLE";
                    return (
                        <button key={seat.id} type="button" disabled={taken} aria-pressed={picked}
                            aria-label={`Seat ${seat.seat_number}${taken ? ", taken" : ""}`} onClick={() => onToggle(seat.id)}
                            style={{ gridRow: seat.row, gridColumn: seat.column > 2 ? seat.column + 1 : seat.column }}
                            className={`h-12 w-12 rounded-lg border text-sm font-bold transition ${taken ? "cursor-not-allowed border-slate-300 bg-slate-300 text-slate-500"
                                : picked ? "border-brand bg-brand text-white" : "bg-white hover:border-brand"}`}>
                            {seat.seat_number}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
