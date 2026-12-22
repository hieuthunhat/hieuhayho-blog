import { Link, NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-provider';
import { useUnreadMessages } from '@/lib/use-unread-messages';
import { useGestureUnlock } from '@/lib/sound';
import SoundToggle from './sound-toggle';

const baseLinks = [
  { to: '/#chapter-work', label: 'Work' },
  { to: '/blogs', label: 'Writing' },
  { to: '/contact', label: 'Contact' },
];

// Ink links; the current page and hover in sanguine with a pen underline.
const LINK = 'text-ink/85 transition-colors hover:text-sanguine';

export default function Nav() {
  const { isAdmin } = useAuth();
  const unread = useUnreadMessages(isAdmin);
  // Visitors who skip the home intro unlock sound with their first click or key, on any page.
  useGestureUnlock();
  const links = isAdmin
    ? [...baseLinks, { to: '/admin', label: 'Admin' }]
    : baseLinks;

  return (
    // On home the nav floats over the full-bleed page and slides away while the
    // greeting plays (`data-home-intro`, set by greeting.tsx). Keyboard focus
    // (:focus-visible) brings it back; plain focus must not, because a clicked
    // nav link keeps focus after navigating home.
    <nav className="sticky top-0 z-40 mb-12 in-data-[page=home]:fixed in-data-[page=home]:inset-x-0 in-data-[layout=full]:mb-0 border-b border-sepia/20 bg-paper/90 backdrop-blur transition-[background-color,translate] duration-500 supports-[backdrop-filter]:bg-paper/75 in-data-[page-tone=dark]:bg-paper! in-data-[home-intro]:-translate-y-full has-focus-visible:translate-y-0!">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-8 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/brand/logo-mark.svg" alt="" className="size-8 border border-ink/60 p-[2px] grayscale sepia contrast-125" />
          <span className="sr-only text-base font-bold text-ink sm:not-sr-only">hieu.dev</span>
        </Link>

        <ul className="flex items-center gap-4 text-[17px] text-ink sm:gap-6">
          {links.map((l) => {
            const isAnchor = l.to.includes('#');
            if (isAnchor) {
              return (
                <li key={l.label}>
                  {/* A router link: a plain <a> reloads the site and lands back on the intro. */}
                  <Link to={l.to} className={LINK}>
                    {l.label}
                  </Link>
                </li>
              );
            }
            return (
              <li key={l.label}>
                <NavLink
                  to={l.to}
                  className={({ isActive }) =>
                    cn(LINK, isActive && 'text-sanguine underline decoration-sanguine decoration-2 underline-offset-[6px]')
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            );
          })}
          {unread > 0 && (
            <li>
              <Link
                to="/admin/messages"
                aria-label={`${unread} unread message${unread === 1 ? '' : 's'}`}
                className="whitespace-nowrap text-sm italic text-sanguine underline decoration-sanguine/60 underline-offset-4 transition-colors hover:text-ink"
              >
                {unread > 99 ? '99+' : unread} new
              </Link>
            </li>
          )}
          <li>
            <SoundToggle />
          </li>
        </ul>
      </div>
    </nav>
  );
}
