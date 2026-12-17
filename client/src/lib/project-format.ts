const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** '2026-03', null → 'Mar 2026 — present'; same month → 'Jul 2025'. */
export function formatPeriod(start: string, end: string | null): string {
  if (end === null) return `${formatMonth(start)} — present`;
  if (end === start) return formatMonth(start);
  return `${formatMonth(start)} — ${formatMonth(end)}`;
}
