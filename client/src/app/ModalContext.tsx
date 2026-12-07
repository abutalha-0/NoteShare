import { createContext, useContext, useState, type FormEvent, type ReactNode } from 'react';
import type { ReportReason } from '../../../contracts/api';
import { useNoteDemo } from '../features/explore/NoteDemoState';
import { moderationApi } from '../features/moderation/api';

type Modal = { kind: 'upload' } | { kind: 'report'; id: string; title: string } | null;
const Context = createContext<{ openUpload: () => void; openReport: (id: string, title?: string) => void } | null>(null);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { addPublished, addReport } = useNoteDemo();
  function close() { setModal(null); setError(''); }
  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    addPublished({ id: `note-${Date.now()}`, title: String(data.get('title')).trim(), description: String(data.get('description')).trim(), code: String(data.get('course')), category: String(data.get('type')), body: String(data.get('body')).trim(), author: 'Alex Rivera' });
    close();
  }
  async function report(event: FormEvent<HTMLFormElement>, id: string, title: string) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const reason = String(data.get('reason')) as ReportReason;
    setBusy(true); setError('');
    try {
      if (id.startsWith('sample-')) addReport({ id: `flag-${Date.now()}`, title, reason, reports: 1 });
      else await moderationApi.report({ target_type: 'note', target_id: id, reason, details: String(data.get('details')).trim() || null });
      close();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to submit report.'); }
    finally { setBusy(false); }
  }
  return <Context.Provider value={{ openUpload: () => { setError(''); setModal({ kind: 'upload' }); }, openReport: (id, title) => { setError(''); setModal({ kind: 'report', id, title: title ?? id }); } }}>{children}{modal && <div className="modal-layer" role="presentation"><div className="modal-backdrop" onClick={close} /><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><button className="modal-close" type="button" aria-label="Close dialog" onClick={close}>×</button>{modal.kind === 'upload' ? <><span className="section-kicker">CONTRIBUTE TO THE COLLECTION</span><h2 id="modalTitle">Share a note.</h2><p>Add a title, summary, and the note itself. This preview saves it in your browser.</p><form onSubmit={upload}><div className="form-field"><label htmlFor="uploadTitle">Note title</label><input id="uploadTitle" name="title" required maxLength={100} placeholder="e.g. Graph Theory, explained" /></div><div className="form-grid"><div className="form-field"><label htmlFor="uploadCourse">Course</label><select id="uploadCourse" name="course"><option>CS101</option><option>CS302</option><option>MATH201</option><option>CS601</option></select></div><div className="form-field"><label htmlFor="uploadType">Type</label><select id="uploadType" name="type"><option>LECTURE NOTES</option><option>EXAM PREP</option><option>PROBLEM SET</option><option>STUDY GUIDE</option></select></div></div><div className="form-field"><label htmlFor="uploadDescription">Summary</label><textarea id="uploadDescription" name="description" required maxLength={300} placeholder="What will classmates learn?" /></div><div className="form-field"><label htmlFor="uploadBody">Your note</label><textarea id="uploadBody" name="body" required maxLength={5000} placeholder="Write the explanation, examples, or steps here..." /></div><div className="modal-actions"><button className="action-button secondary" type="button" onClick={close}>CANCEL</button><button className="action-button" type="submit">ADD NOTE</button></div></form></> : <><span className="section-kicker">COLLECTION CARE</span><h2 id="modalTitle">Report an issue.</h2><p>Tell the moderator why <strong>{modal.title}</strong> needs a closer look.</p><form onSubmit={event => void report(event, modal.id, modal.title)}><div className="form-field"><label htmlFor="reportReason">Reason</label><select id="reportReason" name="reason"><option value="inaccurate">Inaccurate or misleading information</option><option value="copyright">Copyrighted material or exam key</option><option value="spam">Spam or unrelated content</option></select></div><div className="form-field"><label htmlFor="reportDetails">Details (optional)</label><textarea id="reportDetails" name="details" maxLength={400} placeholder="Add any useful context" /></div>{error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button className="action-button secondary" type="button" onClick={close}>CANCEL</button><button className="action-button" type="submit" disabled={busy}>{busy ? 'SUBMITTING…' : 'SUBMIT REPORT'}</button></div></form></>}</div></div>}</Context.Provider>;
}

export function usePrototypeModal() { const value = useContext(Context); if (!value) throw new Error('ModalProvider missing'); return value; }
