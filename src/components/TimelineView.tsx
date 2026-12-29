import { RISK_TIMELINE } from '../data/timelineData';

export function TimelineView() {
  return (
    <div className="max-w-[1000px] mx-auto px-6 py-12 lg:py-14">
      <header className="pb-10 border-b border-[#1C1917] max-w-2xl">
        <p className="text-xs font-mono tracking-[0.14em] text-[#8C2D19] mb-2">
          Chronology · 1951—2026
        </p>
        <h1 className="font-serif text-3xl lg:text-4xl font-bold text-[#1C1917] text-balance">
          AI Risk & Governance Timeline
        </h1>
        <p className="mt-3 text-sm lg:text-base text-[#57534E] leading-relaxed">
          Concerns over loss of control are not a recent panic. From early computing pioneers to modern international assessments, this record traces over seven decades of warnings.
        </p>
      </header>

      <div className="divide-y divide-[#D8D1C6]">
        {RISK_TIMELINE.map((entry) => (
          <section
            key={entry.index}
            className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-baseline"
          >
            <div className="md:col-span-3 flex items-baseline gap-4">
              <span className="font-mono text-xs text-[#6E675F] tabular-nums">{entry.index}.</span>
              <span className="font-mono text-lg font-medium text-[#8C2D19] tabular-nums">
                {entry.month ? `${entry.year}.${entry.month}` : entry.year}
              </span>
            </div>

            <div className="md:col-span-9">
              <p className="text-xs text-[#6E675F] mb-1.5">{entry.category}</p>
              <h2 className="font-serif text-xl font-bold text-[#1C1917] leading-snug">
                {entry.title}
              </h2>
              <p className="mt-3 text-sm lg:text-[15px] text-[#57534E] leading-[1.75]">
                {entry.summary}
              </p>
              <p className="mt-3 text-xs text-[#1C1917]/80">
                <span className="font-medium text-[#1C1917]">Significance: </span>
                {entry.significance}
              </p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
