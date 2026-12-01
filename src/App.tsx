import { AdminApp } from './admin/AdminApp';
import { FinalApproach } from './components/aviation/FinalApproach';
import { ProfileStory } from './components/aviation/ProfileStory';
import { FlightHero } from './components/flight/FlightHero';
import { BoardingPass } from './components/flight/BoardingPass';
import { FlightPlan } from './components/flight/FlightPlan';
import { GlobeNetwork } from './components/flight/GlobeNetwork';
import { Reading } from './components/flight/Reading';
import { ReelsCabin } from './components/flight/ReelsCabin';
import { ScheduleDock } from './components/flight/ScheduleDock';
import { Services } from './components/flight/Services';
import { SiteFooter } from './components/flight/SiteFooter';
import { SiteIntro } from './components/aviation/SiteIntro';
import { Header } from './components/Header';
import { CoachingPage } from './coaching/CoachingPage';
import { ChatWidget } from './contact/ChatWidget';
import { useHashView } from './hooks/useHashView';
import { PmpApp } from './pmp/PmpApp';
import { SupportPage } from './support/SupportPage';
import { useTheme } from './hooks/useTheme';

/*
 * Version B v2 (branch redesign/aviation-v2): runway takeoff → cabin window → sky → the midnight
 * airliner → boarding pass → about me → services (+ appointment) → flight plan → reels cabin →
 * reading → contact → the dotted Earth → footer.
 * The v1 chapters (CinematicHero, GlobeRoutes, ServicesBoard, WindowSeat, InflightReading) and the
 * old Footer are kept in components/ for reference.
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
          <BoardingPass />
          <ProfileStory withPass={false} />
          <Services />
          <FlightPlan />
          <ReelsCabin />
          <Reading />
          <FinalApproach />
          <GlobeNetwork />
        </main>
      )}

      <div className="av-inner-views">
        <PmpApp hidden={!onPmp} />
        <AdminApp hidden={view !== 'admin'} />
        <CoachingPage hidden={view !== 'coaching'} />
        <SupportPage hidden={view !== 'support'} />
      </div>

      {onHome && <ScheduleDock />}
      <SiteFooter />
      <ChatWidget context={view === 'admin' ? null : view === 'coaching' ? 'services' : view === 'pmp' ? 'course' : view === 'support' ? 'support' : 'home'} />
    </div>
  );
}
