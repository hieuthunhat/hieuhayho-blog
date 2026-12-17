import { Link, NavLink } from 'react-router-dom';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-provider';
import { useUnreadMessages } from '@/lib/use-unread-messages';

const baseLinks = [
  { to: '/#work', label: 'work' },
  { to: '/blogs', label: 'writing' },
  { to: '/contact', label: 'contact' },
];

export default function Nav() {
  const { isAdmin } = useAuth();
  const unread = useUnreadMessages(isAdmin);
  const links = isAdmin
    ? [...baseLinks, { to: '/admin', label: 'admin' }]
    : baseLinks;

  return (
    // On home the nav floats over the full-bleed page and slides away while the
    // greeting plays (`data-home-intro`, set by greeting.tsx); keyboard focus brings it back.
    <nav className="sticky top-0 z-40 mb-12 in-data-[page=home]:fixed in-data-[page=home]:inset-x-0 in-data-[layout=full]:mb-0 border-b border-blue-100 bg-white/85 backdrop-blur transition-[background-color,translate] duration-500 supports-[backdrop-filter]:bg-white/70 in-data-[page-tone=dark]:bg-white! in-data-[home-intro]:-translate-y-full focus-within:translate-y-0!">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-8 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8 rounded-md">
            <AvatarFallback className="rounded-md bg-blue-700 text-sm font-medium text-white">
              H
            </AvatarFallback>
          </Avatar>
          <span className="sr-only text-sm font-semibold text-blue-950 sm:not-sr-only">hieu.dev</span>
        </Link>

        <ul className="flex gap-4 text-sm font-medium text-blue-950 sm:gap-6">
          {links.map((l) => {
            const isAnchor = l.to.includes('#');
            if (isAnchor) {
              return (
                <li key={l.label}>
                  <a href={l.to} className="text-blue-900/80 transition-colors hover:text-blue-700">
                    {l.label}
                  </a>
                </li>
              );
            }
            return (
              <li key={l.label}>
                <NavLink
                  to={l.to}
                  className={({ isActive }) =>
                    cn(
                      'text-blue-900/80 transition-colors hover:text-blue-700',
                      isActive && 'text-blue-700'
                    )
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
                className="whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/85"
              >
                {unread > 99 ? '99+' : unread} new
              </Link>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
}
