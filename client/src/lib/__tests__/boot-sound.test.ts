import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Any audio node/param: every method chains and returns another stub.
const stub = (): any => new Proxy(function () {}, {
  get: (_t, key) => (key === 'then' ? undefined : key === 'getChannelData' ? () => new Float32Array(4) : stub()),
  set: () => true,
  apply: () => stub(),
});

let oscillators = 0;
let sources = 0;
let resumeNow = () => {};
// A suspended context, like a browser before the visitor interacts.
class FakeContext {
  state: AudioContextState = 'suspended';
  currentTime = 0;
  sampleRate = 8;
  destination = stub();
  resume = () => new Promise<void>((done) => { resumeNow = () => { this.state = 'running'; done(); }; });
  close = vi.fn(() => Promise.resolve());
  createOscillator = () => { oscillators++; return stub(); };
  createBufferSource = () => { sources++; return stub(); };
  decodeAudioData = () => Promise.resolve(stub());
  createGain = stub; createBuffer = stub; createConvolver = stub; createBiquadFilter = stub; createDynamicsCompressor = stub;
}

const flush = () => new Promise((r) => setTimeout(r, 0));
async function load() {
  vi.resetModules();
  return import('../boot-sound');
}

describe('bootSoundOnce', () => {
  beforeEach(() => {
    oscillators = 0; sources = 0;
    vi.stubGlobal('AudioContext', FakeContext);
    // No sound file deployed: the request falls through to the SPA's index.html.
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('<!doctype html>', { status: 404 }))));
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('plays on the first gesture while the greeting is on screen, once per page load', async () => {
    const { bootSoundOnce } = await load();
    bootSoundOnce(() => true);
    await flush();
    expect(oscillators).toBe(0);
    window.dispatchEvent(new Event('pointerdown'));
    resumeNow();
    await flush();
    expect(oscillators).toBeGreaterThan(0);
    const played = oscillators;
    bootSoundOnce(() => true);
    window.dispatchEvent(new Event('pointerdown'));
    resumeNow();
    await flush();
    expect(oscillators).toBe(played);
  });

  it('stays silent when the first gesture comes after the greeting', async () => {
    const { bootSoundOnce } = await load();
    bootSoundOnce(() => false);
    window.dispatchEvent(new Event('keydown'));
    resumeNow();
    await flush();
    expect(oscillators).toBe(0);
  });

  it('plays the recorded boot sound when the file is deployed', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(new ArrayBuffer(8)))));
    const { bootSoundOnce } = await load();
    bootSoundOnce(() => true);
    window.dispatchEvent(new Event('pointerdown'));
    resumeNow();
    await flush(); await flush();
    expect(fetch).toHaveBeenCalledWith('/sounds/boot.m4a');
    expect(sources).toBe(1);
    expect(oscillators).toBe(0);
  });
});
