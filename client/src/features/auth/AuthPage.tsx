import { AuthForm } from './AuthForm';

export function AuthPage() {
  return <div className="auth-page">
    <main className="auth-page-card">
      <div className="auth-page-brand"><span className="brand-mark">f<span>✳</span></span><span className="brand-name">fieldnotes</span></div>
      <AuthForm />
    </main>
  </div>;
}
