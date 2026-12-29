import type { AppRoute } from '../types';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#D8D1C6] bg-[#EBE6DF]/50 mt-20">
      <div className="max-w-[1200px] mx-auto px-6 py-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="max-w-md">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-serif text-lg font-bold text-[#1C1917] hover:text-[#8C2D19] transition-colors cursor-pointer"
          >
            Human Threshold
          </button>
          <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed">
            An independent, human-curated archive and public discussion forum examining artificial intelligence risks. We do not oppose useful tools; we oppose reckless acceleration without public consent or safety verification.
          </p>
        </div>

        <div className="flex flex-col md:items-end gap-4">
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#57534E]">
            <button
              type="button"
              onClick={() => onNavigate('archive')}
              className="hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
            >
              Archive
            </button>
            <button
              type="button"
              onClick={() => onNavigate('community')}
              className="hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
            >
              Community
            </button>
            <button
              type="button"
              onClick={() => onNavigate('timeline')}
              className="hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => onNavigate('charter')}
              className="hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
            >
              Charter
            </button>
          </div>
          <p className="text-xs text-[#6E675F] tabular-nums-mono">
            © 2026 Human Threshold Archive · Zero Algorithmic Feeds · Human-Curated
          </p>
        </div>
      </div>
    </footer>
  );
}
