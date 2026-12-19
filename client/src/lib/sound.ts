import { useEffect, useSyncExternalStore } from 'react';

/*
 * Every sound on the site (spec 2026-12-19-notebook-site-design.md, "Sound"): the candle's
 * fire, the scroll unrolling, the quill scratching, and a paper shift between home chapters.
 * Nothing plays before the visitor's first click or key: browsers block it, and it would be
 * rude. Each cue is synthesised with Web Audio; a recorded file in client/public/sounds is
 * used instead only when it is listed in SOUND_FILES (none ship, and an unlisted cue costs no
 * request). One page-wide instance; mute is remembered in localStorage, and a visitor who
 * asks for reduced motion starts muted until they turn sound on.
 */

export type Cue = 'unroll' | 'scratch' | 'shift';
export type FireLevel = 'off' | 'full' | 'ambient';
type Name = Cue | 'fire';

/** Recorded overrides, e.g. `unroll: '/sounds/unroll.mp3'`. Empty: every cue is synthesised. */
export const SOUND_FILES: Partial<Record<Name, string>> = {};
export const MUTE_KEY = 'hieu.sound.muted';
export const SHIFT_GAP_MS = 600;

const FIRE_GAIN: Record<Exclude<FireLevel, 'off'>, number> = { full: 0.35, ambient: 0.08 };
const CUE_GAIN: Record<Cue, number> = { unroll: 0.25, scratch: 0.22, shift: 0.12 };

export type Sound = {
  /** Call inside a click/tap/key handler. Creates the AudioContext once, resumes it if suspended. */
  unlock(): void;
  readonly unlocked: boolean;
  /** Unlocked and the browser has let the context run. */
  readonly running: boolean;
  /** One-shot cue; silent when locked or muted. `shift` plays at most once per SHIFT_GAP_MS. */
  play(cue: Cue, opts?: { seconds?: number }): void;
  /** The candle's fire. Its level is remembered: muting silences it, unmuting lights it again. */
  fire(level: FireLevel): void;
  readonly muted: boolean;
  setMuted(muted: boolean): void;
  subscribe(listener: () => void): () => void;
};

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The stored choice wins; with none, reduced motion means no sound until the visitor enables it. */
function readMuted(): boolean {
  let stored: string | null = null;
  try { stored = localStorage.getItem(MUTE_KEY); } catch { /* storage blocked */ }
  if (stored === '1') return true;
  if (stored === '0') return false;
  return prefersReducedMotion();
}

function writeMuted(muted: boolean): void {
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* storage blocked: this page load only */ }
}

type Playing = { stop(): void; gain: GainNode };

/** A mono buffer filled sample by sample: `fill(i, seconds)` returns the sample at index i. */
function makeBuffer(ctx: AudioContext, seconds: number, fill: (i: number, t: number) => number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = fill(i, i / ctx.sampleRate);
  return buffer;
}

const white = () => Math.random() * 2 - 1;

function filter(ctx: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  return node;
}

function source(ctx: AudioContext, buffer: AudioBuffer, loop = false): AudioBufferSourceNode {
  const node = ctx.createBufferSource();
  node.buffer = buffer;
  node.loop = loop;
  return node;
}

/** Brown-noise roar under a low-pass, plus sparse crackles: a candle-sized fire. */
function synthFire(ctx: AudioContext, out: AudioNode): Array<AudioBufferSourceNode> {
  let last = 0;
  const roar = source(ctx, makeBuffer(ctx, 2, () => (last = (last + 0.02 * white()) / 1.02) * 3.2), true);
  roar.connect(filter(ctx, 'lowpass', 900)).connect(out);
  let crack = 0;
  const crackles = source(ctx, makeBuffer(ctx, 2, () => {
    if (Math.random() < 5 / ctx.sampleRate) crack = 0.6 + Math.random() * 0.4;
    crack *= 0.993;
    return crack * white();
  }), true);
  crackles.connect(filter(ctx, 'highpass', 1500)).connect(out);
  return [roar, crackles];
}

/** Parchment unrolling: a band-passed noise sweep that wobbles as the roll turns. */
function synthUnroll(ctx: AudioContext, out: AudioNode): AudioBufferSourceNode {
  const seconds = 1.2;
  const node = source(ctx, makeBuffer(ctx, seconds, (_i, t) =>
    white() * Math.sin(Math.PI * t / seconds) * (0.6 + 0.4 * Math.sin(t * 38))));
  const band = filter(ctx, 'bandpass', 400, 1.2);
  band.frequency.setValueAtTime(400, ctx.currentTime);
  band.frequency.exponentialRampToValueAtTime(2500, ctx.currentTime + seconds);
  node.connect(band).connect(out);
  return node;
}

/** A quill on paper: high noise gated into short strokes for `seconds`. */
function synthScratch(ctx: AudioContext, out: AudioNode, seconds: number): AudioBufferSourceNode {
  const strokes: Array<[number, number]> = [];
  for (let t = 0.05; t < seconds; ) {
    const length = 0.08 + Math.random() * 0.1;
    strokes.push([t, Math.min(seconds, t + length)]);
    t += length + 0.03 + Math.random() * 0.03;
  }
  const node = source(ctx, makeBuffer(ctx, seconds, (_i, t) => {
    const stroke = strokes.find(([a, b]) => t >= a && t < b);
    return stroke ? white() * Math.sin(Math.PI * (t - stroke[0]) / (stroke[1] - stroke[0])) : 0;
  }));
  node.connect(filter(ctx, 'highpass', 2200)).connect(out);
  return node;
}

