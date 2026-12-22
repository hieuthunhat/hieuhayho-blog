import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({ api: { intro: { get: vi.fn() } } }));

import { renderHook, waitFor } from '@testing-library/react';
import { api } from '@/lib/api';
import { defaultIntro } from '@/content/default-intro';
import { resetIntroCache, useIntro } from '@/lib/use-intro';

const saved = { ...defaultIntro, updatedAt: '2026-12-20T00:00:00.000Z' };

beforeEach(() => {
  resetIntroCache();
  vi.mocked(api.intro.get).mockReset();
});

describe('useIntro', () => {
  it('asks the API once for every section that reads the intro', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(saved);
    const a = renderHook(useIntro);
    const b = renderHook(useIntro);
    await waitFor(() => expect(a.result.current).toBe(saved));
    await waitFor(() => expect(b.result.current).toBe(saved));
    expect(api.intro.get).toHaveBeenCalledTimes(1);
  });

  it('a return to home has the intro on its first render, with no second request', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(saved);
    const first = renderHook(useIntro);
    await waitFor(() => expect(first.result.current).toBe(saved));
    first.unmount();
    const seen: unknown[] = [];
    renderHook(() => {
      const intro = useIntro();
      seen.push(intro);
      return intro;
    });
    expect(seen[0]).toBe(saved);
    expect(api.intro.get).toHaveBeenCalledTimes(1);
  });

  it('falls back to the bundled intro when none is saved or the API fails', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(null);
    const none = renderHook(useIntro);
    await waitFor(() => expect(none.result.current).toBe(defaultIntro));
    resetIntroCache();
    vi.mocked(api.intro.get).mockRejectedValue(new Error('down'));
    const down = renderHook(useIntro);
    await waitFor(() => expect(down.result.current).toBe(defaultIntro));
  });
});
