import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight } from 'lucide-react';
import { CONTACT_EMAIL, socials } from '@/content/socials';
import { api } from '@/lib/api';
import NotebookArt from '@/components/home/notebook-art';
import { useDocumentTitle } from '@/lib/use-document-title';
import type { ApiError } from '@/lib/types';

// `website` is a honeypot: visually hidden, so only bots fill it in.
type FormState = { name: string; email: string; message: string; website: string };
const empty: FormState = { name: '', email: '', message: '', website: '' };

// The letter is written on ruled lines: no boxes, the line turns sanguine under the pen.
const LABEL = 'text-sm tracking-wide text-ink/65';
const LINE =
  'w-full border-0 border-b border-sepia/40 bg-transparent px-0 text-lg text-ink outline-none transition-[border-color,box-shadow] focus:border-sanguine focus:shadow-[0_1px_0_var(--color-sanguine)]';
// The message area repeats the rule every line, and the lines scroll with the text.
const INPUT = `${LINE} py-1.5`;
const RULED_AREA =
  'resize-y leading-8 bg-local bg-[length:100%_2rem] bg-[linear-gradient(to_bottom,transparent_calc(2rem-1px),rgb(63_34_12/0.28)_calc(2rem-1px))]';

export default function Contact() {
  const [form, setForm] = useState<FormState>(empty);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDocumentTitle('Contact');

  const update = (field: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.email.trim() || form.message.trim().length < 10) {
      setError(
        'Please fill in all fields. Message must be at least 10 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.contact.send(form);
      toast.success("Thanks — message received. I'll reply to your email.");
      setForm(empty);
    } catch (err) {
      const { message, status } = err as ApiError;
      // 429 already says when to retry.
      toast.error(
        status === 429
          ? message
          : `${message ?? 'Something went wrong.'} Try again or email me at ${CONTACT_EMAIL}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative mx-auto flex max-w-2xl flex-col lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,42rem)_1fr] lg:gap-12">
      {/* Beside the letter on wide screens; on narrow ones a small vignette under the title (below). Never inside the form. */}
      <NotebookArt stage="compass" className="order-last mt-24 w-full self-start max-lg:hidden" />
      <div className="min-w-0">
        <h1 className="font-display text-6xl font-bold leading-[0.9] text-ink after:mt-2 after:block after:h-[3px] after:w-24 after:rounded-full after:bg-sanguine/75 md:text-7xl">
          Say hello
        </h1>
        <p className="mt-3 text-ink/70">I'll get back within 24h.</p>
        {/* Every page on a phone: the title first, then its drawing, small. */}
        <NotebookArt stage="compass" className="mx-auto mt-6 w-28 lg:hidden" />

        <form onSubmit={onSubmit} className="mt-10 flex flex-col gap-7">
          <div className="flex flex-col gap-1">
            <label htmlFor="name" className={LABEL}>
              Name
            </label>
            <input id="name" value={form.name} onChange={update('name')} autoComplete="name" className={INPUT} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className={LABEL}>
              Email
            </label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
              className={INPUT}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="message" className={LABEL}>
              Message
            </label>
            <textarea
              id="message"
              value={form.message}
              onChange={update('message')}
              rows={6}
              className={`${LINE} ${RULED_AREA}`}
            />
          </div>

          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={update('website')}
            />
          </div>

          {error && <p role="alert" className="text-sanguine">{error}</p>}

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-sm border border-ink/70 px-5 py-2 text-lg text-ink transition-colors hover:border-sanguine hover:text-sanguine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguine disabled:opacity-60"
            >
              {submitting ? 'Sending…' : 'Send message'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </form>

        <hr className="my-10 border-0 border-t border-dashed border-sepia/30" />

        <p className="text-ink/70">Or reach me at</p>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          {socials.map(({ label, handle, href, Icon }) => (
            <li key={label}>
              <a
                href={href}
                // Profiles open in a new tab; mailto hands off to the mail app.
                {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
                aria-label={`${label}: ${handle}`}
                className="inline-flex items-center gap-1.5 text-ink transition-colors hover:text-sanguine"
              >
                <Icon className="h-4 w-4" />
                {handle}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
