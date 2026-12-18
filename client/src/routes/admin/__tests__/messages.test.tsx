import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi, beforeEach } from 'vitest';
import AdminMessages from '@/routes/admin/messages';
import type { ContactMessage } from '@/lib/types';

// Tiptap needs layout APIs jsdom lacks; a textarea stands in (it has its own test).
vi.mock('@/components/admin/rich-text-editor', () => ({
  default: ({ onChange, ariaLabel }: { onChange: (v: string) => void; ariaLabel?: string }) => (
    <textarea aria-label={ariaLabel} onChange={(e) => onChange(e.target.value)} />
  ),
}));

vi.mock('@/lib/api', () => ({
  api: {
    admin: {
      messages: {
        list: vi.fn(),
        setStatus: vi.fn(),
        reply: vi.fn(),
        delete: vi.fn(),
      },
    },
  },
}));

import { api } from '@/lib/api';

const ann: ContactMessage = {
  id: 'm1',
  name: 'Ann',
  email: 'ann@example.com',
  message: 'Can we talk about a Shopify app?',
  createdAt: '2026-12-01T10:00:00.000Z',
  status: 'new',
  replies: [],
};
const bob: ContactMessage = { ...ann, id: 'm2', name: 'Bob', email: 'bob@example.com', status: 'read' };

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminMessages />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.mocked(api.admin.messages.list).mockReset();
  vi.mocked(api.admin.messages.setStatus).mockReset();
  vi.mocked(api.admin.messages.reply).mockReset();
});

describe('<AdminMessages />', () => {
  it('lists messages with counts and marks a new one read when opened', async () => {
    const user = userEvent.setup();
    vi.mocked(api.admin.messages.list).mockResolvedValue({ messages: [ann, bob], emailConfigured: true });
    vi.mocked(api.admin.messages.setStatus).mockResolvedValue({ ...ann, status: 'read' });
    renderPage();

    expect(await screen.findByText(/2 total, 1 unread/)).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'messages' });
    await user.click(within(list).getByRole('button', { name: /Ann/ }));

    expect(api.admin.messages.setStatus).toHaveBeenCalledWith('m1', 'read');
    await waitFor(() => expect(screen.getByText(/2 total, 0 unread/)).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Ann' })).toBeInTheDocument();
  });

  it('sends a reply and shows it in the thread', async () => {
    const user = userEvent.setup();
    vi.mocked(api.admin.messages.list).mockResolvedValue({ messages: [bob], emailConfigured: true });
    vi.mocked(api.admin.messages.reply).mockResolvedValue({
      ...bob,
      status: 'replied',
      replies: [{ body: 'Sure, **Friday** works.', sentAt: '2026-12-02T09:00:00.000Z' }],
    });
    renderPage();

    await user.click(await screen.findByRole('button', { name: /Bob/ }));
    await user.type(await screen.findByLabelText(/reply to bob@example.com/), 'Sure, **Friday** works.');
    await user.click(screen.getByRole('button', { name: 'send reply' }));

    expect(api.admin.messages.reply).toHaveBeenCalledWith('m2', 'Sure, **Friday** works.');
    expect(await screen.findByText('your replies')).toBeInTheDocument();
    // the sent markdown renders formatted in the thread
    expect(screen.getByText('Friday').tagName).toBe('STRONG');
  });

  it('offers a mail-app reply when sending from the server is not configured', async () => {
    const user = userEvent.setup();
    vi.mocked(api.admin.messages.list).mockResolvedValue({ messages: [bob], emailConfigured: false });
    renderPage();

    await user.click(await screen.findByRole('button', { name: /Bob/ }));
    expect(screen.queryByRole('button', { name: 'send reply' })).not.toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'reply in mail app' });
    expect(link.getAttribute('href')).toMatch(/^mailto:bob@example\.com\?subject=Re/);
  });

  it('shows the empty state', async () => {
    vi.mocked(api.admin.messages.list).mockResolvedValue({ messages: [], emailConfigured: false });
    renderPage();
    expect(await screen.findByText('No messages yet')).toBeInTheDocument();
  });
});
