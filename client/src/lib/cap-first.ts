/**
 * Every sentence, paragraph and label on the site opens with a capital (owner, 2026-12-19).
 * Labels that come from the database (slide names, stat labels, tags) pass through here;
 * leading numbers and punctuation are skipped, so "02 — about" reads "02 — About".
 */
export function capFirst(text: string): string {
  return text.replace(/^(\P{L}*)(\p{Ll})/u, (_, lead: string, letter: string) => lead + letter.toUpperCase());
}
