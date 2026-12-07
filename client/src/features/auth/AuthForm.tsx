import { useState, type FormEvent } from 'react';

import { authApi } from './api';
import { useAuth } from './AuthProvider';

type Mode = 'login' | 'register';

export function AuthForm() {
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();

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
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to continue. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-form">
    <h1>{mode === 'login' ? 'Sign in.' : 'Sign up.'}</h1>
    <form key={mode} onSubmit={event => void submit(event)}>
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
      <button className="action-button auth-submit" type="submit" disabled={busy}>
        {busy ? 'PLEASE WAIT…' : mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
      </button>
    </form>
    <div className="auth-links">
      <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
        {mode === 'login' ? 'Sign up' : 'Sign in'}
      </button>
    </div>
  </div>;
}
