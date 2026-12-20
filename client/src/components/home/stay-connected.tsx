import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/lib/scroll-stage';

// Latin scripts only: the handwriting face has no CJK glyphs.
const PHRASES: [phrase: string, language: string][] = [
  ['Stay Connected', 'English'],
  ['Restiamo in contatto', 'Italiano'],
  ['Restons en contact', 'Français'],
  ['Sigamos en contacto', 'Español'],
  ['Bleiben wir in Kontakt', 'Deutsch'],
];
const CYCLE_MS = 2600;

/**
 * The contact sheet's title: "Stay Connected" handwritten, then rewritten in another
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
    // The longest phrase is ~9.6em wide: sizing the title by its own width keeps all five inside.
    <div ref={ref} className="stay-connected @container">
      <h2 id={id} className="relative m-0 h-[1.4em] font-display text-[clamp(2.5rem,10.2cqw,7.5rem)] leading-[1.15] font-bold">
        <span className="sr-only">Stay Connected</span>
        <span aria-hidden="true">
          {!reduced && current !== 0 && (
            <span key={`out-${previous}`} className="stay-phrase stay-phrase-out">{PHRASES[previous][0]}</span>
          )}
          <span key={`in-${current}`} data-phrase-current className="stay-phrase stay-phrase-in">{phrase}</span>
        </span>
      </h2>
      <p aria-hidden="true" className="m-0 h-[1.3em] font-sans text-sm italic opacity-70">— {language}</p>
    </div>
  );
}
