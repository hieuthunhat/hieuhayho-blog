import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';
import { PostListSkeleton, StateMessage } from '@/components/admin/admin-states';
import { MarkdownContent } from '@/components/blog/markdown-content';
import { api } from '@/lib/api';
import { refreshUnreadMessages } from '@/lib/use-unread-messages';
import type { ContactMessage } from '@/lib/types';
import { cn } from '@/lib/utils';

// Tiptap is heavy: load the editor only when a reply box is shown.
const RichTextEditor = lazy(() => import('@/components/admin/rich-text-editor'));

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const errorMessage = (e: unknown, fallback: string) =>
  (e as { message?: string }).message ?? fallback;

/** Opens the admin's own mail app with the reply pre-addressed and the message quoted. */
function mailtoReply(m: ContactMessage): string {
  const quoted = m.message
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
  const body = `\n\nOn ${formatWhen(m.createdAt)}, ${m.name} wrote:\n${quoted}`;
  return `mailto:${m.email}?subject=${encodeURIComponent('Re: your message on hieu.dev')}&body=${encodeURIComponent(body)}`;
}

export default function AdminMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const detailRef = useRef<HTMLDivElement>(null);

  const selected = messages.find((m) => m.id === selectedId) ?? null;
  const unread = messages.filter((m) => m.status === 'new').length;

  const replace = (next: ContactMessage) =>
    setMessages((prev) => prev.map((m) => (m.id === next.id ? next : m)));

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const inbox = await api.admin.messages.list();
      setMessages(inbox.messages);
      setEmailConfigured(inbox.emailConfigured);
    } catch (e) {
      setError(errorMessage(e, 'Failed to load messages'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const setStatus = async (m: ContactMessage, status: 'new' | 'read') => {
    try {
      replace(await api.admin.messages.setStatus(m.id, status));
      refreshUnreadMessages();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not update the message'));
    }
  };

  const open = (m: ContactMessage) => {
    setSelectedId(m.id);
    setDraft('');
    if (m.status === 'new') void setStatus(m, 'read');
    // Single-column layout: the detail sits below the list, so bring it into view.
    if (window.matchMedia?.('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView?.({ block: 'start' }));
    }
  };

  const onSend = async () => {
    if (!selected || !draft.trim()) return;
    setSending(true);
    try {
      replace(await api.admin.messages.reply(selected.id, draft));
      setDraft('');
      toast.success(`Reply sent to ${selected.email}`);
      refreshUnreadMessages();
    } catch (e) {
      toast.error(errorMessage(e, 'Reply failed'));
    } finally {
      setSending(false);
    }
  };

  const onDelete = async (m: ContactMessage) => {
    if (!window.confirm(`Delete the message from ${m.name}? This is permanent.`)) return;
    try {
      await api.admin.messages.delete(m.id);
      setMessages((prev) => prev.filter((x) => x.id !== m.id));
      setSelectedId(null);
      refreshUnreadMessages();
      toast.success('Message deleted');
    } catch (e) {
      toast.error(errorMessage(e, 'Delete failed'));
    }
  };

  return (
    <div>
      <PageHeader
        title="messages"
        subtitle={
          loading
            ? 'from the contact form'
            : `from the contact form · ${messages.length} total, ${unread} unread`
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/admin">posts</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin/projects">projects</Link>
            </Button>
          </>
        }
      />

      {loading ? (
        <PostListSkeleton />
      ) : error !== null ? (
        <StateMessage
          title="Couldn't load messages"
          body={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      ) : messages.length === 0 ? (
        <StateMessage
          title="No messages yet"
          body="Messages sent from the contact page show up here."
          action={
            <Button asChild variant="outline">
              <Link to="/contact">open the contact page</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <Card className="self-start">
            <CardContent className="p-0">
              <ul className="divide-y" aria-label="messages">
                {messages.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => open(m)}
                      aria-current={m.id === selectedId ? 'true' : undefined}
                      className={cn(
                        'flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-blue-50/60',
                        m.id === selectedId && 'bg-blue-50'
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {m.status === 'new' && (
                          <span
                            className="size-2 shrink-0 rounded-full bg-primary"
                            aria-label="unread"
                          />
                        )}
                        <span
                          className={cn(
                            'min-w-0 flex-1 truncate text-sm text-blue-950',
                            m.status === 'new' ? 'font-semibold' : 'font-medium'
                          )}
                        >
                          {m.name}
                        </span>
                        {m.status === 'replied' && <Badge variant="secondary">replied</Badge>}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">{m.message}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatWhen(m.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {selected ? (
            <div ref={detailRef} className="scroll-mt-20">
              <Card>
                <CardContent className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="text-lg font-medium text-blue-950">{selected.name}</h2>
                      <p className="text-sm text-muted-foreground">
                        <a className="hover:text-blue-700" href={`mailto:${selected.email}`}>
                          {selected.email}
                        </a>{' '}
                        · {formatWhen(selected.createdAt)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {selected.status !== 'new' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setStatus(selected, 'new')}
                        >
                          mark unread
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => onDelete(selected)}>
                        delete
                      </Button>
                    </div>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-blue-950">
                    {selected.message}
                  </p>

                  {selected.replies.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium text-blue-950">your replies</h3>
                      {selected.replies.map((r) => (
                        <div
                          key={r.sentAt}
                          className="rounded-md border-l-2 border-primary bg-blue-50/50 px-4 py-3"
                        >
                          <p className="mb-1 text-xs text-muted-foreground">
                            sent {formatWhen(r.sentAt)}
                          </p>
                          <MarkdownContent content={r.body} className="prose-sm" />
                        </div>
                      ))}
                    </div>
                  )}

                  {emailConfigured ? (
                    <div className="space-y-3">
                      <p className="text-sm font-medium text-blue-950">reply to {selected.email}</p>
                      <div className="rounded-lg border border-slate-200 bg-white focus-within:border-blue-300">
                        <Suspense fallback={<div className="h-[260px] rounded-lg bg-muted/40" />}>
                          <RichTextEditor
                            // a fresh, empty editor per message and after each sent reply
                            key={`${selected.id}-${selected.replies.length}`}
                            value=""
                            onChange={setDraft}
                            ariaLabel={`reply to ${selected.email}`}
                            placeholder="Write your reply…"
                            contentClassName="min-h-[200px] px-5 py-4"
                            toolbarClassName="top-16 rounded-t-lg"
                          />
                        </Suspense>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-muted-foreground">
                          Sent as a formatted email, with their message quoted below it.
                        </p>
                        <Button onClick={onSend} disabled={sending || !draft.trim()}>
                          {sending ? 'sending…' : 'send reply'}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-md border border-dashed p-4 text-sm">
                      <p className="text-muted-foreground">
                        Sending from here isn't set up yet. Add <code>GMAIL_USER</code> and{' '}
                        <code>GMAIL_APP_PASSWORD</code> to the server env, or reply from your mail
                        app.
                      </p>
                      <Button asChild variant="outline">
                        <a href={mailtoReply(selected)}>reply in mail app</a>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card className="hidden lg:block">
              <CardContent className="py-24 text-center text-sm text-muted-foreground">
                Select a message to read and reply.
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
