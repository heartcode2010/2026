import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { Navbar } from '@/src/components/Navbar';
import { HeroSection } from '@/src/components/HeroSection';
import { AboutSection } from '@/src/components/AboutSection';
import { PillarsSection } from '@/src/components/PillarsSection';
import { ExpectSection } from '@/src/components/ExpectSection';
import { ScheduleSection } from '@/src/components/ScheduleSection';
import { HostSection } from '@/src/components/HostSection';
import { GallerySection } from '@/src/components/GallerySection';
import { ContributorSection } from '@/src/components/ContributorSection';
import { RegistrationSection } from '@/src/components/RegistrationSection';
import { EventPortalPage } from '@/src/components/EventPortalPage';
import { Footer } from '@/src/components/Footer';
import { OrganizerModal } from '@/src/components/OrganizerModal';

function getInitialRoute(): { view: 'home' | 'portal'; token: string } {
  const params = new URLSearchParams(window.location.search);
  const queryToken = (params.get('token') ?? '').trim().toLowerCase();
  const isPortal =
    window.location.hash === '#portal' ||
    window.location.pathname === '/portal' ||
    params.get('portal') === '1' ||
    Boolean(queryToken);
  return {
    view: isPortal ? 'portal' : 'home',
    token: queryToken,
  };
}

export default function App() {
  const initial = getInitialRoute();
  const [view, setView] = useState<'home' | 'portal'>(initial.view);
  const [portalToken, setPortalToken] = useState<string>(initial.token);
  const [organizerOpen, setOrganizerOpen] = useState(false);

  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === '#portal' || window.location.pathname === '/portal') {
        setView('portal');
      }
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const handleNavigateHome = useCallback((hash: string = '#top') => {
    setView('home');
    if (window.location.pathname === '/portal' || window.location.search.includes('token=')) {
      window.history.replaceState(null, '', '/' + hash);
    } else {
      window.history.replaceState(null, '', hash);
    }
    window.requestAnimationFrame(() => {
      const id = hash.replace(/^#/, '');
      const el = id ? document.getElementById(id) : null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }, []);

  const handleOpenPortal = useCallback((tokenOverride?: string) => {
    if (tokenOverride) {
      setPortalToken(tokenOverride);
    }
    setView('portal');
    window.history.replaceState(null, '', '/#portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-white text-[#0A1448]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#0A1448] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <Navbar
          activeView={view}
          onNavigateHome={handleNavigateHome}
          onNavigatePortal={() => handleOpenPortal()}
        />

        <main id="main-content">
          {view === 'portal' ? (
            <EventPortalPage
              initialToken={portalToken}
              onTokenChange={setPortalToken}
              onBackHome={handleNavigateHome}
            />
          ) : (
            <>
              <HeroSection />
              <AboutSection />
              <PillarsSection />
              <ExpectSection />
              <ScheduleSection />
              <HostSection />
              <GallerySection />
              <ContributorSection />
              <RegistrationSection
                onRegistrationAuthorized={setPortalToken}
                onOpenPortal={(token) => handleOpenPortal(token)}
              />
            </>
          )}
        </main>

        <Footer
          onOpenOrganizer={() => setOrganizerOpen(true)}
          onOpenPortal={() => handleOpenPortal()}
        />

        <OrganizerModal open={organizerOpen} onClose={() => setOrganizerOpen(false)} />
      </div>
    </ErrorBoundary>
  );
}
