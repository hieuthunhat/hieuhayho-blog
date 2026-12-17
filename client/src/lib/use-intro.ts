import { useEffect, useState } from 'react';
import { defaultIntro } from '@/content/default-intro';
import { api } from '@/lib/api';
import type { IntroInput } from '@/lib/types';

export function useIntro(): IntroInput | null {
  const [intro, setIntro] = useState<IntroInput | null>(null);

  useEffect(() => {
    let cancel = false;
    api.intro
      .get()
      .then((saved) => !cancel && setIntro(saved ?? defaultIntro))
      .catch(() => !cancel && setIntro(defaultIntro));
    return () => {
      cancel = true;
    };
  }, []);

  return intro;
}
