import { getSound, useSoundMuted } from '@/lib/sound';
import { cn } from '@/lib/utils';

/**
 * The site's mute switch: a quill, struck through when muted. Every toggle on the page
 * shares one state (lib/sound.ts), remembered for the next visit. Turning sound on is itself
 * a gesture, so it also unlocks audio (a reduced-motion visitor starts muted, never pressed
 * the candle, and this is how they enable sound).
 */
export default function SoundToggle({ className }: { className?: string }): JSX.Element {
  const [muted, setMuted] = useSoundMuted();
  return (
    <button
      type="button"
      aria-label={muted ? 'sound off' : 'sound on'}
      title={muted ? 'sound off — click to turn on' : 'sound on — click to mute'}
      onClick={() => {
        if (muted) getSound().unlock();
        setMuted(!muted);
      }}
      className={cn('inline-flex size-11 items-center justify-center rounded-full text-current opacity-80 transition-[opacity,color] hover:text-sanguine hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguine', className)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {/* A quill: feather vane, then the shaft down to the nib. */}
        <path d="M20 3c-6 1-10.5 5-12.5 11.5L6.5 18" />
        <path d="M20 3c-1 4.5-3.5 8-8.5 10.5" />
        <path d="M14.5 6.5 11 7.5M17 8l-4 .8" opacity=".7" />
        <path d="M6.5 18 5 21" />
        {muted ? <path d="M4 4l16 16" className="text-sanguine" stroke="currentColor" strokeWidth="1.8" /> : <path d="M3 21c2.5-.5 4.5-.3 6.5.4" opacity=".6" />}
      </svg>
    </button>
  );
}
