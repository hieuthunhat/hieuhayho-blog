import { Link } from 'react-router-dom';
import NotebookArt from '@/components/home/notebook-art';
import { useDocumentTitle } from '@/lib/use-document-title';

/** A notebook page with a labyrinth that leads nowhere, one handwritten line and the way home. */
export default function NotFound() {
  useDocumentTitle('Page not found', { noindex: true });
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center gap-6 text-center">
      {/* Above the line on wide screens; on a phone the line comes first, as on every page, and the labyrinth sits small under it. */}
      <NotebookArt stage="labyrinth" className="w-full max-w-[320px] max-md:order-2 max-md:max-w-[200px]" />
      <h1 className="font-display text-6xl font-bold leading-none text-ink max-md:order-1 md:text-7xl">This page doesn't exist.</h1>
      <Link
        to="/"
        className="max-md:order-3 text-lg text-sanguine underline decoration-sanguine/40 decoration-2 underline-offset-4 transition-colors hover:decoration-sanguine"
      >
        Back home
      </Link>
    </section>
  );
}
