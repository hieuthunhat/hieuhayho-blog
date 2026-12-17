export type ParsedStat = {
  prefix: string;
  n: number;
  decimals: number;
  suffix: string;
  year: boolean;
};

export function parseStat(v: string): ParsedStat | null {
  const match = /^(\D*)([\d.,]+)(.*)$/.exec(v);
  if (!match) return null;
  const [, prefix, digits, suffix] = match;
  const n = Number(digits.replaceAll(',', ''));
  if (!Number.isFinite(n)) return null;
  return {
    prefix,
    n,
    decimals: digits.split('.')[1]?.length ?? 0,
    suffix,
    year: /^\d{4}$/.test(digits) && n >= 1900 && n <= 2100,
  };
}

/** t is eased count-up progress; years scramble until their final frame. */
export function formatStat(p: ParsedStat, t: number): string {
  const progress = Math.min(1, Math.max(0, t));
  if (p.year) {
    const digits = progress >= 1 ? String(p.n) : Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join('');
    return p.prefix + digits + p.suffix;
  }
  return p.prefix + (p.n * progress).toLocaleString('en-US', {
    minimumFractionDigits: p.decimals,
    maximumFractionDigits: p.decimals,
  }) + p.suffix;
}
