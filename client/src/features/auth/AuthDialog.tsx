import { useState, type FormEvent } from 'react';

import { authApi } from './api';
import { useAuth } from './AuthProvider';

type Mode = 'login' | 'register';

export function AuthDialog({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login, logout, signedIn, account } = useAuth();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    try {
      if (mode === 'register') {
        await authApi.register({
          display_name: String(data.get('display_name') ?? '').trim(),
          email,
          password,
        });
      }
      await login({ email, password });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to continue. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (signedIn) {
    return <div className="modal-layer" role="presentation">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
        <span className="section-kicker">FIELDNOTES / ACCOUNT</span>
        <h2 id="modalTitle">Your account.</h2>
        <p>{account?.email}</p>
        <div className="modal-actions">
          <button className="action-button secondary" type="button" onClick={onClose}>CLOSE</button>
          <button className="action-button" type="button" onClick={() => void logout().catch(() => undefined).finally(onClose)}>SIGN OUT</button>
        </div>
      </div>
    </div>;
  }

  return <div className="modal-layer" role="presentation">
    <div className="modal-backdrop" onClick={onClose} />
    <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <button className="modal-close" type="button" aria-label="Close dialog" onClick={onClose}>×</button>
      <div>
        <span className="section-kicker">FIELDNOTES / ACCOUNT</span>
        <h2 id="modalTitle">{mode === 'login' ? 'Sign in.' : 'Create an account.'}</h2>
        <p>{mode === 'login' ? 'Sign in to your Fieldnotes account.' : 'Enter your name, email, and password to join Fieldnotes.'}</p>
        <form onSubmit={event => void submit(event)}>
          {mode === 'register' && <div className="form-field">
            <label htmlFor="authName">Name</label>
            <input id="authName" name="display_name" type="text" autoComplete="name" maxLength={80} required />
          </div>}
          <div className="form-field">
            <label htmlFor="authEmail">Email</label>
            <input id="authEmail" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="form-field">
            <label htmlFor="authPassword">Password</label>
            <input id="authPassword" name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 12 : undefined} required />
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="action-button secondary" type="button" onClick={onClose}>CANCEL</button>
            <button className="action-button" type="submit" disabled={busy}>{busy ? 'PLEASE WAIT…' : mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}</button>
          </div>
        </form>
        <div className="auth-links">
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? 'Create account' : 'Back to sign in'}
          </button>
        </div>
      </div>
    </div>
  </div>;
}
