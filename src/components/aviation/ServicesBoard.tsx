import { ArrowRight, GraduationCap, MessagesSquare } from 'lucide-react';
import { BOOKING_URL } from '@/data';
import { useCourseLaunched } from '@/pmp/useCourseLaunched';

/**
 * Chapter 4 — Services, styled as a departures board. The card copy and the Coming Soon behaviour are
 * exactly those of the original homepage (components/Services.tsx on main): coaching announces itself
 * as coming soon, and the PMP card links to the course only once PMP_COURSE_LAUNCHED is on.
 */
export function ServicesBoard() {
  const launched = useCourseLaunched();
  return (
    <section id="services" className="av-section av-services" aria-labelledby="services-title">
      <div className="av-container">
        <div className="av-section-head">
          <p className="av-eyebrow">
            <span>04</span> Services
          </p>
          <h2 id="services-title" className="av-h2">
            How I can help
          </h2>
        </div>

        {/* A departures board echoing the two cards below (decorative; the cards carry the content). */}
        <div className="av-board" aria-hidden="true">
          <div className="av-board-row av-board-headrow">
            <span>Flight</span>
            <span>Service</span>
            <span>Status</span>
          </div>
          <div className="av-board-row">
            <span className="av-flap">RM 01</span>
            <span className="av-flap">1:1 COACHING</span>
            <span className="av-flap is-amber">LAUNCHING SOON</span>
          </div>
          <div className="av-board-row">
            <span className="av-flap">RM 02</span>
            <span className="av-flap">PMP® LEARNING PATH</span>
            <span className={launched ? 'av-flap is-green' : 'av-flap is-amber'}>{launched ? 'BOARDING' : 'LAUNCHING SOON'}</span>
          </div>
        </div>

        <div className="av-services-grid">
          <article className="av-ticket service-soon" aria-labelledby="coaching-soon-title">
            <div className="av-ticket-top">
              <span className="av-ticket-icon">
                <MessagesSquare size={22} aria-hidden="true" />
              </span>
              <span className="av-ticket-num">RM 01</span>
            </div>
            <p className="av-ticket-kicker">PERSONALISED 1:1 COACHING</p>
            <h3 id="coaching-soon-title">Coming Soon</h3>
            <p>
              One-to-one sessions tailored to your goals — from strategy and consulting case interviews, career guidance
              and mock interviews to learning Claude, exploring AI tools and applying AI effectively in your professional
              work.
            </p>
            <p className="av-ticket-note">
              We’re preparing personalised one-to-one sessions to help you with career growth, interview preparation,
              strategy and practical applications of Claude and AI tools. Stay tuned!
            </p>
            <span className="soon-badge">
              <span className="soon-dot" aria-hidden="true" />
              Launching soon
            </span>
          </article>

          {launched ? (
            <article className="av-ticket">
              <div className="av-ticket-top">
                <span className="av-ticket-icon">
                  <GraduationCap size={22} aria-hidden="true" />
                </span>
                <span className="av-ticket-num">RM 02</span>
              </div>
              <h3>PMP® Learning Path</h3>
              <p>
                A structured, module-by-module learning experience for professionals preparing for the Project Management
                Professional (PMP®) certification.
              </p>
              <a className="av-link" href="#pmp">
                View the learning path <ArrowRight size={16} aria-hidden="true" />
              </a>
            </article>
          ) : (
            <article className="av-ticket service-soon" aria-labelledby="pmp-soon-title">
              <div className="av-ticket-top">
                <span className="av-ticket-icon">
                  <GraduationCap size={22} aria-hidden="true" />
                </span>
                <span className="av-ticket-num">RM 02</span>
              </div>
              <p className="av-ticket-kicker">PMP® LEARNING PATH</p>
              <h3 id="pmp-soon-title">Coming Soon</h3>
              <p>
                A structured, comprehensive learning experience designed to help professionals prepare for the Project
                Management Professional (PMP®) certification.
              </p>
              <p className="av-ticket-note">
                We’re building something valuable. Our comprehensive PMP learning experience will be launching soon. Stay
                tuned!
              </p>
              <span className="soon-badge">
                <span className="soon-dot" aria-hidden="true" />
                Launching soon
              </span>
            </article>
          )}
        </div>

        <div className="av-actions av-actions-center">
          <a className="av-btn av-btn-red" href={BOOKING_URL}>
            Schedule Appointment <ArrowRight size={18} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
