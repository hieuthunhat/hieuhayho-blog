import { describe, expect, it } from 'vitest';
import { capFirst } from '../cap-first';

describe('capFirst', () => {
  it('capitalises the first letter and leaves the rest', () => {
    expect(capFirst('about me')).toBe('About me');
    expect(capFirst('app store rating')).toBe('App store rating');
  });
  it('skips leading numbers and punctuation', () => {
    expect(capFirst('02 — about')).toBe('02 — About');
    expect(capFirst('· design')).toBe('· Design');
  });
  it('leaves capitals, empty text and letterless text alone', () => {
    expect(capFirst('Koa')).toBe('Koa');
    expect(capFirst('')).toBe('');
    expect(capFirst('2025')).toBe('2025');
  });
});
