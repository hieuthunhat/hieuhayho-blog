import { describe, expect, it } from 'vitest';
import { formatStat, parseStat } from '../stat-count';

describe('parseStat', () => {
  it('preserves prefixes, suffixes, decimals and years', () => {
    expect(parseStat('~5,000')).toEqual({ prefix: '~', n: 5000, decimals: 0, suffix: '', year: false });
    expect(parseStat('2022')).toEqual({ prefix: '', n: 2022, decimals: 0, suffix: '', year: true });
    expect(parseStat('24/7')).toEqual({ prefix: '', n: 24, decimals: 0, suffix: '/7', year: false });
    expect(parseStat('4.9★')).toEqual({ prefix: '', n: 4.9, decimals: 1, suffix: '★', year: false });
    expect(parseStat('many')).toBeNull();
  });
});

describe('formatStat', () => {
  it('formats the start and final values with grouping', () => {
    expect(formatStat(parseStat('~5,000')!, 1)).toBe('~5,000');
    expect(formatStat(parseStat('~5,000')!, 0)).toBe('~0');
    expect(formatStat(parseStat('4.9★')!, 1)).toBe('4.9★');
    expect(formatStat(parseStat('2022')!, 1)).toBe('2022');
    expect(formatStat(parseStat('24/7')!, 1)).toBe('24/7');
  });
});
