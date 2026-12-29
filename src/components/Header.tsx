import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onRequestLogin: () => void;
}

const NAV_ITEMS: { route: AppRoute; label: string }[] = [
  { route: 'archive', label: 'Archive' },
  { route: 'community', label: 'Community' },
  { route: 'timeline', label: 'Timeline' },
  { route: 'charter', label: 'Charter' },
];

export function Header({ route, onNavigate, onRequestLogin }: HeaderProps) {
  const { user, authBusy } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (next: AppRoute) => {
    onNavigate(next);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F4EE]/95 backdrop-blur-sm border-b border-[#D8D1C6]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-serif text-xl font-bold tracking-tight text-[#1C1917] hover:text-[#8C2D19] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8C2D19]"
        >
          Human Threshold
        </button>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8C2D19] ${
                  active
                    ? 'text-[#1C1917] after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[1.5px] after:bg-[#8C2D19]'
                    : 'hover:text-[#1C1917] hover:underline hover:underline-offset-8 hover:decoration-[#D8D1C6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleNav('profile')}
              className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C2D19] ${
                route === 'profile'
                  ? 'bg-[#8C2D19] text-[#FBF9F5]'
                  : 'bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19]'
              }`}
            >
              Profile
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onRequestLogin}
              className="px-4 py-2 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C2D19]"
            >
              {authBusy ? 'Signing In' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 -mr-2 text-[#1C1917] hover:text-[#8C2D19] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#D8D1C6] bg-[#FBF9F5] px-6 py-4 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`text-left py-3 text-base border-b border-[#EBE6DF] last:border-b-0 cursor-pointer ${
                  active ? 'font-semibold text-[#8C2D19]' : 'text-[#1C1917]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
