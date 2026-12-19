import { Link } from 'react-router-dom';
import NotebookArt from '@/components/home/notebook-art';

/** A notebook page with a labyrinth that leads nowhere, one handwritten line and the way home. */
export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center gap-6 text-center">
      <NotebookArt stage="labyrinth" className="w-full max-w-[320px]" />
      <p className="font-display text-6xl font-bold leading-none text-ink md:text-7xl">This page doesn't exist.</p>
      <Link
        to="/"
        className="text-lg text-sanguine underline decoration-sanguine/40 decoration-2 underline-offset-4 transition-colors hover:decoration-sanguine"
      >
        Back home
      </Link>
    </section>
  );
}
