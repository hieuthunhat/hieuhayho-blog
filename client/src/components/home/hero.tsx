import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles } from 'lucide-react';
import IntroSlides, { SideArrow, SlideImages } from '@/components/home/intro-slides';
import { cn } from '@/lib/utils';
import type { IntroInput } from '@/lib/types';

export default function Hero({ intro }: { intro: Pick<IntroInput, 'badge' | 'heading' | 'slides'> }) {
  const { slides } = intro;
  const [active, setActive] = useState(0);
  const last = slides.length - 1;
  const select = (i: number) => setActive(Math.max(0, Math.min(last, i)));
  const hasImages = slides.some((s) => s.image);

  // overflow-visible: the slide arrows sit on the card's side borders.
  return (
    <Card className="relative mb-6 overflow-visible">
      <CardContent
        className={cn(
          'grid gap-8 px-6 py-10',
          // Text left, the slide photo runs the card's full height on the right.
          hasImages && 'md:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)] md:gap-10'
        )}
      >
        <div className="flex min-w-0 flex-col">
          {intro.badge && (
            <Badge variant="secondary" className="mb-4 self-start">
              <Sparkles className="mr-1.5 h-3 w-3" />
              {intro.badge}
            </Badge>
          )}
          <h1 className="mb-4 max-w-xl text-4xl font-medium leading-tight text-blue-950">{intro.heading}</h1>
          <IntroSlides slides={slides} active={active} onSelect={select} />
          <div className="mt-auto flex gap-2.5">
            <Button asChild>
              <a href="#work">
                view work
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </a>
            </Button>
            <Button asChild variant="outline">
              <Link to="/blogs">read the blog</Link>
            </Button>
          </div>
        </div>
        {hasImages && (
          <SlideImages slides={slides} active={active} className="order-first aspect-[3/2] md:order-none md:aspect-auto" />
        )}
      </CardContent>
      {last > 0 && (
        <>
          <SideArrow side="left" disabled={active === 0} onClick={() => select(active - 1)} />
          <SideArrow side="right" disabled={active === last} onClick={() => select(active + 1)} />
        </>
      )}
    </Card>
  );
}