/** A sheet sliding over another: a short soft swish. */
function synthShift(ctx: AudioContext, out: AudioNode): AudioBufferSourceNode {
  const seconds = 0.35;
  const node = source(ctx, makeBuffer(ctx, seconds, (_i, t) => white() * Math.sin(Math.PI * t / seconds) ** 2));
  node.connect(filter(ctx, 'bandpass', 1200, 0.8)).connect(out);
  return node;
}

function createSound(): Sound {
  const listeners = new Set<() => void>();
  let muted = readMuted();
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  const files: Partial<Record<Name, Promise<AudioBuffer | null>>> = {};
  let fireLevel: FireLevel = 'off';
  let fire: Playing | null = null;
  let firePending = false;
  let lastShift = -Infinity;

  // A static asset, not an API call. Anything that is not decodable audio (a 404, or the
  // SPA's index.html fallback) means "no file", and the cue is synthesised instead.
  const file = (name: Name): Promise<AudioBuffer | null> => {
    const context = ctx;
    const url = SOUND_FILES[name];
    if (!context || !url) return Promise.resolve(null);
    return (files[name] ??= fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((bytes) => (bytes ? context.decodeAudioData(bytes) : null))
      .catch(() => null));
  };

  const output = (volume: number): GainNode => {
    const gain = ctx!.createGain();
    gain.gain.value = volume;
    gain.connect(master!);
    return gain;
  };

  const applyFireLevel = () => {
    if (!fire || !ctx || fireLevel === 'off') return;
    fire.gain.gain.setTargetAtTime(FIRE_GAIN[fireLevel], ctx.currentTime, 0.6);
  };

  const stopFire = () => {
    fire?.stop();
    fire = null;
  };

  const startFire = () => {
    if (fire || firePending || !ctx || muted || fireLevel === 'off') return;
    firePending = true;
    void file('fire').then((recorded) => {
      firePending = false;
      if (fire || !ctx || muted || fireLevel === 'off') return;
      const gain = output(0.0001);
      const nodes = recorded ? [source(ctx, recorded, true)] : synthFire(ctx, gain);
      if (recorded) nodes[0].connect(gain);
      nodes.forEach((node) => node.start());
      fire = { gain, stop: () => nodes.forEach((node) => node.stop()) };
      applyFireLevel();
    });
  };

  const notify = () => listeners.forEach((listener) => listener());

  return {
    get unlocked() { return ctx !== null; },
    get running() { return ctx?.state === 'running'; },
    get muted() { return muted; },

    unlock() {
      const AudioCtor = typeof window === 'undefined' ? undefined : window.AudioContext;
      // A context made outside a real activation (iOS counts pointerup, not pointerdown)
      // stays suspended: every later gesture gets another chance to resume it.
      if (ctx) {
        if (ctx.state !== 'running') void ctx.resume().catch(() => {});
        return;
      }
      if (!AudioCtor) return;
      try { ctx = new AudioCtor(); } catch { return; }
      void ctx.resume().catch(() => {});
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      notify();
    },

    play(cue, opts) {
      if (!ctx || muted) return;
      if (cue === 'shift') {
        const now = performance.now();
        if (now - lastShift < SHIFT_GAP_MS) return;
        lastShift = now;
      }
      void file(cue).then((recorded) => {
        if (!ctx || muted) return;
        const gain = output(CUE_GAIN[cue]);
        if (recorded) {
          const node = source(ctx, recorded);
          node.connect(gain);
          node.start(ctx.currentTime, 0, opts?.seconds);
          return;
        }
        const node = cue === 'unroll' ? synthUnroll(ctx, gain)
          : cue === 'scratch' ? synthScratch(ctx, gain, opts?.seconds ?? 2)
          : synthShift(ctx, gain);
        node.start();
      });
    },

    fire(level) {
      if (!ctx) return;
      fireLevel = level;
      if (level === 'off') { stopFire(); return; }
      if (fire) applyFireLevel();
      else startFire();
    },

    setMuted(next) {
      if (next === muted) return;
      muted = next;
      writeMuted(next);
      if (master && ctx) master.gain.setTargetAtTime(next ? 0 : 1, ctx.currentTime, 0.05);
      if (next) stopFire();
      else startFire();
      notify();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

let instance: Sound | null = null;

/** The page's one sound board. */
export function getSound(): Sound {
  return (instance ??= createSound());
}

/** Tests only: forget the instance, as a new page load would. */
export function resetSoundForTests(): void {
  instance?.fire('off');
  instance = null;
}

/** [muted, setMuted] for a component, kept in step with every other toggle on the page. */
export function useSoundMuted(): [boolean, (muted: boolean) => void] {
  const sound = getSound();
  const muted = useSyncExternalStore(sound.subscribe, () => sound.muted, () => false);
  return [muted, sound.setMuted];
}

const GESTURES = ['pointerup', 'keydown'] as const;

/**
 * Visitors who skip the intro never press its candle: their first click or key anywhere
 * unlocks sound for the page shifts. `pointerup`, not `pointerdown`: on touch only the
 * former is a user activation. Listens in the capture phase until the context is running.
 */
export function useGestureUnlock(): void {
  useEffect(() => {
    const stop = () => GESTURES.forEach((type) => window.removeEventListener(type, unlock, true));
    function unlock() {
      const sound = getSound();
      sound.unlock();
      if (sound.running) stop();
    }
    GESTURES.forEach((type) => window.addEventListener(type, unlock, true));
    return stop;
  }, []);
}
