// Pressed wax: an uneven outer edge, the stamp's sunken ring, and the H.
const EDGE =
  'M92.0 57.3Q90.2 64.6 87.7 72.1Q85.2 79.5 78.2 83.1Q71.1 86.6 64.5 90.6Q57.9 94.5 50.1 94.0Q42.3 93.5 35.6 90.0Q28.9 86.5 22.2 82.7Q15.5 79.0 13.0 71.7Q10.5 64.4 8.0 57.2Q5.4 50.0 7.9 42.8Q10.3 35.6 13.9 29.2Q17.5 22.8 22.6 17.1Q27.7 11.4 34.8 7.5Q41.8 3.6 49.6 5.8Q57.4 8.1 64.5 10.3Q71.6 12.6 78.4 16.6Q85.1 20.6 90.0 27.1Q95.0 33.6 94.4 41.8Q93.9 50.0 92.0 57.3Z';
const RING =
  'M80.1 57.0Q78.9 63.9 74.3 69.4Q69.8 74.8 63.5 78.1Q57.2 81.4 50.0 81.5Q42.8 81.5 36.8 77.8Q30.7 74.2 26.5 68.8Q22.2 63.4 19.7 56.7Q17.2 50.0 19.4 43.2Q21.7 36.4 26.1 30.9Q30.4 25.5 36.5 21.6Q42.6 17.6 49.9 18.3Q57.1 18.9 63.8 21.6Q70.5 24.4 74.6 30.2Q78.8 36.1 80.1 43.1Q81.4 50.0 80.1 57.0Z';

/** A red wax seal that pins a picture to the page (spec: replaces the tape). */
export default function WaxSeal({ className }: { className?: string }) {
  return (
    <svg data-testid="wax-seal" viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d={EDGE} fill="#a8462a" />
      <path d={RING} fill="#93391f" stroke="#7a2e18" strokeWidth="2.5" />
      <ellipse cx="36" cy="30" rx="14" ry="7" fill="rgb(255 214 180 / 0.22)" transform="rotate(-30 36 30)" />
      <text
        x="50"
        y="66"
        textAnchor="middle"
        fontFamily="Tangerine, cursive"
        fontWeight="700"
        fontSize="54"
        fill="#5e2312"
      >
        H
      </text>
    </svg>
  );
}
