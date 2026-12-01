import { AdminApp } from './admin/AdminApp';
import { FinalApproach } from './components/aviation/FinalApproach';
import { InflightReading } from './components/aviation/InflightReading';
import { ProfileStory } from './components/aviation/ProfileStory';
import { FlightHero } from './components/flight/FlightHero';
import { GlobeNetwork } from './components/flight/GlobeNetwork';
import { Offerings } from './components/flight/Offerings';
import { LocalClock, ScheduleDock } from './components/flight/ScheduleDock';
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
 * Version B v2 (branch redesign/aviation-v2): runway takeoff → cabin window → sky → the midnight
 * airliner → two offerings → the dotted Earth → profile → window seat → reading → contact.
 * The v1 chapters (CinematicHero, GlobeRoutes, ServicesBoard) are kept in components/aviation.
 *
 * Earlier Version B notes: the cinematic aviation redesign. The home page is told as a flight in chapters:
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
    <div id="top" className={onHome ? 'rm-root av-home v2-home' : 'rm-root av-inner'}>
      <SiteIntro />
      <Header onPmp={onPmp} onHome={onHome} onSupport={view === 'support'} theme={theme} onToggleTheme={toggleTheme} />

      {onHome && (
        <main id="main">
          <FlightHero />
          <Offerings />
          <GlobeNetwork />
          <ProfileStory />
          <WindowSeat />
          <InflightReading />
          <FinalApproach />
          <LocalClock />
        </main>
      )}

      <div className="av-inner-views">
        <PmpApp hidden={!onPmp} />
        <AdminApp hidden={view !== 'admin'} />
        <CoachingPage hidden={view !== 'coaching'} />
        <SupportPage hidden={view !== 'support'} />
      </div>

      {onHome && <ScheduleDock />}
      <Footer />
      <ChatWidget context={view === 'admin' ? null : view === 'coaching' ? 'services' : view === 'pmp' ? 'course' : view === 'support' ? 'support' : 'home'} />
    </div>
  );
}
