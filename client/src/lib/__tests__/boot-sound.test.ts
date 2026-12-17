import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBootSound } from '../boot-sound';

// Any audio node/param: every method chains and returns another stub.
const stub = (): any => new Proxy(function () {}, {
  get: (_t, key) => (key === 'then' ? undefined : key === 'getChannelData' ? () => new Float32Array(4) : stub()),
  set: () => true,
  apply: () => stub(),
});

let contexts = 0;
let oscillators = 0;
let sources = 0;
class FakeContext {
  state: AudioContextState = 'running';
  currentTime = 0;
  sampleRate = 8;
  destination = stub();
  constructor() { contexts++; }
  resume = () => Promise.resolve();
  // Like a browser: HTML is not decodable audio.
  decodeAudioData = (bytes: ArrayBuffer) => (new Uint8Array(bytes)[0] === 0x3c ? Promise.reject(new Error('not audio')) : Promise.resolve(stub()));
  createOscillator = () => { oscillators++; return stub(); };
  createBufferSource = () => { sources++; return stub(); };
  createGain = stub; createBuffer = stub; createConvolver = stub;
  createBiquadFilter = stub; createDynamicsCompressor = stub;
}

const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)); };
const respond = (body: BodyInit, status = 200) => vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(body, { status }))));

describe('createBootSound', () => {
  beforeEach(() => {
    contexts = 0; oscillators = 0; sources = 0;
    vi.stubGlobal('AudioContext', FakeContext);
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('prefetches the file but makes no sound until play()', async () => {
    respond(new ArrayBuffer(8));
    createBootSound();
    await flush();
    expect(fetch).toHaveBeenCalledWith('/sounds/boot.m4a');
    expect(contexts).toBe(0);
  });

  it('plays the recorded file once, however often play() is called', async () => {
    respond(new ArrayBuffer(8));
    const sound = createBootSound();
    sound.play(); sound.play();
    await flush();
    expect(contexts).toBe(1);
    expect(sources).toBe(1);
    expect(oscillators).toBe(0);
  });

  it('falls back to the synthesised chime when the file is missing', async () => {
    // Vercel/Vite answer a missing asset with the SPA's index.html.
    respond('<!doctype html>', 200);
    const sound = createBootSound();
    sound.play();
    await flush();
    expect(oscillators).toBeGreaterThan(0);
  });
});
