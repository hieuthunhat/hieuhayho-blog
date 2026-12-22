import { vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({
  api: {
    posts: { list: vi.fn(), get: vi.fn() },
    contact: { send: vi.fn() },
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Contact from '@/routes/contact';
import { INK_BUTTON } from '@/lib/ink-button';
import { api } from '@/lib/api';
import { toast } from 'sonner';

function renderContact() {
  return render(
    <MemoryRouter>
      <Contact />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  (api.contact.send as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true });
});

describe('<Contact />', () => {
  it('renders the form fields', () => {
    renderContact();
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
  });

  it('writes the letter on paper: no card, fields as ruled lines', () => {
    const { container } = renderContact();
    expect(container.querySelector('[data-slot="card"]')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('font-display');
    for (const label of [/name/i, /email/i, /message/i]) {
      const field = screen.getByLabelText(label);
      expect(field).toHaveClass('bg-transparent');
      expect(field.className).toMatch(/border-b/);
    }
  });

  it('shows a validation message when submitting an empty form', async () => {
    const user = userEvent.setup();
    renderContact();
    await user.click(screen.getByRole('button', { name: /send message/i }));
    await waitFor(() =>
      expect(screen.getByText(/please fill in all fields/i)).toBeInTheDocument()
    );
  });

  it('clears the form after a successful submit', async () => {
    const user = userEvent.setup();
    renderContact();
    await user.type(screen.getByLabelText(/name/i), 'Hieu');
    await user.type(screen.getByLabelText(/email/i), 'hi@hieu.dev');
    await user.type(
      screen.getByLabelText(/message/i),
      'This is a test message that is long enough.'
    );
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() =>
      expect((screen.getByLabelText(/name/i) as HTMLInputElement).value).toBe('')
    );
    expect(api.contact.send).toHaveBeenCalledWith({
      name: 'Hieu',
      email: 'hi@hieu.dev',
      message: 'This is a test message that is long enough.',
      website: '',
    });
  });

  it('links to the real profiles, each in a new tab, and no placeholder links', () => {
    renderContact();
    const github = screen.getByRole('link', { name: /github/i });
    expect(github).toHaveAttribute('href', 'https://github.com/hieuthunhat');
    expect(github).toHaveAttribute('target', '_blank');
    expect(github).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
    expect(screen.getByRole('link', { name: /^x/i })).toHaveAttribute('href', 'https://x.com/hieuthu1st');
    const linkedin = screen.getByRole('link', { name: /linkedin/i });
    expect(linkedin).toHaveAttribute('href', 'https://www.linkedin.com/in/tronghieu13/');
    expect(linkedin).toHaveAttribute('target', '_blank');
    // mailto opens the mail app, not a new tab.
    const gmail = screen.getByRole('link', { name: /gmail/i });
    expect(gmail).toHaveAttribute('href', 'mailto:hieunguyentrong520@gmail.com');
    expect(gmail).not.toHaveAttribute('target');
    const phone = screen.getByRole('link', { name: /phone/i });
    expect(phone).toHaveAttribute('href', 'tel:+84981335106');
    expect(phone).toHaveTextContent('0981 335 106');
    expect(phone).not.toHaveAttribute('target');

    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).not.toContain('https://github.com/');
    expect(hrefs).not.toContain('https://twitter.com/');
    expect(hrefs).not.toContain('mailto:hi@hieu.dev');
  });

  it('points to the email address when sending fails', async () => {
    (api.contact.send as ReturnType<typeof vi.fn>).mockRejectedValue({ message: 'Server down.' });
    const user = userEvent.setup();
    renderContact();
    await user.type(screen.getByLabelText(/name/i), 'Hieu');
    await user.type(screen.getByLabelText(/email/i), 'hi@hieu.dev');
    await user.type(screen.getByLabelText(/message/i), 'This is a test message that is long enough.');
    await user.click(screen.getByRole('button', { name: /send message/i }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Server down. Try again or email me at hieunguyentrong520@gmail.com.')
    );
  });

  it('draws dividers and a sealed letter beside the form, never inside it', () => {
    const { container } = renderContact();
    const art = container.querySelector('svg[data-notebook-stage="compass"]')!;
    expect(art).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('form')!.contains(art)).toBe(false);
    expect(screen.getByLabelText('Message')).toBeInTheDocument();
  });

  it('on narrow screens the title comes first, with a small drawing under the page header, above the form', () => {
    const { container } = renderContact();
    const arts = [...container.querySelectorAll('svg[data-notebook-stage="compass"]')];
    const narrow = arts.find((art) => /(^|\s)lg:hidden(\s|$)/.test(art.getAttribute('class') ?? ''))!;
    const wide = arts.find((art) => /(^|\s)max-lg:hidden(\s|$)/.test(art.getAttribute('class') ?? ''))!;
    expect(arts).toHaveLength(2);
    const title = screen.getByRole('heading', { level: 1, name: 'Say hello' });
    expect(title.compareDocumentPosition(narrow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(narrow.compareDocumentPosition(container.querySelector('form')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(narrow.getAttribute('class')).toMatch(/(^|\s)w-28(\s|$)/);
    expect(wide).toBeDefined();
  });

  it('names the tab Contact', () => {
    renderContact();
    expect(document.title).toBe('Contact — hieu.dev');
  });

  it('promises a reply, with no booking date that will go stale', () => {
    renderContact();
    expect(screen.getByText("I'll get back within 24h.")).toBeInTheDocument();
    expect(screen.queryByText(/booking/i)).toBeNull();
  });

  it('announces a validation error to screen readers', async () => {
    const user = userEvent.setup();
    renderContact();
    await user.click(screen.getByRole('button', { name: /send message/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/please fill in all fields/i);
  });

  it('opens with the same page header as /blogs: label, title, subtitle', () => {
    renderContact();
    const title = screen.getByRole('heading', { level: 1, name: 'Say hello' });
    expect(title.previousElementSibling).toHaveTextContent('Contact');
    expect(title.nextElementSibling).toHaveTextContent("I'll get back within 24h.");
    expect(title.nextElementSibling).toHaveClass('text-ink/65');
  });

  it('below the wide layout, the page is as wide as /blogs', () => {
    const { container } = renderContact();
    expect(container.querySelector('section')!.className.split(/\s+/)).toContain('max-w-3xl');
  });

  it('sends with the one primary button the site uses', () => {
    renderContact();
    expect(screen.getByRole('button', { name: /send message/i }).className).toBe(INK_BUTTON);
  });
});
