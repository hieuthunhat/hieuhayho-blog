import vercel from '../../../vercel.json';

// Vercel's source patterns, enough of them for this file: `:name` is one segment,
// `:name*` any number, `(.*)` anything.
const toRegExp = (source: string) =>
  new RegExp(
    '^' +
      source
        .replace(/:[a-z]+\*/gi, '.*')
        .replace(/:[a-z]+/gi, '[^/]+') +
      '$'
  );

const served = (url: string) => vercel.rewrites.some(({ source }) => toRegExp(source).test(url));

describe('vercel.json rewrites', () => {
  it.each(['/', '/blogs', '/blogs/calm-interfaces', '/contact', '/admin', '/admin/login', '/admin/posts/x/edit', '/api/posts'])(
    'serves the app at %s',
    (url) => expect(served(url)).toBe(true)
  );

  // Anything else falls through to dist/404.html, which Vercel sends with a 404 status.
  it.each(['/nope', '/blogs/a/b', '/contact/x', '/wp-login.php'])('lets %s fall through to a real 404', (url) =>
    expect(served(url)).toBe(false)
  );
});
