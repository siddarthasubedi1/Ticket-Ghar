import { useState } from "react";

const STYLES = {
    AVAILABLE: ["Available", "border-slate-400 bg-white hover:border-brand hover:bg-orange-50"],
    SELECTED: ["Selected", "border-brand bg-brand text-navy"],
    HELD: ["Held", "border-amber-400 bg-amber-100 text-amber-900"],
    BOOKED: ["Booked", "border-slate-300 bg-slate-300 text-slate-600"],
    BLOCKED: ["Not for sale", "border-dashed border-slate-400 bg-slate-100 text-slate-400"],
};

/** Seat map driven by the vehicle's layout. Statuses come from the server; held, booked and blocked look different. */
export default function SeatGrid({ seats, selected, onToggle, readOnly = false, renderTitle, isDisabled = (s) => s.status !== "AVAILABLE" }) {
    const [show, setShow] = useState("");
    if (!seats.length) return <p className="card text-sm text-slate-600">No seat map is available for this trip yet.</p>;
    const kind = (s) => (selected.includes(s.id) ? "SELECTED" : STYLES[s.status] ? s.status : "BOOKED");
    const cols = Math.max(1, ...seats.map((s) => s.column));
    const aisle = seats[0]?.aisle_after ?? 2;
    const hasAisle = aisle > 0 && aisle < cols;
    const template = hasAisle ? `repeat(${aisle}, 2.75rem) 1.25rem repeat(${cols - aisle}, 2.75rem)` : `repeat(${cols}, 2.75rem)`;
    return (
        <div className="card w-fit max-w-full">
            <div className="mb-4 flex max-w-md flex-wrap gap-2 text-xs font-semibold text-slate-700" role="group" aria-label="Seat colour key. Choose one to show only those seats.">
                {Object.entries(STYLES).map(([id, [name, style]]) => {
                    const count = seats.filter((s) => kind(s) === id).length;
                    if (!count && !["AVAILABLE", "SELECTED"].includes(id)) return null;
                    return (
                        <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(show === id ? "" : id)} className={`flex items-center gap-1.5 rounded-md px-2 py-1 ${show === id ? "bg-slate-100 ring-2 ring-navy" : ""}`}>
                            <i className={`h-4 w-4 rounded border ${style}`} />{name} ({count})
                        </button>);
                })}
            </div>
            <div className="overflow-x-auto pb-1">
                <div className="grid w-fit gap-2 rounded-t-[2rem] border border-line bg-soft p-4 pt-6" style={{ gridTemplateColumns: template }}>
                    {seats.map((seat) => {
                        const state = kind(seat);
                        const disabled = !readOnly && isDisabled(seat);
                        return (
                            <button key={seat.id} type="button" disabled={disabled} aria-pressed={state === "SELECTED"} title={renderTitle?.(seat) || STYLES[state][0]}
                                aria-label={`Seat ${seat.seat_number}, ${STYLES[state][0].toLowerCase()}`} onClick={() => !readOnly && onToggle?.(seat.id)}
                                style={{ gridRow: seat.row, gridColumn: hasAisle && seat.column > aisle ? seat.column + 1 : seat.column }}
                                className={`h-11 w-11 rounded-b-md rounded-t-xl border-2 text-xs font-bold disabled:cursor-not-allowed ${show && state !== show ? "invisible" : ""} ${STYLES[state][1]}`}>
                                {seat.seat_number}
                            </button>);
                    })}
                </div>
            </div>
        </div>
    );
}
