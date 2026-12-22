import { useEffect, useState } from 'react';
import { defaultIntro } from '@/content/default-intro';
import { api } from '@/lib/api';
import type { IntroInput } from '@/lib/types';

// One request per page load, shared by every section that reads the intro; once it has
// answered, a return to home renders the intro on its first frame instead of growing into it.
let pending: Promise<IntroInput> | null = null;
let loaded: IntroInput | null = null;

/** Begin a fresh cache: in tests, and after the admin saves a new intro. */
export function resetIntroCache(): void {
  pending = null;
  loaded = null;
}

export function useIntro(): IntroInput | null {
  const [intro, setIntro] = useState<IntroInput | null>(loaded);

  useEffect(() => {
    let cancel = false;
    pending ??= api.intro
      .get()
      .then((saved) => saved ?? defaultIntro)
      .catch(() => defaultIntro)
      .then((value) => (loaded = value));
    pending.then((value) => !cancel && setIntro(value));
    return () => {
      cancel = true;
    };
  }, []);

  return intro;
}
