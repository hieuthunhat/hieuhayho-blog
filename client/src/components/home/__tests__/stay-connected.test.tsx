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

  it('stays on Stay Connected under reduced motion', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    vi.useFakeTimers();
    render(<StayConnected />);
    act(() => { vi.advanceTimersByTime(2600 * 3); });
    expect(visiblePhrase()).toBe('Stay Connected');
    expect(screen.queryByText('Restiamo in contatto')).toBeNull();
  });
});
