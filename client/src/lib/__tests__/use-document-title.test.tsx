import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useDocumentTitle } from '@/lib/use-document-title';

function Page({ title, noindex }: { title: string; noindex?: boolean }) {
  useDocumentTitle(title, { noindex });
  return null;
}

const robots = () => document.head.querySelector('meta[name="robots"]');

afterEach(() => {
  document.title = 'hieu.dev';
});

describe('useDocumentTitle', () => {
  it('names the tab after the page and gives the site name back when the page closes', () => {
    document.title = 'hieu.dev';
    const { rerender, unmount } = render(<Page title="Writing" />);
    expect(document.title).toBe('Writing — hieu.dev');
    rerender(<Page title="Contact" />);
    expect(document.title).toBe('Contact — hieu.dev');
    unmount();
    expect(document.title).toBe('hieu.dev');
  });

  it('asks search engines not to index a missing page, only while it is open', () => {
    const { unmount } = render(<Page title="Page not found" noindex />);
    expect(robots()).toHaveAttribute('content', 'noindex');
    unmount();
    expect(robots()).toBeNull();
  });

  it('leaves robots alone on a real page', () => {
    render(<Page title="Writing" />);
    expect(robots()).toBeNull();
  });
});
