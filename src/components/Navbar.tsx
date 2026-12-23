import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { EVENT_INFO } from '@/src/data/eventContent';

interface NavbarProps {
  activeView: 'home' | 'portal';
  onNavigateHome: (hash?: string) => void;
  onNavigatePortal: () => void;
}

const HOME_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Pillars', href: '#pillars' },
  { label: 'Schedule', href: '#schedule' },
  { label: 'Gallery', href: '#gallery' },
] as const;

export function Navbar({ activeView, onNavigateHome, onNavigatePortal }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b bg-white/95 backdrop-blur-sm transition-colors duration-200 ${
        scrolled ? 'border-[#E2E8F2]' : 'border-[#E2E8F2]/70'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Mark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome('#top');
          }}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[#0A1448] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0052E5]"
          aria-label="HEARTCODE 2026 Home"
        >
          <img
            src={EVENT_INFO.emblemSrc}
            alt=""
            width={34}
            height={28}
            referrerPolicy="no-referrer"
            className="h-7 w-auto shrink-0 object-contain mix-blend-multiply"
          />
          <span className="font-display text-lg font-extrabold tracking-tight text-[#0A1448] whitespace-nowrap">
            HEARTCODE <span className="text-[#0052E5]">2026</span>
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {HOME_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome(link.href);
              }}
              className="shrink-0 whitespace-nowrap text-sm font-medium text-[#334166] underline-offset-8 transition-colors duration-150 hover:text-[#0052E5] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0052E5]"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onNavigatePortal}
            className={`shrink-0 whitespace-nowrap text-sm font-medium underline-offset-8 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0052E5] ${
              activeView === 'portal'
                ? 'text-[#0052E5] underline'
                : 'text-[#334166] hover:text-[#0052E5] hover:underline'
            }`}
          >
            Event Portal
          </button>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <a
            href="#register"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome('#register');
            }}
            className="hidden shrink-0 whitespace-nowrap bg-[#0052E5] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0040B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5] sm:inline-flex"
          >
            Register Now
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center border border-[#E2E8F2] text-[#0A1448] transition-colors hover:border-[#0052E5] hover:text-[#0052E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile"
          className="border-t border-[#E2E8F2] bg-white px-5 pb-6 pt-4 md:hidden"
        >
          <ul className="divide-y divide-[#E2E8F2]">
            {HOME_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigateHome(link.href);
                  }}
                  className="flex min-h-[48px] items-center text-base font-medium text-[#0A1448] transition-colors hover:text-[#0052E5]"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigatePortal();
                }}
                className="flex min-h-[48px] w-full items-center text-left text-base font-semibold text-[#0052E5]"
              >
                Event Access Portal
              </button>
            </li>
          </ul>
          <a
            href="#register"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onNavigateHome('#register');
            }}
            className="mt-5 flex min-h-[48px] w-full items-center justify-center bg-[#0052E5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0040B8]"
          >
            Register Now
          </a>
        </nav>
      )}
    </header>
  );
}
