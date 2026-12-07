import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from './api';
import { useAuth } from './AuthProvider';

export type Mode = 'login' | 'register' | 'verify' | 'request-reset' | 'confirm-reset';

export function AuthDialog({ onClose, onLinkComplete, initialMode = 'login', initialToken = '' }: { onClose: () => void; onLinkComplete?: () => void; initialMode?: Mode; initialToken?: string }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { login, logout, signedIn, account } = useAuth();
  if (signedIn) return <div className="modal-layer" role="presentation"><div className="modal-backdrop" onClick={onClose} /><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">×</button><span className="section-kicker">FIELDNOTES / ACCOUNT</span><h2 id="modalTitle">Your account.</h2><p>{account?.email}</p><div className="modal-actions"><button className="action-button secondary" type="button" onClick={onClose}>CLOSE</button><button className="action-button" type="button" onClick={async () => { await logout(); onClose(); }}>SIGN OUT</button></div></div></div>;
  const titles: Record<Mode, string> = { login: 'Sign in.', register: 'Create an account.', verify: 'Verify your email.', 'request-reset': 'Reset your password.', 'confirm-reset': 'Choose a new password.' };
  const descriptions: Record<Mode, string> = { login: 'Sign in to your Fieldnotes account.', register: 'Create your account, then verify your email.', verify: 'Enter the verification token sent to your email.', 'request-reset': 'We will send a reset token to your email.', 'confirm-reset': 'Enter the reset token and a new password.' };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage(''); setBusy(true);
    const data = new FormData(event.currentTarget);
    const submittedEmail = String(data.get('email') ?? email).trim();
    const password = String(data.get('password') ?? '');
    const token = String(data.get('token') ?? '').trim();
    try {
      if (mode === 'login') { await login({ email: submittedEmail, password }); onClose(); }
      else if (mode === 'register') { await authApi.register({ email: submittedEmail, password }); setEmail(submittedEmail); setMode('verify'); setMessage('Check your email for a verification token.'); }
      else if (mode === 'verify') { await authApi.verifyEmail(token); onLinkComplete?.(); navigate('/', { replace: true }); setMode('login'); setMessage('Email verified. You can now sign in.'); }
      else if (mode === 'request-reset') { await authApi.requestPasswordReset(submittedEmail); setEmail(submittedEmail); setMode('confirm-reset'); setMessage('If the account exists, a reset token has been sent.'); }
      else { await authApi.confirmPasswordReset(token, password); onLinkComplete?.(); navigate('/', { replace: true }); setMode('login'); setMessage('Password updated. You can now sign in.'); }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Request failed. Please try again.'); }
    finally { setBusy(false); }
  }
  function switchMode(next: Mode) { setMode(next); setMessage(''); setError(''); }
  return <div className="modal-layer" role="presentation"><div className="modal-backdrop" onClick={onClose} /><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">×</button><div><span className="section-kicker">FIELDNOTES / ACCOUNT</span><h2 id="modalTitle">{titles[mode]}</h2><p>{descriptions[mode]}</p><form onSubmit={submit}>{(mode === 'login' || mode === 'register' || mode === 'request-reset') && <div className="form-field"><label htmlFor="authEmail">Email</label><input id="authEmail" name="email" type="email" autoComplete="email" required defaultValue={email} /></div>}{(mode === 'verify' || mode === 'confirm-reset') && <div className="form-field"><label htmlFor="authToken">Token</label><input id="authToken" name="token" required autoComplete="one-time-code" defaultValue={initialToken} /></div>}{(mode === 'login' || mode === 'register' || mode === 'confirm-reset') && <div className="form-field"><label htmlFor="authPassword">Password</label><input id="authPassword" name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? undefined : 12} required /></div>}{message && <p role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button className="action-button secondary" type="button" onClick={onClose}>CANCEL</button><button className="action-button" type="submit" disabled={busy}>{busy ? 'PLEASE WAIT…' : mode === 'login' ? 'SIGN IN' : mode === 'register' ? 'CREATE ACCOUNT' : mode === 'verify' ? 'VERIFY EMAIL' : mode === 'request-reset' ? 'SEND RESET TOKEN' : 'UPDATE PASSWORD'}</button></div></form><div className="auth-links">{mode === 'login' ? <><button type="button" onClick={() => switchMode('register')}>Create account</button><button type="button" onClick={() => switchMode('request-reset')}>Forgot password?</button></> : <><button type="button" onClick={() => switchMode('login')}>Back to sign in</button>{mode === 'verify' && <button type="button" onClick={async () => { try { await authApi.resendVerification(email); setMessage('If the account exists, a new token has been sent.'); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Request failed.'); } }}>Resend token</button>}</>}</div></div></div></div>;
}
