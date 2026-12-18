// The home greeting's boot sound, started by the "press any key" gesture. The
// recorded file at BOOT_SOUND_URL (client/public/sounds/boot.m4a) wins when
// deployed; otherwise a console-boot style chime is synthesised with Web Audio:
// a low drone swells, an airy whoosh rises, then glassy bells ring out.

export const BOOT_SOUND_URL = '/sounds/boot.m4a';

type Ctx = AudioContext;

function reverb(ctx: Ctx, seconds: number): ConvolverNode {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6;
  }
  const node = ctx.createConvolver();
  node.buffer = impulse;
  return node;
}

function envelope(param: AudioParam, at: number, peak: number, attack: number, release: number): void {
  param.setValueAtTime(0.0001, at);
  param.exponentialRampToValueAtTime(peak, at + attack);
  param.exponentialRampToValueAtTime(0.0001, at + attack + release);
}

function tone(ctx: Ctx, out: AudioNode, type: OscillatorType, freq: number, at: number, peak: number, attack: number, release: number, detune = 0): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.detune.value = detune;
  envelope(gain.gain, at, peak, attack, release);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + attack + release + 0.1);
}

function whoosh(ctx: Ctx, out: AudioNode, at: number): void {
  const seconds = 3.2;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 6;
  filter.frequency.setValueAtTime(180, at);
  filter.frequency.exponentialRampToValueAtTime(2400, at + 2.2);
  const gain = ctx.createGain();
  envelope(gain.gain, at, 0.18, 1.8, 1.3);
  noise.connect(filter).connect(gain).connect(out);
  noise.start(at);
}

export function playBootSound(ctx: Ctx): void {
  const t = ctx.currentTime + 0.05;
  const master = ctx.createGain();
  master.gain.value = 0.55;
  const compressor = ctx.createDynamicsCompressor();
  master.connect(compressor).connect(ctx.destination);
  const wet = ctx.createGain();
  wet.gain.value = 0.7;
  const room = reverb(ctx, 4.5);
  wet.connect(room).connect(master);

  // Sub drone: the dark room the bells ring in.
  tone(ctx, master, 'sine', 55, t, 0.35, 1.6, 4.6);
  tone(ctx, wet, 'triangle', 82.4, t + 0.3, 0.12, 1.8, 4.2, 6);
  whoosh(ctx, wet, t + 0.2);
  // Glassy bells, staggered, mostly in the reverb.
  const bells: Array<[number, number]> = [[1318.5, 1.9], [1975.5, 2.15], [2637, 2.4], [1760, 2.75], [3520, 3.0]];
  for (const [freq, delay] of bells) {
    tone(ctx, wet, 'sine', freq, t + delay, 0.09, 0.01, 2.8);
    tone(ctx, master, 'sine', freq * 2.01, t + delay, 0.015, 0.005, 0.9);
  }
  // Closing pad swell.
  for (const [freq, detune] of [[220, -7], [329.6, 5], [440, -3], [659.3, 8]] as const) {
    tone(ctx, wet, 'sawtooth', freq, t + 3.1, 0.018, 1.4, 2.6, detune);
    tone(ctx, master, 'sine', freq, t + 3.1, 0.05, 1.4, 2.6);
  }
}

// A static asset, not an API call, so it skips lib/api.ts. Anything that is not
// decodable audio (404, or the SPA's index.html fallback) means "no file".
function decodeBootFile(ctx: Ctx, data: Promise<ArrayBuffer | null>): Promise<AudioBuffer | null> {
  return data.then((bytes) => (bytes ? ctx.decodeAudioData(bytes) : null)).catch(() => null);
}

function playBuffer(ctx: Ctx, buffer: AudioBuffer): void {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}

/**
 * Once per page load: the greeting's boot only runs on the first visit to home.
 * `lang` is the visitor's pick at the end of the boot (Vie / Eng); skipping the boot keeps `vi`.
 */
export const bootSession: { done: boolean; lang: 'vi' | 'en' } = { done: false, lang: 'vi' };

/**
 * Starts downloading the boot sound now; `play()` must be called from inside a
 * click/tap/key handler. Browsers only let audio start from a user gesture, so
 * the AudioContext is created there, which makes playback reliable.
 */
export function createBootSound(): { play(): void } {
  const data = fetch(BOOT_SOUND_URL)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch(() => null);
  let ctx: Ctx | null = null;
  return {
    play() {
      const AudioCtor = typeof window === 'undefined' ? undefined : window.AudioContext;
      if (ctx || !AudioCtor) return;
      let context: Ctx;
      try { context = new AudioCtor(); } catch { return; }
      ctx = context;
      void context.resume().catch(() => {});
      void decodeBootFile(context, data).then((buffer) => (buffer ? playBuffer(context, buffer) : playBootSound(context)));
    },
  };
}
