import { Check, Cross, contourTexture } from "./shared";

/* Quarry's waterfall diagram, composed the way Clay composes theirs:
   three saturated source columns on a textured sand panel, chunky cells,
   and a thin arrow drawn from each winning cell across to the result
   column, which sits on its own grey rail under a black logo tile.
   Sources are generic (Source 1 / 2 / 3) and rows are labelled samples. */

type Row = { name: string; win: 0 | 1 | 2; email: string };
const ROWS: Row[] = [
  { name: "Amelia Hart", win: 0, email: "amelia@northgate.co.uk" },
  { name: "Jonas Berg", win: 1, email: "j.berg@berglogistics.nl" },
  { name: "Priya Nair", win: 0, email: "priya@nairandco.co.uk" },
  { name: "Tom Ellery", win: 2, email: "tom@ellerybuilds.co.uk" },
  { name: "Sofia Lind", win: 2, email: "sofia@lindpartners.se" },
];

const COLS = [
  {
    label: "Source 1",
    rail: "bg-[#0a7040]",
    head: "bg-lime text-ink",
    hit: "bg-lime text-ink",
    miss: "bg-[#065231] text-lime/45",
    result: "bg-lime",
  },
  {
    label: "Source 2",
    rail: "bg-[#ddd9f8]",
    head: "bg-pop-purple text-white",
    hit: "bg-[#c4bcf3] text-ink",
    miss: "bg-[#efedfd] text-pop-purple/45 ring-1 ring-inset ring-[#b7abef]",
    result: "bg-[#c4bcf3]",
  },
  {
    label: "Source 3",
    rail: "bg-[#f8e7d3]",
    head: "bg-[#f5821f] text-white",
    hit: "bg-[#f9a03f] text-ink",
    miss: "bg-[#fdf3e7] text-[#e8913a]/70 ring-1 ring-inset ring-[#f0b27a]",
    result: "bg-[#f9a03f]",
  },
];

const HEAD_H = "h-[52px]";
const CELL_H = "min-h-[54px] md:min-h-[58px]";

function ArrowLine({ head = false }: { head?: boolean }) {
  /* One segment of the winner-to-result arrow: runs through the cell and
     bleeds a few px into the gaps so the segments read as one line. */
  return (
    <span className="pointer-events-none absolute left-[-5px] right-[-13px] top-1/2 z-0 h-[1.6px] -translate-y-1/2 bg-ink/60" aria-hidden>
      {head && (
        <span className="absolute right-0 top-1/2 h-[7px] w-[7px] -translate-y-1/2 rotate-45 border-r-[1.6px] border-t-[1.6px] border-ink/60" />
      )}
    </span>
  );
}

export default function WaterfallDiagram() {
  return (
    <div
      className="relative overflow-hidden rounded-[28px] bg-[#f3eee0] p-4 shadow-[inset_0_0_0_1px_rgba(22,21,15,0.06)] md:p-7"
      style={{ backgroundImage: contourTexture("rgba(22,21,15,0.055)"), backgroundSize: "560px 560px" }}
    >
      <div className="flex items-stretch gap-2 md:gap-2.5">
        {/* Names */}
        <div className="flex w-[74px] shrink-0 flex-col gap-2 py-1.5 md:w-[118px] md:py-2">
          <div className={HEAD_H} />
          {ROWS.map((r) => (
            <div key={r.name} className={`flex ${CELL_H} items-center justify-end pr-1 text-right text-[11.5px] font-medium text-ink md:text-[14.5px]`}>
              {r.name}
            </div>
          ))}
        </div>

        {/* Source rails */}
        {COLS.map((col, ci) => (
          <div key={col.label} className={`flex flex-1 flex-col gap-2 rounded-[14px] p-1.5 md:p-2 ${col.rail}`}>
            <div className={`flex ${HEAD_H} items-center justify-center rounded-[9px] px-2 text-center text-[12.5px] font-bold md:text-[15px] ${col.head}`}>
              {col.label}
            </div>
            {ROWS.map((r) => {
              const isWin = r.win === ci;
              const passed = ci > r.win;
              return (
                <div key={r.name} className={`relative flex ${CELL_H} items-center justify-center rounded-[9px] px-1.5 text-center ${isWin ? `${col.hit} text-[10.5px] font-bold md:text-[13px]` : `${col.miss} text-[10.5px] font-semibold`}`}>
                  {passed && <ArrowLine />}
                  {isWin && (
                    <span className="pointer-events-none absolute left-1/2 right-[-13px] top-1/2 z-0 h-[1.6px] -translate-y-1/2 bg-ink/60" aria-hidden />
                  )}
                  {isWin ? <span className="relative z-10 break-all leading-tight">{r.email}</span> : <Cross className="relative z-10 text-current" />}
                </div>
              );
            })}
          </div>
        ))}

        {/* Arrow gap */}
        <div className="flex w-[22px] shrink-0 flex-col gap-2 py-1.5 md:w-[30px] md:py-2">
          <div className={HEAD_H} />
          {ROWS.map((r) => (
            <div key={r.name} className={`relative flex ${CELL_H} items-center`}>
              <ArrowLine head />
            </div>
          ))}
        </div>

        {/* Result rail */}
        <div className="flex flex-[1.18] flex-col gap-2 rounded-[14px] bg-[#dcd8cc] p-1.5 md:p-2">
          <div className={`flex ${HEAD_H} items-center justify-center gap-2 rounded-[9px] bg-ink px-2 text-white`}>
            <span className="inline-block h-4 w-4 rounded-[4px] bg-[linear-gradient(180deg,#7a9a01_0_33%,#e8913a_33%_66%,#065231_66%)]" aria-hidden />
            <span className="text-[13px] font-extrabold tracking-tight md:text-[16px]">Quarry</span>
          </div>
          {ROWS.map((r) => (
            <div key={r.name} className={`flex ${CELL_H} items-center justify-center rounded-[9px] px-1.5 text-center text-[10.5px] font-bold text-ink md:text-[13px] ${COLS[r.win].result}`}>
              <span className="break-all leading-tight">{r.email}</span>
            </div>
          ))}
        </div>

        {/* Checks */}
        <div className="flex w-[22px] shrink-0 flex-col gap-2 py-1.5 md:w-[28px] md:py-2">
          <div className={HEAD_H} />
          {ROWS.map((r) => (
            <div key={r.name} className={`flex ${CELL_H} items-center justify-center`}>
              <Check className="text-ink" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 text-right text-[12px] italic text-ink-soft">Sample rows</div>
    </div>
  );
}
