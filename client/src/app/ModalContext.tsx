import { createContext, useContext, useState, type FormEvent, type ReactNode } from 'react';
import type { ReportReason } from '../../../contracts/api';
import { ShareNoteDialog } from '../features/explore/ShareNoteDialog';
import { moderationApi } from '../features/moderation/api';
import { useAuth } from '../features/auth/AuthProvider';

type Modal = { kind: 'upload' } | { kind: 'report'; id: string; title: string } | null;
const Context = createContext<{ openUpload: () => void; openReport: (id: string, title?: string) => void } | null>(null);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { signedIn } = useAuth();
  function close() { setModal(null); setError(''); }
  function requireAccount() { if (signedIn) return true; window.dispatchEvent(new Event('fieldnotes:sign-in-requested')); return false; }
  async function report(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault(); if (!requireAccount()) return;
    const data = new FormData(event.currentTarget);
    const reason = String(data.get('reason')) as ReportReason;
    setBusy(true); setError('');
    try { await moderationApi.report({ target_type: 'note', target_id: id, reason, details: String(data.get('details')).trim() || null }); close(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to submit report.'); }
    finally { setBusy(false); }
  }
  return <Context.Provider value={{ openUpload: () => { if (requireAccount()) { setError(''); setModal({ kind: 'upload' }); } }, openReport: (id, title) => { if (requireAccount()) { setError(''); setModal({ kind: 'report', id, title: title ?? id }); } } }}>{children}{modal && <div className="modal-layer" role="presentation"><div className="modal-backdrop" onClick={close} /><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><button className="modal-close" type="button" aria-label="Close dialog" onClick={close}>×</button>{modal.kind === 'upload' ? <ShareNoteDialog onClose={close} /> : <><span className="section-kicker">COLLECTION CARE</span><h2 id="modalTitle">Report an issue.</h2><p>Tell the moderator why <strong>{modal.title}</strong> needs a closer look.</p><form onSubmit={event => void report(event, modal.id)}><div className="form-field"><label htmlFor="reportReason">Reason</label><select id="reportReason" name="reason"><option value="inaccurate">Inaccurate or misleading information</option><option value="copyright">Copyrighted material or exam key</option><option value="spam">Spam or unrelated content</option></select></div><div className="form-field"><label htmlFor="reportDetails">Details (optional)</label><textarea id="reportDetails" name="details" maxLength={400} placeholder="Add any useful context" /></div>{error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button className="action-button secondary" type="button" onClick={close}>CANCEL</button><button className="action-button" type="submit" disabled={busy}>{busy ? 'SUBMITTING…' : 'SUBMIT REPORT'}</button></div></form></>}</div></div>}</Context.Provider>;
}

export function usePrototypeModal() { const value = useContext(Context); if (!value) throw new Error('ModalProvider missing'); return value; }
