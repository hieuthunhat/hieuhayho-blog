import { useEffect, useState } from 'react';
import Hero from '@/components/home/hero';
import Stats from '@/components/home/stats';
import { Skeleton } from '@/components/ui/skeleton';
import { defaultIntro } from '@/content/default-intro';
import { api } from '@/lib/api';
import type { IntroInput } from '@/lib/types';

/** Home intro: the copy saved in /admin/intro, or the bundled default. */
export default function Intro() {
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

  if (!intro) {
    return (
      <div aria-hidden className="mb-6 space-y-4">
        <Skeleton className="h-72" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      </div>
    );
  }
  return (
    <>
      <Hero intro={intro} />
      <Stats stats={intro.stats} />
    </>
  );
}
