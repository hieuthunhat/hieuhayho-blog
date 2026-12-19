import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { getSound, MUTE_KEY, resetSoundForTests, SHIFT_GAP_MS, SOUND_FILES, useGestureUnlock } from '../sound';

// Any audio node/param: every method chains and returns another stub.
const stub = (): any => new Proxy(function () {}, {
  get: (_t, key) => (key === 'then' ? undefined : stub()),
  set: () => true,
  apply: () => stub(),
});

let contexts = 0;
let buffers = 0;
let initialState: AudioContextState = 'running';
let resumes = 0;
let started: Array<{ stop: ReturnType<typeof vi.fn> }> = [];
class FakeContext {
  state: AudioContextState = initialState;
  currentTime = 0;
  sampleRate = 8;
  destination = stub();
  constructor() { contexts++; }
  resume = () => { resumes++; return Promise.resolve(); };
  // Like a browser: HTML is not decodable audio.
  decodeAudioData = (bytes: ArrayBuffer) => (new Uint8Array(bytes)[0] === 0x3c ? Promise.reject(new Error('not audio')) : Promise.resolve(stub()));
  createBuffer = (_c: number, length: number) => { buffers++; return { getChannelData: () => new Float32Array(length) }; };
  createBufferSource = () => {
    const source = { buffer: null, loop: false, playbackRate: stub(), connect: () => stub(), start: vi.fn(), stop: vi.fn() };
    source.start.mockImplementation(() => { started.push(source); });
    return source;
  };
  createGain = stub; createBiquadFilter = stub; createDynamicsCompressor = stub; createOscillator = stub;
}

const flush = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0)); };
const respond = (body: BodyInit | null, status = 200) =>
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(body, { status }))));
const playing = () => started.filter((s) => s.stop.mock.calls.length === 0).length;

