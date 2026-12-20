import { Link } from 'react-router-dom';
import { CONTACT_EMAIL, socials } from '@/content/socials';

/**
 * The contact sheet's body under its title (components/layout/footer.tsx): the email as
 * the main link, the other ways in as ruled rows, and a letter to /contact.
 */
export default function ContactCTA() {
  return (
    <div className="min-w-0">
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className="inline-flex max-w-full items-baseline gap-2 border-b-[1.5px] border-sepia/45 pb-0.5 text-[clamp(1.35rem,5.4vw,2.25rem)] leading-snug font-normal break-all transition-colors hover:border-sanguine hover:text-sanguine"
      >
        {CONTACT_EMAIL}
        <span aria-hidden="true" className="text-[0.75em] text-sanguine">↗</span>
      </a>
      <ul className="mt-6 max-w-xl">
        {/* The address itself is the big link above, so the list skips the mail row. */}
        {socials.filter(({ href }) => !href.startsWith('mailto:')).map(({ label, handle, href }) => {
          const external = href.startsWith('https://');
          return (
            <li key={label}>
              <a
                href={href}
                aria-label={label}
                target={external ? '_blank' : undefined}
                rel={external ? 'noreferrer' : undefined}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-sepia/20 py-2.5 transition-colors hover:text-sanguine"
              >
                <span className="text-[0.9em] opacity-70">{label}</span>
                <span className="[overflow-wrap:anywhere]">{handle}</span>
                <span aria-hidden="true" className="text-sanguine">{external ? '↗' : ''}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <Link
        to="/contact"
        className="mt-8 inline-block rounded-[2px] border-[1.5px] border-ink px-5 py-2 transition-colors hover:border-sanguine hover:text-sanguine"
      >
        Write a letter →
      </Link>
    </div>
  );
}
