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
        className="inline-flex max-w-full items-baseline gap-2 border-b-[1.5px] border-sepia/45 pb-0.5 text-[clamp(1.2rem,5.4vw,1.75rem)] leading-snug font-normal break-all transition-colors hover:border-sanguine hover:text-sanguine"
      >
        {CONTACT_EMAIL}
        <span aria-hidden="true" className="text-[0.75em] text-sanguine">↗</span>
      </a>
      <ul className="mt-4 max-w-md">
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
                className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-sepia/20 py-1.5 transition-colors hover:text-sanguine"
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
        className="mt-5 inline-block rounded-md border-[1.5px] border-ink px-4 py-1.5 transition-colors hover:border-sanguine hover:text-sanguine"
      >
        write a letter →
      </Link>
    </div>
  );
}
