import { ArrowRight } from 'lucide-react';
import { GmailIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon } from '@/components/Icons';
import { BOOKING_URL, EMAIL, GMAIL_COMPOSE_URL, INSTAGRAM_URL, LINKEDIN_URL, WHATSAPP_NUMBER } from '@/data';

const waDigits = WHATSAPP_NUMBER.replace(/\D/g, '');

const CHANNELS = [
  { cls: 'soc-li', label: 'LinkedIn', href: LINKEDIN_URL, aria: 'LinkedIn (opens in a new tab)', icon: <LinkedInIcon size={22} /> },
  { cls: 'soc-ig', label: 'Instagram', href: INSTAGRAM_URL, aria: 'Instagram (opens in a new tab)', icon: <InstagramIcon size={22} /> },
  ...(waDigits.length >= 10
    ? [{ cls: 'soc-wa', label: 'WhatsApp', href: `https://wa.me/${waDigits}`, aria: 'WhatsApp (opens in a new tab)', icon: <WhatsAppIcon /> }]
    : []),
  { cls: 'soc-gm', label: 'Gmail', href: GMAIL_COMPOSE_URL, aria: `Send an email to ${EMAIL} in Gmail (opens in a new tab)`, icon: <GmailIcon /> },
];

/** Chapter 6 — the original Contact section, on final approach: approach lights lead to the runway. */
export function FinalApproach() {
  return (
    <section id="contact" className="av-section av-approach" aria-labelledby="contact-title">
      <div className="av-approach-lights" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </div>
      <div className="av-container av-approach-inner">
        <p className="av-eyebrow">
          <span>06</span> Contact
        </p>
        <h2 id="contact-title" className="av-h2 av-approach-title">
          Let's connect
        </h2>
        <div className="av-channels" role="list" aria-label="Contact and social links">
          {CHANNELS.map((c) => (
            <div role="listitem" key={c.label}>
              <a className={`av-channel ${c.cls}`} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.aria}>
                <span className="av-channel-ic">{c.icon}</span>
                <span className="av-channel-label">{c.label}</span>
              </a>
            </div>
          ))}
        </div>
        <a className="av-btn av-btn-red" href={BOOKING_URL}>
          Schedule Appointment <ArrowRight size={18} aria-hidden="true" />
        </a>
      </div>
      <div className="av-runway" aria-hidden="true">
        <span className="av-runway-number">26</span>
      </div>
    </section>
  );
}
