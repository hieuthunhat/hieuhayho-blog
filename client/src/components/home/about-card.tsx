import type { Ref } from 'react';
import type { IntroInput } from '@/lib/types';

export type AboutCardProps = {
  intro: IntroInput;
  active: number;
  onSelect: (i: number) => void;
  railProgress: number;
  revealProgress: number;
  photoRef?: Ref<HTMLDivElement>;
};

export default function AboutCard({ intro, active, photoRef }: AboutCardProps): JSX.Element {
  const slide = intro.slides[active];
  return (
    <div data-about-card>
      <div ref={photoRef} />
      <p>{slide?.label}</p>
      <p>{slide?.body}</p>
    </div>
  );
}
