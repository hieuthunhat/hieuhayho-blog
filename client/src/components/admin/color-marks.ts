import { Mark, mergeAttributes } from '@tiptap/core';
import { HIGHLIGHTS, TEXT_COLORS, findSwatch, type Swatch } from '@/lib/text-colors';

/**
 * Text color (`<span data-color>`) and highlight (`<mark data-color>`) marks.
 * Both store a palette name and serialize to the inline HTML tags that
 * `rehypeColorTags` renders on the public page; unknown names are not parsed.
 */
function colorMark(name: 'textColor' | 'highlight', tag: 'span' | 'mark', palette: Swatch[]) {
  return Mark.create({
    name,
    addAttributes() {
      return {
        color: {
          default: null,
          parseHTML: (el) => el.getAttribute('data-color'),
          renderHTML: (attrs) => ({ 'data-color': attrs.color }),
        },
      };
    },
    parseHTML() {
      return [{ tag: `${tag}[data-color]`, getAttrs: (el) => (findSwatch(palette, el.getAttribute('data-color')) ? null : false) }];
    },
    renderHTML({ HTMLAttributes, mark }) {
      return [tag, mergeAttributes(HTMLAttributes, { class: findSwatch(palette, mark.attrs.color)?.className }), 0];
    },
    renderMarkdown: (node, h) => {
      const inner = h.renderChildren(node);
      const swatch = findSwatch(palette, node.attrs?.color as string | undefined);
      return swatch ? `<${tag} data-color="${swatch.name}">${inner}</${tag}>` : inner;
    },
  });
}

export const TextColor = colorMark('textColor', 'span', TEXT_COLORS);
export const Highlight = colorMark('highlight', 'mark', HIGHLIGHTS).extend({
  addKeyboardShortcuts() {
    return {
      'Mod-Shift-h': () => this.editor.commands.toggleMark(this.name, { color: HIGHLIGHTS[0].name }),
    };
  },
});
