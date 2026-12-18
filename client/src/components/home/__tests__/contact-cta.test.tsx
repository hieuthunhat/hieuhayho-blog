import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ContactCTA from '@/components/home/contact-cta';
import { CONTACT_EMAIL, socials } from '@/content/socials';

function renderContact() {
  return render(<MemoryRouter><ContactCTA /></MemoryRouter>);
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('<ContactCTA />', () => {
  it('writes in ink on the parchment page, not white on night blue', () => {
    const { container } = renderContact();
    expect(container.innerHTML).not.toMatch(/text-white|text-blue-(100|200|300)/);
  });

  it('links the email', () => {
    renderContact();
    expect(screen.getByRole('link', { name: CONTACT_EMAIL })).toHaveAttribute(
      'href', `mailto:${CONTACT_EMAIL}`
    );
  });

  it('lists every social except the mail row the big address already covers', () => {
    renderContact();
    for (const social of socials) {
      const links = screen.queryAllByRole('link', { name: social.label });
      if (social.href.startsWith('mailto:')) {
        expect(links).toHaveLength(0);
      } else {
        expect(links).toHaveLength(1);
        expect(links[0]).toHaveAttribute('href', social.href);
      }
    }
    expect(screen.getAllByRole('link', { name: /@gmail\.com/ })).toHaveLength(1);
  });

  it('lists the phone number as a tel link that stays in this tab', () => {
    renderContact();
    const phone = screen.getByRole('link', { name: 'Phone' });
    expect(phone).toHaveAttribute('href', 'tel:+84981335106');
    expect(phone).toHaveTextContent('0981 335 106');
    expect(phone).not.toHaveAttribute('target');
  });

  it('links the contact form', () => {
    renderContact();
    expect(screen.getByRole('link', { name: /open the contact form/ })).toHaveAttribute(
      'href', '/contact'
    );
  });

  it('shows the Ha Noi time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-17T11:30:00Z'));
    const { unmount } = renderContact();
    expect(screen.getByText('18:30')).toBeInTheDocument();
    expect(screen.getByText(/Ha Noi · GMT\+7/)).toBeInTheDocument();

    // Move across a minute boundary to observe the first 30-second refresh.
    vi.setSystemTime(new Date('2026-12-17T11:30:45Z'));
    act(() => { vi.advanceTimersByTime(29_999); });
    expect(screen.getByText('18:30')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByText('18:31')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByText('18:32')).toBeInTheDocument();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
