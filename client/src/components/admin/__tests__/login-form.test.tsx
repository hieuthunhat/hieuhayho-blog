import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi, beforeEach } from 'vitest';
import { AuthProvider } from '@/lib/auth-provider';
import AdminLogin from '@/routes/admin/login';

vi.mock('@/lib/api', () => ({
  api: { auth: { me: vi.fn(), google: vi.fn(), dev: vi.fn(), logout: vi.fn() } },
}));

// Fake Google Identity Services: renderButton draws a plain button, and the test
// plays Google by invoking the callback handed to initialize().
let gisCallback: ((r: { credential: string }) => void) | null = null;
const fakeGis = {
  initialize: vi.fn((opts: { callback: (r: { credential: string }) => void }) => {
    gisCallback = opts.callback;
  }),
  renderButton: vi.fn((el: HTMLElement) => {
    el.innerHTML = '<button type="button">Sign in with Google</button>';
  }),
};
let clientId = 'test-client-id';
vi.mock('@/lib/google-identity', () => ({
  getGoogleClientId: () => clientId,
  loadGoogleIdentity: vi.fn(() => Promise.resolve(fakeGis)),
}));

import { api } from '@/lib/api';

function App({ initial = '/admin/login' }: { initial?: string }) {
  return (
    <AuthProvider>
      <MemoryRouter initialEntries={[initial]}>
        <Routes>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<div data-testid="dash">dash</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

async function signInWithGoogle(credential = 'google-id-token') {
  await waitFor(() => expect(gisCallback).not.toBeNull());
  await act(async () => {
    gisCallback!({ credential });
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  gisCallback = null;
  clientId = 'test-client-id';
  (api.auth.me as ReturnType<typeof vi.fn>).mockResolvedValue({ admin: false });
});

describe('<AdminLogin />', () => {
  it('renders the Google sign-in button and no password form', async () => {
    render(<App />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument()
    );
    expect(fakeGis.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'test-client-id' })
    );
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('sends the Google credential and navigates to /admin on success', async () => {
    (api.auth.google as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true });
    render(<App />);
    await signInWithGoogle('cred-123');
    expect(api.auth.google).toHaveBeenCalledWith('cred-123');
    await waitFor(() => expect(screen.getByTestId('dash')).toBeInTheDocument());
  });

  it('shows an inline error when the account is not the admin', async () => {
    (api.auth.google as ReturnType<typeof vi.fn>).mockRejectedValue({
      message: 'This Google account is not allowed to access admin',
      status: 403,
    });
    render(<App />);
    await signInWithGoogle();
    await waitFor(() => expect(screen.getByText(/not allowed/i)).toBeInTheDocument());
    expect(screen.queryByTestId('dash')).not.toBeInTheDocument();
  });

  it('offers a local dev sign-in that goes to /admin (dev builds only)', async () => {
    clientId = '';
    (api.auth.dev as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true });
    render(<App />);
    const btn = await screen.findByRole('button', { name: /sign in \(local dev\)/i });
    await act(async () => {
      btn.click();
    });
    expect(api.auth.dev).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId('dash')).toBeInTheDocument());
  });

  it('explains the missing config when VITE_GOOGLE_CLIENT_ID is not set', async () => {
    clientId = '';
    render(<App />);
    await waitFor(() =>
      expect(screen.getByText(/VITE_GOOGLE_CLIENT_ID/)).toBeInTheDocument()
    );
    expect(fakeGis.initialize).not.toHaveBeenCalled();
  });
});
