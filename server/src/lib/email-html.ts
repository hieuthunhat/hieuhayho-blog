import { Marked, type Tokens } from 'marked';

/**
 * Turns a reply written in the admin rich-text editor (Markdown, the same
 * format posts use) into email HTML. Mail clients ignore stylesheets, so every
 * element gets inline styles. Raw HTML is escaped except the editor's palette
 * tags (`<span|mark data-color>`, see client/src/lib/text-colors.ts) and bare
 * strong/em, mirroring the public renderer's allowlist.
 */

// Hex values of the Tailwind colors in client/src/lib/text-colors.ts.
const TEXT_COLORS: Record<string, string> = {
  gray: '#64748b',
  red: '#dc2626',
  orange: '#b45309',
  green: '#047857',
  blue: '#2563eb',
  purple: '#7c3aed',
};
const HIGHLIGHTS: Record<string, string> = {
  yellow: '#fef08a',
  red: '#fee2e2',
  green: '#d1fae5',
  blue: '#dbeafe',
  purple: '#ede9fe',
  gray: '#e2e8f0',
};

export const INK = '#172554';
const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

const STYLES: Record<string, string> = {
  p: 'margin:0 0 12px',
  h1: 'margin:20px 0 10px;font-size:22px;font-weight:600',
  h2: 'margin:20px 0 10px;font-size:19px;font-weight:600',
  h3: 'margin:16px 0 8px;font-size:16px;font-weight:600',
  a: 'color:#1d4ed8',
  ul: 'margin:0 0 12px;padding-left:24px',
  ol: 'margin:0 0 12px;padding-left:24px',
  li: 'margin:0 0 4px',
  blockquote: 'margin:0 0 12px;padding:0 0 0 12px;border-left:3px solid #bfdbfe;color:#1e3a8a',
  pre: `margin:0 0 12px;padding:12px;border-radius:6px;background:${INK};color:#f8fafc;font-family:${MONO};font-size:13px;overflow-x:auto`,
  code: `font-family:${MONO};font-size:13px;background:#eff6ff;padding:1px 4px;border-radius:3px`,
  table: 'margin:0 0 12px;border-collapse:collapse',
  // some clients don't let tables inherit text styles
  th: `border:1px solid #cbd5e1;padding:6px 10px;text-align:left;font-weight:600;font-size:14px;color:${INK}`,
  td: `border:1px solid #cbd5e1;padding:6px 10px;font-size:14px;color:${INK}`,
  img: 'max-width:100%;height:auto;border-radius:6px',
  hr: 'border:0;border-top:1px solid #e2e8f0;margin:16px 0',
};

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const OPEN_COLOR = /^<(span|mark)\s+data-color="([a-z]+)"\s*>$/i;
const BARE = /^<\/?(strong|em)\s*>$/i;
const CLOSE_COLOR = /^<\/(span|mark)\s*>$/i;

/** Map one raw HTML tag from the Markdown to safe output; anything else is shown as text. */
function rawTag(raw: string): string {
  const tag = raw.trim();
  const color = tag.match(OPEN_COLOR);
  if (color) {
    const isSpan = color[1].toLowerCase() === 'span';
    const hex = (isSpan ? TEXT_COLORS : HIGHLIGHTS)[color[2].toLowerCase()];
    if (hex) {
      return isSpan
        ? `<span style="color:${hex}">`
        : `<mark style="background:${hex};color:inherit;padding:0 2px;border-radius:3px">`;
    }
  }
  if (BARE.test(tag) || CLOSE_COLOR.test(tag)) return tag.toLowerCase();
  return escapeHtml(raw);
}

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html: ({ text }: Tokens.HTML | Tokens.Tag) => rawTag(text),
  },
});

/** Add inline styles to the elements marked emits (user text is already escaped). */
function inlineStyles(html: string): string {
  return html
    .replace(/<pre><code class="[^"]*">/g, '<pre><code>')
    .replace(/<(\w+)([\s>/])/g, (whole, tag: string, rest: string) => {
      const style = STYLES[tag];
      return style ? `<${tag} style="${style}"${rest}` : whole;
    })
    // `code` inside `pre` takes the block style, not the inline pill.
    .replace(/(<pre style="[^"]*">)<code style="[^"]*">/g, '$1<code>');
}

export function markdownToEmailHtml(markdown: string): string {
  return inlineStyles(marked.parse(markdown, { async: false }));
}

/** Plain-text part: the Markdown minus the palette tags. */
export function markdownToPlainText(markdown: string): string {
  return markdown.replace(/<\/?(span|mark)(\s+data-color="[a-z]+")?\s*>/gi, '');
}
