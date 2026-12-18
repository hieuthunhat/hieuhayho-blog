import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/lib/scroll-stage';

// Latin scripts only: the handwriting face has no CJK glyphs.
const PHRASES: [phrase: string, language: string][] = [
  ['Stay Connected', 'English'],
  ['Restiamo in contatto', 'Italiano'],
  ['Giữ liên lạc nhé', 'Tiếng Việt'],
  ['Restons en contact', 'Français'],
  ['Sigamos en contacto', 'Español'],
  ['Bleiben wir in Kontakt', 'Deutsch'],
];
const CYCLE_MS = 2600;

/**
 * The contact chapter's title: "Stay Connected" handwritten, then rewritten in another
 * language every 2.6s, like a phone's hello screen. Pauses off-screen and in a hidden
 * tab; reduced motion keeps "Stay Connected".
 */
export default function StayConnected({ id }: { id?: string }): JSX.Element {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => document.visibilityState !== 'hidden');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setTabVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    if (reduced) {
      setIndex(0);
      return;
    }
    if (!onScreen || !tabVisible) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % PHRASES.length), CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [reduced, onScreen, tabVisible]);

  const current = reduced ? 0 : index;
  const previous = (current + PHRASES.length - 1) % PHRASES.length;
  const [phrase, language] = PHRASES[current];

  return (
    <div ref={ref} className="stay-connected">
      <h2 id={id} className="relative m-0 h-[1.35em] font-[family-name:var(--font-hand)] text-[clamp(2rem,7vw,4.75rem)] leading-[1.1] font-bold">
        <span className="sr-only">Stay Connected</span>
        <span aria-hidden="true">
          {!reduced && current !== 0 && (
            <span key={`out-${previous}`} className="stay-phrase stay-phrase-out">{PHRASES[previous][0]}</span>
          )}
          <span key={`in-${current}`} data-phrase-current className="stay-phrase stay-phrase-in">{phrase}</span>
        </span>
      </h2>
      <p aria-hidden="true" className="h-[1.3em] font-[family-name:var(--font-display)] text-sm italic tracking-[0.04em] text-sanguine/90">— {language}</p>
    </div>
  );
}
