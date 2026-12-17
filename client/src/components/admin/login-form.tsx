import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-provider';
import { getGoogleClientId, loadGoogleIdentity } from '@/lib/google-identity';

export type LoginFormProps = {
  onSuccess: () => void;
};

export default function LoginForm({ onSuccess }: LoginFormProps) {
  const { login, devLogin } = useAuth();
  const clientId = getGoogleClientId();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Google keeps the callback from initialize(); route it through a ref so it
  // always sees the latest props without re-initialising the button.
  const handlers = useRef({ login, onSuccess });
  handlers.current = { login, onSuccess };

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGoogleIdentity()
      .then((gis) => {
        if (cancelled || !buttonRef.current) return;
        gis.initialize({
          client_id: clientId,
          cancel_on_tap_outside: true,
          callback: async ({ credential }) => {
            setSubmitting(true);
            setError(null);
            try {
              await handlers.current.login(credential);
              handlers.current.onSuccess();
            } catch (err) {
              setError((err as { message?: string }).message ?? 'Login failed');
            } finally {
              setSubmitting(false);
            }
          },
        });
        gis.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'pill',
          logo_alignment: 'left',
        });
      })
      .catch(() => {
        if (!cancelled) setError('Could not load Google Sign-In. Check your connection and reload.');
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const signInForDev = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await devLogin();
      onSuccess();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Local sign-in failed — is the API on the emulator?');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto max-w-md">
      <CardContent className="p-8">
        <h1 className="text-2xl font-medium text-blue-950">admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">sign in with Google to author posts</p>
        <div className="mt-6 flex flex-col items-start gap-4">
          {clientId ? (
            <div ref={buttonRef} aria-busy={submitting} />
          ) : (
            <p className={import.meta.env.DEV ? 'text-sm text-muted-foreground' : 'text-sm text-destructive'}>
              Google Sign-In is not configured: set VITE_GOOGLE_CLIENT_ID and rebuild.
            </p>
          )}
          {/* Vite drops this branch from production builds; the API also refuses it off the emulator. */}
          {import.meta.env.DEV && (
            <Button variant="outline" onClick={signInForDev} disabled={submitting}>
              sign in (local dev)
            </Button>
          )}
          {submitting && <p className="text-sm text-muted-foreground">signing in…</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
