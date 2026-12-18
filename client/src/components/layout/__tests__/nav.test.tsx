import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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
    expect(screen.getByRole('link', { name: 'work' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'writing' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'contact' })).toBeInTheDocument();
  });

  it('marks the writing link as current when on /blogs', () => {
    renderNav(['/blogs']);
    const writing = screen.getByRole('link', { name: 'writing' });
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
    window.dispatchEvent(new Event('pointerdown'));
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
