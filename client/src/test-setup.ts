import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// jsdom lacks layout APIs that ProseMirror (Tiptap) calls when scrolling the selection into view.
const emptyRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
const zeroRect = () => ({ x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, toJSON: () => ({}) }) as DOMRect;
for (const proto of [Element.prototype, Range.prototype]) {
  if (!('getClientRects' in proto) || typeof (proto as Element).getClientRects !== 'function') {
    Object.defineProperty(proto, 'getClientRects', { value: emptyRects, configurable: true });
  }
  if (typeof (proto as Element).getBoundingClientRect !== 'function') {
    Object.defineProperty(proto, 'getBoundingClientRect', { value: zeroRect, configurable: true });
  }
}
