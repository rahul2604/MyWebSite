import { AdminApp } from './admin/AdminApp';
import { CinematicHero } from './components/aviation/CinematicHero';
import { FinalApproach } from './components/aviation/FinalApproach';
import { GlobeRoutes } from './components/aviation/GlobeRoutes';
import { InflightReading } from './components/aviation/InflightReading';
import { ProfileStory } from './components/aviation/ProfileStory';
import { ServicesBoard } from './components/aviation/ServicesBoard';
import { SiteIntro } from './components/aviation/SiteIntro';
import { WindowSeat } from './components/aviation/WindowSeat';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { CoachingPage } from './coaching/CoachingPage';
import { ChatWidget } from './contact/ChatWidget';
import { useHashView } from './hooks/useHashView';
import { PmpApp } from './pmp/PmpApp';
import { SupportPage } from './support/SupportPage';
import { useTheme } from './hooks/useTheme';

/*
 * Version B — the cinematic aviation redesign. The home page is told as a flight in chapters:
 * runway takeoff (SiteIntro) → through the cabin window (CinematicHero) → profile → the 3D Earth →
 * the window seat gallery → services → inflight reading → final approach (contact).
 * The PMP, coaching, support and admin views are unchanged apart from the shared theme tokens.
 */
export default function App() {
  const { theme, toggleTheme } = useTheme();
  const view = useHashView();
  const onPmp = view === 'pmp';
  const onHome = view === 'home';

  return (
    <div id="top" className={onHome ? 'rm-root av-home' : 'rm-root av-inner'}>
      <SiteIntro />
      <Header onPmp={onPmp} onHome={onHome} onSupport={view === 'support'} theme={theme} onToggleTheme={toggleTheme} />

      {onHome && (
        <main id="main">
          <CinematicHero />
          <ProfileStory />
          <GlobeRoutes />
          <WindowSeat />
          <ServicesBoard />
          <InflightReading />
          <FinalApproach />
        </main>
      )}

      <div className="av-inner-views">
        <PmpApp hidden={!onPmp} />
        <AdminApp hidden={view !== 'admin'} />
        <CoachingPage hidden={view !== 'coaching'} />
        <SupportPage hidden={view !== 'support'} />
      </div>

      <Footer />
      <ChatWidget context={view === 'admin' ? null : view === 'coaching' ? 'services' : view === 'pmp' ? 'course' : view === 'support' ? 'support' : 'home'} />
    </div>
  );
}
