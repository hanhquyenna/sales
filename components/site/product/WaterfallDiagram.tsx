import { Check, Cross } from "./shared";

/* Quarry's own waterfall diagram (flat vector, strata palette): saved
   results and three finder sources checked in order, resolving into one
   table column. Sample rows only - the panel is labelled as such. */

type Cell = { hit?: string };
const ROWS: Array<{ name: string; cells: [Cell, Cell, Cell]; result: string }> = [
  { name: "Amelia Hart", cells: [{ hit: "amelia@northgate.co.uk" }, {}, {}], result: "amelia@northgate.co.uk" },
  { name: "Jonas Berg", cells: [{}, { hit: "j.berg@berglogistics.nl" }, {}], result: "j.berg@berglogistics.nl" },
  { name: "Priya Nair", cells: [{ hit: "priya@nairandco.co.uk" }, {}, {}], result: "priya@nairandco.co.uk" },
  { name: "Tom Ellery", cells: [{}, {}, { hit: "tom@ellerybuilds.co.uk" }], result: "tom@ellerybuilds.co.uk" },
  { name: "Sofia Lind", cells: [{}, { hit: "sofia@lindpartners.se" }, {}], result: "sofia@lindpartners.se" },
];

const COLS = [
  { label: "Saved results", head: "bg-accent text-white", hit: "bg-[#d9efb9] text-ink ring-[#b7d977]", miss: "bg-[#eef3df] ring-line" },
  { label: "Source 1", head: "bg-pop-blue text-white", hit: "bg-[#cfe0fb] text-ink ring-[#9dbcf3]", miss: "bg-tint-blue ring-line" },
  { label: "Source 2", head: "bg-pop-purple text-white", hit: "bg-[#ddd2fc] text-ink ring-[#bda8f5]", miss: "bg-tint-purple ring-line" },
];

export default function WaterfallDiagram() {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[#f1ecdf] p-5 shadow-[inset_0_0_0_1px_rgba(22,21,15,0.05)] md:p-8" style={{ backgroundImage: "radial-gradient(rgba(22,21,15,0.055) 1px, transparent 1px)", backgroundSize: "22px 22px" }}>
      <div className="grid grid-cols-[86px_repeat(3,1fr)_18px_1.15fr_24px] items-stretch gap-2 md:grid-cols-[130px_repeat(3,1fr)_26px_1.2fr_30px] md:gap-2.5">
        {/* header row */}
        <div />
        {COLS.map((c) => (
          <div key={c.label} className={`flex items-center justify-center rounded-[10px] px-2 py-3 text-center text-[12px] font-bold md:text-sm ${c.head}`}>{c.label}</div>
        ))}
        <div />
        <div className="flex items-center justify-center gap-1.5 rounded-[10px] bg-ink px-2 py-3 text-center text-[12px] font-bold text-white md:text-sm">
          <span className="inline-block h-3.5 w-3.5 rounded-[4px] bg-[linear-gradient(180deg,#7a9a01_0_33%,#e8913a_33%_66%,#065231_66%)]" aria-hidden />
          Quarry table
        </div>
        <div />
        {/* data rows */}
        {ROWS.map((row) => (
          <Row key={row.name} row={row} />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-ink-soft">
        <span className="font-semibold text-ink">How to read it:</span>
        <span>Each row stops at the first source that has the email.</span>
        <span>Sources after a hit are never asked, and never charged.</span>
        <span className="ml-auto italic">Sample rows</span>
      </div>
    </div>
  );
}

function Row({ row }: { row: (typeof ROWS)[number] }) {
  const winIdx = row.cells.findIndex((c) => c.hit);
  return (
    <>
      <div className="flex items-center justify-end pr-1 text-right text-[12px] font-medium text-ink md:text-sm">{row.name}</div>
      {row.cells.map((cell, i) => (
        <div key={i} className={`flex min-h-[44px] items-center justify-center rounded-[10px] px-1.5 text-center ring-1 md:min-h-[52px] ${cell.hit ? `${COLS[i].hit} text-[10.5px] font-semibold md:text-[12.5px]` : `${COLS[i].miss} text-ink-soft/50`}`}>
          {cell.hit ? <span className="break-all leading-tight">{cell.hit}</span> : <Cross />}
        </div>
      ))}
      <div className="flex items-center justify-center text-ink" aria-hidden>
        <svg viewBox="0 0 24 10" className="h-2.5 w-5 md:w-6" fill="none"><path d="M1 5h20M17 1.5L21 5l-4 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <div className={`flex min-h-[44px] items-center justify-center rounded-[10px] px-1.5 text-center ring-1 md:min-h-[52px] ${winIdx === 0 ? "bg-[#e6f2c8]" : "bg-white"} text-[10.5px] font-semibold ring-line md:text-[12.5px]`}>
        <span className="break-all leading-tight">{row.result}</span>
      </div>
      <div className="flex items-center justify-center"><Check /></div>
    </>
  );
}
