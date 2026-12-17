import { describe, expect, it } from 'vitest';
import { hanoiTime } from '@/lib/hanoi-time';

describe('hanoiTime', () => {
  it('formats Hanoi time in 24-hour hours and minutes', () => {
    expect(hanoiTime(new Date('2026-12-17T11:30:00Z'))).toBe('18:30');
    expect(hanoiTime(new Date('2026-12-17T17:05:00Z'))).toBe('00:05');
  });
});