describe('sound', () => {
  beforeEach(() => {
    contexts = 0; buffers = 0; started = []; initialState = 'running'; resumes = 0;
    localStorage.clear();
    vi.stubGlobal('AudioContext', FakeContext);
    respond(null, 404);
    resetSoundForTests();
  });
  afterEach(() => {
    vi.unstubAllGlobals(); vi.restoreAllMocks();
    delete SOUND_FILES.unroll;
  });

  it('creates no AudioContext before unlock, and play() and fire() before it are silent', async () => {
    const sound = getSound();
    sound.play('unroll');
    sound.fire('full');
    await flush();
    expect(contexts).toBe(0);
    expect(started).toHaveLength(0);
    expect(sound.unlocked).toBe(false);
  });

  it('unlock creates one context however often it is called', () => {
    const sound = getSound();
    sound.unlock(); sound.unlock();
    expect(contexts).toBe(1);
    expect(sound.unlocked).toBe(true);
  });

  it('a suspended context is resumed again by each later unlock', () => {
    initialState = 'suspended';
    const sound = getSound();
    sound.unlock();
    expect(resumes).toBe(1);
    expect(sound.running).toBe(false);
    sound.unlock();
    expect(resumes).toBe(2);
    expect(contexts).toBe(1);
  });

  it('a running context is not resumed again', () => {
    const sound = getSound();
    sound.unlock(); sound.unlock();
    expect(resumes).toBe(1);
  });

  it('fetches nothing for a cue not listed in SOUND_FILES, and synthesises it', async () => {
    const sound = getSound();
    sound.unlock();
    sound.play('unroll');
    sound.fire('full');
    await flush();
    expect(fetch).not.toHaveBeenCalled();
    expect(buffers).toBeGreaterThan(0);
    expect(started.length).toBeGreaterThan(0);
  });

  it('plays a recorded file when one is listed', async () => {
    SOUND_FILES.unroll = '/sounds/unroll.mp3';
    respond(new ArrayBuffer(8));
    const sound = getSound();
    sound.unlock();
    sound.play('unroll');
    await flush();
    expect(fetch).toHaveBeenCalledWith('/sounds/unroll.mp3');
    expect(started).toHaveLength(1);
    expect(buffers).toBe(0);
  });

  it.each([['a 404', null, 404], ["the SPA's index.html", '<!doctype html>', 200]] as const)(
    'synthesises the cue when the listed file is %s', async (_name, body, status) => {
      SOUND_FILES.unroll = '/sounds/unroll.mp3';
      respond(body, status);
      const sound = getSound();
      sound.unlock();
      sound.play('unroll');
      await flush();
      expect(started).toHaveLength(1);
      expect(buffers).toBeGreaterThan(0);
    });

  it(`plays at most one page shift per ${SHIFT_GAP_MS} ms`, async () => {
    const now = vi.spyOn(performance, 'now');
    const sound = getSound();
    sound.unlock();
    for (const ms of [0, 300, 650]) { now.mockReturnValue(10_000 + ms); sound.play('shift'); }
    await flush();
    expect(started).toHaveLength(2);
  });

  it('remembers mute across page loads', () => {
    getSound().setMuted(true);
    expect(localStorage.getItem(MUTE_KEY)).toBe('1');
    resetSoundForTests();
    expect(getSound().muted).toBe(true);
  });

  it('plays nothing while muted', async () => {
    const sound = getSound();
    sound.setMuted(true);
    sound.unlock();
    sound.play('unroll');
    sound.fire('full');
    await flush();
    expect(started).toHaveLength(0);
  });

  it('muting stops the fire and unmuting lights it again', async () => {
    const sound = getSound();
    sound.unlock();
    sound.fire('full');
    await flush();
    const burning = playing();
    expect(burning).toBeGreaterThan(0);
    sound.setMuted(true);
    expect(playing()).toBe(0);
    sound.setMuted(false);
    await flush();
    expect(playing()).toBe(burning);
  });

  it('fire off stops it, and a second fire call does not stack another', async () => {
    const sound = getSound();
    sound.unlock();
    sound.fire('full');
    await flush();
    const burning = playing();
    sound.fire('ambient');
    await flush();
    expect(playing()).toBe(burning);
    sound.fire('off');
    expect(playing()).toBe(0);
  });

  it('tells subscribers when mute changes', () => {
    const sound = getSound();
    const listener = vi.fn();
    const stop = sound.subscribe(listener);
    sound.setMuted(true);
    stop();
    sound.setMuted(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('still toggles when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    resetSoundForTests();
    const sound = getSound();
    expect(sound.muted).toBe(false);
    sound.setMuted(true);
    expect(sound.muted).toBe(true);
  });

  it('useGestureUnlock unlocks on the first pointerup and then stops listening', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    renderHook(() => useGestureUnlock());
    window.dispatchEvent(new Event('pointerdown'));
    expect(getSound().unlocked).toBe(false);
    window.dispatchEvent(new Event('pointerup'));
    expect(getSound().unlocked).toBe(true);
    expect(remove).toHaveBeenCalledWith('pointerup', expect.any(Function), true);
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function), true);
  });

  it('useGestureUnlock keeps listening while the browser holds the context suspended', () => {
    initialState = 'suspended';
    renderHook(() => useGestureUnlock());
    window.dispatchEvent(new Event('pointerup'));
    window.dispatchEvent(new Event('keydown'));
    expect(contexts).toBe(1);
    expect(resumes).toBe(2);
  });

  describe('reduced motion', () => {
    const reduce = (matches: boolean) =>
      vi.stubGlobal('matchMedia', vi.fn((query: string) => ({ matches: matches && query.includes('reduce'), media: query })));

    it('starts muted with nothing stored, without storing it', () => {
      reduce(true);
      resetSoundForTests();
      expect(getSound().muted).toBe(true);
      expect(localStorage.getItem(MUTE_KEY)).toBeNull();
    });

    it('a stored choice to hear sound wins over it', () => {
      reduce(true);
      localStorage.setItem(MUTE_KEY, '0');
      resetSoundForTests();
      expect(getSound().muted).toBe(false);
    });

    it('without it, sound starts on', () => {
      reduce(false);
      resetSoundForTests();
      expect(getSound().muted).toBe(false);
    });
  });
});
