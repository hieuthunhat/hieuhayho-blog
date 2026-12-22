import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

/**
 * An <img> that asks for its picture only once it is within a screen of the viewport.
 * `loading="lazy"` alone is not enough on home: the browser's own distance is 1250 to 8000px,
 * and while the intro lays out, the Work photos sit inside it, so they loaded during the intro.
 */
export default function NearImage({ src, ...props }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (near || !ref.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '100% 0px' }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near]);

  return <img ref={ref} src={near ? src : undefined} loading="lazy" {...props} />;
}
