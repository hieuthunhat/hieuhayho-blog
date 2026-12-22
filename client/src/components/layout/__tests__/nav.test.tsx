import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/lib/auth-provider';
import Nav from '@/components/layout/nav';
import { beforeEach, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  api: {
    auth: { me: vi.fn().mockResolvedValue({ admin: false }) },
    admin: { messages: { unreadCount: vi.fn().mockResolvedValue({ count: 0 }) } },
  },
}));

import { api } from '@/lib/api';
import { getSound, resetSoundForTests } from '@/lib/sound';

function renderNav(initialEntries = ['/']) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <Nav />
      </MemoryRouter>
    </AuthProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('<Nav />', () => {
  it('renders the brand text "hieu.dev" and the logo mark', () => {
    const { container } = renderNav();
    expect(screen.getByText('hieu.dev')).toBeInTheDocument();
    const mark = container.querySelector('img[src="/brand/logo-mark.svg"]');
    expect(mark).toBeInTheDocument();
    expect(mark).toHaveAttribute('alt', '');
    expect(screen.queryByText('H')).not.toBeInTheDocument();
  });

  it('renders three nav links: work, writing, contact', () => {
    renderNav();
    expect(screen.getByRole('link', { name: 'Work' })).toBeInTheDocument();
    // The projects chapter (04 — Work), reached without reloading the site.
    expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/#chapter-work');
    expect(screen.getByRole('link', { name: 'Writing' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contact' })).toBeInTheDocument();
  });

  it('marks the writing link as current when on /blogs', () => {
    renderNav(['/blogs']);
    const writing = screen.getByRole('link', { name: 'Writing' });
    expect(writing).toHaveAttribute('aria-current', 'page');
    expect(writing.className).toMatch(/text-sanguine/);
  });

  it('has a sound toggle', () => {
    renderNav();
    expect(screen.getByRole('button', { name: 'sound on' })).toBeInTheDocument();
  });

  it('unlocks sound on the first click anywhere', () => {
    resetSoundForTests();
    vi.stubGlobal('AudioContext', class { resume = () => Promise.resolve(); createGain = () => ({ gain: {}, connect: (n: unknown) => n }); createDynamicsCompressor = () => ({ connect: (n: unknown) => n }); destination = {}; });
    renderNav();
    expect(getSound().unlocked).toBe(false);
    window.dispatchEvent(new Event('pointerup'));
    expect(getSound().unlocked).toBe(true);
    vi.unstubAllGlobals();
  });

  it('shows an unread-messages pill linking to the inbox for the admin', async () => {
    vi.mocked(api.auth.me).mockResolvedValueOnce({ admin: true });
    vi.mocked(api.admin.messages.unreadCount).mockResolvedValueOnce({ count: 3 });
    renderNav();
    const pill = await screen.findByRole('link', { name: '3 unread messages' });
    expect(pill).toHaveAttribute('href', '/admin/messages');
    expect(pill).toHaveTextContent('3 new');
  });

  it('shows no pill for visitors', () => {
    renderNav();
    expect(screen.queryByRole('link', { name: /unread message/ })).not.toBeInTheDocument();
    expect(api.admin.messages.unreadCount).not.toHaveBeenCalled();
  });
});

it('takes Work to the projects chapter in place, without reloading the site', () => {
  let where = '';
  function Where() { const l = useLocation(); where = l.pathname + l.hash; return null; }
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/blogs']}>
        <Nav />
        <Where />
      </MemoryRouter>
    </AuthProvider>
  );
  fireEvent.click(screen.getByRole('link', { name: 'Work' }));
  expect(where).toBe('/#chapter-work');
});

it('every link and button in the nav is a 44px tap target', () => {
  renderNav(['/blogs']);
  const nav = screen.getByRole('navigation');
  const targets = [...nav.querySelectorAll('a, button')];
  expect(targets.length).toBeGreaterThanOrEqual(5);
  for (const el of targets) {
    const cls = el.getAttribute('class') ?? '';
    expect(cls, el.textContent ?? '').toMatch(/(^|\s)(min-h-11|size-11)(\s|$)/);
    expect(cls, el.textContent ?? '').toMatch(/(^|\s)(min-w-11|size-11)(\s|$)/);
  }
});

it('does not slide while a page is arriving: it is already where that page wants it', () => {
  renderNav();
  expect(screen.getByRole('navigation').className).toMatch(/in-data-\[arriving\]:transition-none/);
});

