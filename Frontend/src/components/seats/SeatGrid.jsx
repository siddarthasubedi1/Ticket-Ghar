/** Seat map driven by the vehicle's layout: columns come from the data and the aisle from seat.aisle_after. */
export default function SeatGrid({ seats, selected, onToggle, readOnly = false, renderTitle, isDisabled = (s) => s.status !== "AVAILABLE" }) {
    const cols = Math.max(1, ...seats.map((s) => s.column));
    const aisle = seats[0]?.aisle_after ?? 2;
    const hasAisle = aisle > 0 && aisle < cols;
    const template = hasAisle ? `repeat(${aisle}, 3rem) 1.5rem repeat(${cols - aisle}, 3rem)` : `repeat(${cols}, 3rem)`;
    return (
        <div className="card w-fit max-w-full overflow-x-auto">
            <div className="mb-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1"><i className="h-4 w-4 rounded border bg-white" />Free</span>
                <span className="flex items-center gap-1"><i className="h-4 w-4 rounded bg-brand" />Selected</span>
                <span className="flex items-center gap-1"><i className="h-4 w-4 rounded bg-slate-300" />Taken</span>
            </div>
            <div className="grid gap-2" style={{ gridTemplateColumns: template }}>
                {seats.map((seat) => {
                    const picked = selected.includes(seat.id);
                    const taken = seat.status !== "AVAILABLE";
                    return (
                        <button key={seat.id} type="button" disabled={readOnly ? false : isDisabled(seat)} aria-pressed={picked}
                            title={renderTitle?.(seat)}
                            aria-label={`Seat ${seat.seat_number}${taken ? `, ${seat.status.toLowerCase()}` : ""}`}
                            onClick={() => !readOnly && onToggle?.(seat.id)}
                            style={{ gridRow: seat.row, gridColumn: hasAisle && seat.column > aisle ? seat.column + 1 : seat.column }}
                            className={`h-12 w-12 rounded-lg border text-sm font-bold transition ${taken ? "cursor-not-allowed border-slate-300 bg-slate-300 text-slate-500"
                                : picked ? "border-brand bg-brand text-navy" : "bg-white hover:border-brand"}`}>
                            {seat.seat_number}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
