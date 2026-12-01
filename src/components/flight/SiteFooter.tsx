import { ArrowUp, ArrowUpRight, Mail } from 'lucide-react';
import { InstagramIcon, LinkedInIcon, WhatsAppIcon } from '@/components/Icons';
import { BOOKING_URL, EMAIL, GMAIL_COMPOSE_URL, HASHTAG_URL, INSTAGRAM_URL, LINKEDIN_URL, WHATSAPP_NUMBER } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { LocalClock } from './ScheduleDock';

const waDigits = WHATSAPP_NUMBER.replace(/\D/g, '');

const EXPLORE = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'PMP® Learning Path', href: '#pmp' },
  { label: 'Blog', href: '#blog' },
  { label: 'Contact', href: '#contact' },
];
const HELP = [
  { label: 'Book an appointment', href: BOOKING_URL },
  { label: 'Help & FAQs', href: '#support' },
  { label: '#rahulm2604', href: HASHTAG_URL, external: true },
];
const SOCIAL = [
  { label: 'LinkedIn', href: LINKEDIN_URL, icon: <LinkedInIcon size={18} /> },
  { label: 'Instagram', href: INSTAGRAM_URL, icon: <InstagramIcon size={18} /> },
  ...(waDigits.length >= 10 ? [{ label: 'WhatsApp', href: `https://wa.me/${waDigits}`, icon: <WhatsAppIcon /> }] : []),
  { label: 'Email', href: GMAIL_COMPOSE_URL, icon: <Mail size={18} aria-hidden="true" /> },
];

/**
 * The site footer (every view): a departures-board strip, link columns, social links, the local clock
 * and the animations switch, a giant wordmark, and the non-affiliation note. On the home page the
 * 3D Earth sits just above it as the closing scene.
 */
export function SiteFooter() {
  const motion = useMotionPreference();
  const toTop = () => {
    if (window.location.hash) {
      history.pushState(null, '', window.location.pathname + window.location.search);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    window.scrollTo({ top: 0, behavior: motion === 'reduced' ? 'auto' : 'smooth' });
  };

  return (
    <footer className="sf">
      <div className="sf-wrap">
        <div className="sf-top">
          <div className="sf-brand">
            <p className="v2-eyebrow">Final destination</p>
            <p className="sf-pitch">Let’s keep in touch.</p>
            <a className="sf-cta" href={BOOKING_URL}>
              Book an appointment <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </div>
          <nav className="sf-cols" aria-label="Footer">
            <div>
              <p className="sf-col-title">Explore</p>
              <ul>
                {EXPLORE.map((l) => (
                  <li key={l.label}>
                    <a href={l.href}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="sf-col-title">Help</p>
              <ul>
                {HELP.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="sf-col-title">Connect</p>
              <ul className="sf-social">
                {SOCIAL.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label === 'Email' ? `Send an email to ${EMAIL} in Gmail (opens in a new tab)` : `${s.label} (opens in a new tab)`}
                    >
                      <span className="sf-social-ic">{s.icon}</span>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        <LocalClock />

        <p className="sf-wordmark" aria-hidden="true">
          Rahul Mehra
        </p>

        <div className="sf-bottom">
          <span>© {new Date().getFullYear()} Rahul Mehra</span>
          <p className="sf-note">
            A personal website. Rahul works at Air India, but this site is not affiliated with or endorsed by Air India. The aircraft shown are
            original 3D illustrations in an inspired livery, not an airline&apos;s branding.
          </p>
          <button type="button" className="sf-top-btn" onClick={toTop}>
            Back to top <ArrowUp size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
