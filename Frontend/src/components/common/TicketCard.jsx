export default function TicketCard({ item, onSelect }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl bg-white shadow-md sm:flex-row">
      <div className="flex-1 p-5">
        <h3 className="text-lg font-bold">{item.from ? `${item.from} to ${item.to}` : item.to}</h3>
        <p className="text-sm text-slate-600">{item.operator}, {item.time}</p>
        <p className="mt-2 text-sm text-slate-500">{item.info}</p>
      </div>
      {/* tear-off stub */}
      <div className="relative flex items-center justify-between gap-4 border-t-2 border-dashed border-slate-300 p-5 sm:w-44 sm:flex-col sm:justify-center sm:border-l-2 sm:border-t-0">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#f9f6f1]" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#f9f6f1] sm:-bottom-3 sm:-left-3 sm:right-auto sm:top-auto" />
        <strong className="text-xl">Rs. {item.price.toLocaleString("en-IN")}</strong>
        <button onClick={onSelect} className="rounded-lg bg-orange-700 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-800">Select</button>
      </div>
    </article>
  );
}
