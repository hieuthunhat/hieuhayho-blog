import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function PostRows() {
  return (
    <div aria-hidden="true" className="divide-y rounded-lg border bg-white">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-6 py-4">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="hidden h-8 w-16 sm:block" />
        </div>
      ))}
    </div>
  );
}

export function EditorSkeleton(): JSX.Element {
  return (
    <div role="status" className="flex min-h-[calc(100dvh-4rem)] flex-col bg-white">
      <span className="sr-only">Loading post…</span>
      <div aria-hidden="true" className="sticky top-16 z-30 flex h-13 items-center gap-3 border-b bg-white px-5">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="hidden h-6 w-16 sm:block" />
        <Skeleton className="ml-auto h-8 w-20" />
      </div>
      <div aria-hidden="true" className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2 border-b px-5 py-2">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="size-8" />)}
          </div>
          <div className="mx-auto max-w-3xl space-y-6 px-8 py-10">
            <Skeleton className="mb-10 h-12 w-3/4" />
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className={i === 5 ? 'h-4 w-2/3' : 'h-4 w-full'} />
            ))}
          </div>
        </div>
        <div className="space-y-8 border-t p-6 lg:border-l lg:border-t-0">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminPageSkeleton(): JSX.Element {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="mb-6 flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-9 w-24" />
      </div>
      <PostRows />
    </div>
  );
}

export function PostListSkeleton(): JSX.Element {
  return (
    <div role="status">
      <span className="sr-only">Loading posts…</span>
      <PostRows />
    </div>
  );
}

export function StateMessage({ title, body, action }: { title: string; body?: string; action: ReactNode }): JSX.Element {
  return (
    <div className="space-y-4 px-6 py-24 text-center">
      <h2 className="text-xl font-medium text-blue-950">{title}</h2>
      {body && <p className="text-sm text-muted-foreground">{body}</p>}
      {action}
    </div>
  );
}
