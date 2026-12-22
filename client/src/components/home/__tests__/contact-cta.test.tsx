import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import ContactCTA from '@/components/home/contact-cta';
import { CONTACT_EMAIL, socials } from '@/content/socials';
import { INK_BUTTON } from '@/lib/ink-button';

function renderContact() {
  return render(<MemoryRouter><ContactCTA /></MemoryRouter>);
}

afterEach(cleanup);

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

  it('links the letter form on /contact', () => {
    renderContact();
    expect(screen.getByRole('link', { name: 'Write a letter →' })).toHaveAttribute('href', '/contact');
  });

  // The sheet's body only: the card aside is gone and the clock lives in the colophon.
  it('has no card aside and no clock', () => {
    const { container } = renderContact();
    expect(screen.queryByText(/or write it here/)).toBeNull();
    expect(screen.queryByRole('link', { name: /open the contact form/ })).toBeNull();
    expect(container.querySelector('time')).toBeNull();
    expect(container.querySelector('[data-slot="card"]')).toBeNull();
  });

  it('the letter link is the one primary button the site uses', () => {
    renderContact();
    expect(screen.getByRole('link', { name: 'Write a letter →' }).className).toBe(`mt-8 ${INK_BUTTON}`);
  });
});
