import { formatPeriod } from '@/lib/project-format';

describe('formatPeriod', () => {
  it('shows "present" for ongoing work', () => {
    expect(formatPeriod('2026-03', null)).toBe('Mar 2026 — present');
  });
  it('shows a range', () => {
    expect(formatPeriod('2025-09', '2025-11')).toBe('Sep 2025 — Nov 2025');
  });
  it('collapses a single month', () => {
    expect(formatPeriod('2025-07', '2025-07')).toBe('Jul 2025');
  });
});
