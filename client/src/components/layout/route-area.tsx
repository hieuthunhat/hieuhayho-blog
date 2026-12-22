import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Where the reader was on each page they have visited this session, by history entry. */
const offsets = new Map<string, number>();

/**
 * Scroll to `top()` now, and again while the page is still settling (home grows once its
 * intro data arrives, so a target can move or the page be too short at first). Stops after
 * a second, or as soon as the reader scrolls on their own.
 */
function settle(top: () => number | null): () => void {
  let frame = 0;
  const until = performance.now() + 1000;
  const go = () => {
    const y = top();
    if (y !== null && Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const type of ['wheel', 'touchstart', 'keydown'] as const) window.removeEventListener(type, stop);
  };
  const tick = () => {
    go();
    frame = performance.now() < until ? requestAnimationFrame(tick) : 0;
  };
  for (const type of ['wheel', 'touchstart', 'keydown'] as const) window.addEventListener(type, stop, { passive: true });
  go();
  frame = requestAnimationFrame(tick);
  return stop;
}

export default function RouteArea(): null {
  const { pathname, hash, key } = useLocation();
  const navigation = useNavigationType();

  useEffect(() => {
    // The router puts the reader back itself; the browser's own restoring would fight it.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  }, []);

  // Remember where the reader is, for when they come back to this entry with Back.
  // The entry is switched at commit: a scroll that lands as the next page opens (its jump to
  // the top, a shorter page clamping) is that page's, never saved over the one just left.
  const entry = useRef(key);
  useLayoutEffect(() => { entry.current = key; }, [key]);
  useEffect(() => {
    const save = () => offsets.set(entry.current, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);

  // A page's first frames are an arrival: what it sets up then (home hiding the nav while its
  // intro plays, the scroll put back) is where things start, so the nav must not animate there.
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    dataset.arriving = '';
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => delete dataset.arriving);
    });
    return () => {
      cancelAnimationFrame(frame);
      delete dataset.arriving;
    };
  }, [pathname]);

  // Before paint, so the new page never shows for a frame at the old offset:
  // a hash link goes to its section, Back returns to where the reader was, anything else starts at the top.
  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return;
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      return settle(() => window.scrollY + target.getBoundingClientRect().top);
    }
    if (navigation === 'POP' && offsets.has(key)) {
      const top = offsets.get(key)!;
      return settle(() => top);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash, key, navigation]);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (pathname.startsWith('/admin')) {
      dataset.area = 'admin';
    } else {
      delete dataset.area;
    }
    if (pathname === '/' || pathname.startsWith('/admin/posts/')) {
      dataset.layout = 'full';
    } else {
      delete dataset.layout;
    }
    // Home's nav floats over the full-bleed greeting instead of taking a row.
    if (pathname === '/') dataset.page = 'home';
    else delete dataset.page;

    return () => {
      delete dataset.area;
      delete dataset.layout;
      delete dataset.page;
    };
  }, [pathname]);

  return null;
}
