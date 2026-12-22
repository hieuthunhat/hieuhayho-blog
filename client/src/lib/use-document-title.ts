import { useEffect } from 'react';

const SITE = 'hieu.dev';

/**
 * Names the browser tab after the page ("Writing — hieu.dev") and gives the site name back
 * when the page closes. `noindex` marks a missing page: the SPA answers every URL, so search
 * engines are told not to keep it while it is on screen.
 */
export function useDocumentTitle(title: string, { noindex = false }: { noindex?: boolean } = {}) {
  useEffect(() => {
    document.title = `${title} — ${SITE}`;
    return () => {
      document.title = SITE;
    };
  }, [title]);

  useEffect(() => {
    if (!noindex) return;
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [noindex]);
}
