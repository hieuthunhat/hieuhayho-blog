/**
 * The fixed palette for colored text and highlights in posts.
 *
 * Markdown has no syntax for color, so the editor writes two inline tags,
 * `<span data-color="name">` and `<mark data-color="name">`, and the public
 * renderer turns exactly those (with a palette name) back into elements.
 * Storing a name instead of a hex keeps every post on the site's palette.
 */
export type Swatch = { name: string; label: string; className: string; swatch: string };

// Prose styles strong/em/code/links with their own color; inside a colored span they follow it.
const FOLLOW = '[&_strong]:text-inherit! [&_em]:text-inherit! [&_code]:text-inherit!';

export const TEXT_COLORS: Swatch[] = [
  { name: 'gray', label: 'Gray', className: `text-slate-500 ${FOLLOW}`, swatch: 'bg-slate-500' },
  { name: 'red', label: 'Red', className: `text-red-600 ${FOLLOW}`, swatch: 'bg-red-600' },
  { name: 'orange', label: 'Orange', className: `text-amber-700 ${FOLLOW}`, swatch: 'bg-amber-700' },
  { name: 'green', label: 'Green', className: `text-emerald-700 ${FOLLOW}`, swatch: 'bg-emerald-700' },
  { name: 'blue', label: 'Blue', className: `text-blue-600 ${FOLLOW}`, swatch: 'bg-blue-600' },
  { name: 'purple', label: 'Purple', className: `text-violet-600 ${FOLLOW}`, swatch: 'bg-violet-600' },
];

const MARK = 'rounded-[3px] px-0.5 text-inherit';

export const HIGHLIGHTS: Swatch[] = [
  { name: 'yellow', label: 'Yellow', className: `bg-yellow-200 ${MARK}`, swatch: 'bg-yellow-200' },
  { name: 'red', label: 'Red', className: `bg-red-100 ${MARK}`, swatch: 'bg-red-100' },
  { name: 'green', label: 'Green', className: `bg-emerald-100 ${MARK}`, swatch: 'bg-emerald-100' },
  { name: 'blue', label: 'Blue', className: `bg-blue-100 ${MARK}`, swatch: 'bg-blue-100' },
  { name: 'purple', label: 'Purple', className: `bg-violet-100 ${MARK}`, swatch: 'bg-violet-100' },
  { name: 'gray', label: 'Gray', className: `bg-slate-200 ${MARK}`, swatch: 'bg-slate-200' },
];

export function findSwatch(list: Swatch[], name: string | null | undefined): Swatch | undefined {
  return list.find((s) => s.name === name);
}

// --- public renderer -------------------------------------------------------

type HastNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const OPEN_COLOR = /^<(span|mark)\s+data-color="([a-z]+)"\s*>$/i;
const OPEN_BARE = /^<(strong|em)\s*>$/i;
const CLOSE = /^<\/(span|mark|strong|em)\s*>$/i;

function openTag(raw: string): HastNode | null {
  const color = raw.match(OPEN_COLOR);
  if (color) {
    const tagName = color[1].toLowerCase();
    const swatch = findSwatch(tagName === 'span' ? TEXT_COLORS : HIGHLIGHTS, color[2]);
    if (!swatch) return null;
    return { type: 'element', tagName, properties: { dataColor: swatch.name, className: swatch.className.split(' ') }, children: [] };
  }
  const bare = raw.match(OPEN_BARE);
  if (bare) return { type: 'element', tagName: bare[1].toLowerCase(), properties: {}, children: [] };
  return null;
}

/** Rebuild the allowed tags from sibling raw nodes; every other raw HTML stays dropped. */
function rebuild(parent: HastNode) {
  if (!parent.children) return;
  const out: HastNode[] = [];
  const stack: { tag: string; into: HastNode[] }[] = [];
  let into = out;
  for (const child of parent.children) {
    if (child.type === 'raw') {
      const raw = (child.value ?? '').trim();
      const el = openTag(raw);
      if (el) {
        into.push(el);
        stack.push({ tag: el.tagName!, into });
        into = el.children!;
        continue;
      }
      const close = raw.match(CLOSE);
      if (close && stack.at(-1)?.tag === close[1].toLowerCase()) into = stack.pop()!.into;
      continue;
    }
    rebuild(child);
    into.push(child);
  }
  parent.children = out;
}

/** rehype plugin for react-markdown: render palette color tags (and bare strong/em). */
export function rehypeColorTags() {
  return (tree: HastNode) => rebuild(tree);
}
