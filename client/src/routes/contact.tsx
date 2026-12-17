import { useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ArrowRight, GitBranch, Mail, Send } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiError } from '@/lib/types';

// `website` is a honeypot: visually hidden, so only bots fill it in.
type FormState = { name: string; email: string; message: string; website: string };
const empty: FormState = { name: '', email: '', message: '', website: '' };

export default function Contact() {
  const [form, setForm] = useState<FormState>(empty);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      toast.error(status === 429 ? message : `${message ?? 'Something went wrong.'} Try again or email me directly.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto max-w-2xl">
      <CardContent className="p-8">
        <h1 className="text-2xl font-medium text-blue-950">say hello</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          I'll get back within 24h. Booking from June 2026.
        </p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium text-blue-950">
              name
            </label>
            <Input
              id="name"
              value={form.name}
              onChange={update('name')}
              autoComplete="name"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-blue-950">
              email
            </label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="message" className="text-sm font-medium text-blue-950">
              message
            </label>
            <Textarea
              id="message"
              value={form.message}
              onChange={update('message')}
              rows={6}
            />
          </div>

          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website">website</label>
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

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'sending…' : 'send message'}
              {!submitting && <ArrowRight className="ml-1.5 h-4 w-4" />}
            </Button>
          </div>
        </form>

        <Separator className="my-6" />

        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">Or reach me at</p>
          <Button asChild variant="outline" size="icon" aria-label="send mail">
            <a href="mailto:hi@hieu.dev">
              <Mail className="h-4 w-4" />
            </a>
          </Button>
          <Button asChild variant="outline" size="icon" aria-label="github profile">
            <a href="https://github.com/" target="_blank" rel="noreferrer">
              <GitBranch className="h-4 w-4" />
            </a>
          </Button>
          <Button asChild variant="outline" size="icon" aria-label="twitter profile">
            <a href="https://twitter.com/" target="_blank" rel="noreferrer">
              <Send className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
