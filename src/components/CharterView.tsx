import type { AppRoute } from '../types';

interface CharterViewProps {
  onNavigate: (route: AppRoute) => void;
}

const PRINCIPLES = [
  {
    index: '01',
    title: 'Reasoned Scrutiny Over Panic',
    body: 'We take existential risk, alignment failure, and social displacement seriously while rejecting unfounded conspiracies and personal attacks. Claims should point whenever possible to verifiable essays, papers, open letters, and public records.',
  },
  {
    index: '02',
    title: 'Human Agency Is Non-Negotiable',
    body: 'No matter how capable software becomes, decisions involving life and death, law, public discourse, education, and democratic governance must retain informed human consent and clear accountability.',
  },
  {
    index: '03',
    title: 'Zero Algorithmic Interference',
    body: 'This platform runs no recommendation algorithms, outrage feeds, or AI chatbots. Reading indexes are curated by humans and ordered chronologically, and forum prominence reflects real reader endorsements.',
  },
  {
    index: '04',
    title: 'Standards of Community Conduct',
    body: 'Vigorous disagreement over technical paths, risk probabilities, and policy pace is welcome. Harassment, hate speech, spam, and fabricated citations are not permitted and may be removed by moderators.',
  },
];

export function CharterView({ onNavigate }: CharterViewProps) {
  return (
    <div className="max-w-[920px] mx-auto px-6 py-12 lg:py-16">
      <header className="pb-10 border-b border-[#1C1917]">
        <p className="text-xs font-mono tracking-[0.14em] text-[#8C2D19] mb-2">
          Editorial Charter · Community Norms
        </p>
        <h1 className="font-serif text-3xl lg:text-4xl font-bold text-[#1C1917] leading-snug text-balance">
          Why an accelerating century needs a room for hesitation
        </h1>
        <p className="mt-5 text-base text-[#57534E] leading-[1.8]">
          When capital competition and geopolitical fear compress society’s window for reflection, questioning whether speed equals progress is too easily dismissed as nostalgia. Taking responsibility for civilization means asking hard questions before irreversible systems reach the public: Who verifies safety? Who carries the liability? And do ordinary people retain the right to refuse?
        </p>
      </header>

      <div className="divide-y divide-[#D8D1C6] my-8">
        {PRINCIPLES.map((item) => (
          <section
            key={item.index}
            className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
          >
            <div className="md:col-span-2 font-mono text-xs text-[#8C2D19] tabular-nums">
              {item.index}. Principle
            </div>
            <div className="md:col-span-10">
              <h2 className="font-serif text-xl font-bold text-[#1C1917] mb-2.5">{item.title}</h2>
              <p className="text-sm lg:text-[15px] text-[#57534E] leading-[1.8]">{item.body}</p>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-10 pt-8 border-t border-[#D8D1C6] flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#57534E]">
          Contribute recommended reading or join the conversation with fellow members.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('archive')}
            className="px-5 py-2.5 text-sm font-medium border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FBF9F5] transition-colors cursor-pointer"
          >
            Browse Archive
          </button>
          <button
            type="button"
            onClick={() => onNavigate('community')}
            className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors cursor-pointer"
          >
            Enter Forum
          </button>
        </div>
      </div>
    </div>
  );
}
