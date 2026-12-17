import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const REFRESH_EVENT = 'unread-messages:refresh';
const POLL_MS = 60_000;

/** Ask every unread badge to refetch, e.g. after the inbox marks a message read. */
export function refreshUnreadMessages(): void {
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

/** Unread contact messages for the admin; polls while the tab is visible. 0 when disabled. */
export function useUnreadMessages(enabled: boolean): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setCount(0);
      return;
    }
    let cancelled = false;
    const load = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const r = await api.admin.messages.unreadCount();
        if (!cancelled) setCount(r.count);
      } catch {
        // Keep the last known count; the next poll retries.
      }
    };
    void load();
    const timer = window.setInterval(load, POLL_MS);
    window.addEventListener(REFRESH_EVENT, load);
    window.addEventListener('focus', load);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener(REFRESH_EVENT, load);
      window.removeEventListener('focus', load);
    };
  }, [enabled]);

  return count;
}
