import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import StayConnected from '../stay-connected';

const visiblePhrase = () => document.querySelector('[data-phrase-current]')?.textContent;

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('<StayConnected />', () => {
  it('is an h2 named Stay Connected', () => {
    render(<StayConnected id="contact-title" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Stay Connected' })).toHaveAttribute('id', 'contact-title');
  });

  it('writes the next language every 2.6s', () => {
    vi.useFakeTimers();
    render(<StayConnected />);
    expect(visiblePhrase()).toBe('Stay Connected');
    expect(screen.getByText('— English')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2600); });
    expect(visiblePhrase()).toBe('Restiamo in contatto');
    expect(screen.getByText('— Italiano')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2600); });
    expect(visiblePhrase()).toBe('Restons en contact');
  });

  it('cycles through five phrases, none of them Vietnamese', () => {
    vi.useFakeTimers();
    render(<StayConnected />);
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      seen.add(visiblePhrase() ?? '');
      act(() => { vi.advanceTimersByTime(2600); });
    }
    expect([...seen]).toEqual(['Stay Connected', 'Restiamo in contatto', 'Restons en contact', 'Sigamos en contacto', 'Bleiben wir in Kontakt']);
    expect(document.body.textContent).not.toMatch(/[ăđơưĂĐƠƯ\u1EA0-\u1EF9]|Tiếng Việt|Giữ liên lạc/);
  });

  it('stays on Stay Connected under reduced motion', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    vi.useFakeTimers();
    render(<StayConnected />);
    act(() => { vi.advanceTimersByTime(2600 * 3); });
    expect(visiblePhrase()).toBe('Stay Connected');
    expect(screen.queryByText('Restiamo in contatto')).toBeNull();
  });
});
