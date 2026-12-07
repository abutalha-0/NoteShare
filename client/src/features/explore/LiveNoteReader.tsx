import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { NoteComment, NoteDetail } from '../../../../contracts/api';
import { useAuth } from '../auth/AuthProvider';
import { notesApi } from './api';
import { usePrototypeModal } from '../../app/ModalContext';

export function LiveNoteReader({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged?: (note: NoteDetail) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState<NoteDetail | null>(null);
  const [comments, setComments] = useState<NoteComment[]>([]);
  const [tab, setTab] = useState<'pdf' | 'discussion'>('pdf');
  const [pdfUrl, setPdfUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { signedIn } = useAuth();
  const { openReport } = usePrototypeModal();
  const navigate = useNavigate();
  useEffect(() => { const element = dialog.current; if (element && !element.open) element.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  useEffect(() => {
    let active = true;
    setNote(null); setComments([]); setError(''); setPdfUrl('');
    Promise.all([notesApi.detail(id), notesApi.comments(id), notesApi.pdf(id)]).then(([detail, page, blob]) => {
      if (!active) return;
      setNote(detail); setComments(page.results); setPdfUrl(URL.createObjectURL(blob));
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load note.'); });
    return () => { active = false; };
  }, [id]);
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);
  function requireAccount() {
    if (signedIn) return true;
    window.dispatchEvent(new Event('fieldnotes:sign-in-requested'));
    return false;
  }
  async function updateEngagement(kind: 'like' | 'save') {
    if (!note || !requireAccount() || busy) return;
    setBusy(true); setError('');
    try {
      const updated = kind === 'like' ? await notesApi.like(id, note.liked) : await notesApi.save(id, note.saved);
      const next = { ...note, ...updated };
      setNote(next); onChanged?.(next);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update note.'); }
    finally { setBusy(false); }
  }
  async function postComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requireAccount() || busy) return;
    const input = event.currentTarget.elements.namedItem('comment') as HTMLTextAreaElement;
    const body = input.value.trim(); if (!body) return;
    setBusy(true); setError('');
    try { const comment = await notesApi.comment(id, { body }); setComments(current => [...current, comment]); input.value = ''; }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to post comment.'); }
    finally { setBusy(false); }
  }
  const initials = note?.publisher.display_name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase() ?? '';
  const filename = note?.pdf?.filename ?? 'note.pdf';
  return <dialog ref={dialog} className={`note-reader${tab === 'discussion' ? ' show-non-pdf' : ''}`} aria-labelledby="readerTitle" onClose={onClose} onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}><div className="reader-window"><div className="reader-bar"><span><span aria-hidden="true">✳</span> FIELDNOTES / NOTE</span><button type="button" aria-label="Close note" onClick={() => dialog.current?.close()}>×</button></div>{!note ? <div className="reader-info"><p role={error ? 'alert' : 'status'}>{error || 'Loading note…'}</p></div> : <><div className="reader-info"><div className="reader-copy"><div className="reader-copy-topline"><span className="reader-kicker">FROM THE STUDY LIBRARY <b>/</b> {note.course?.code ?? note.subject.name}</span><span className="reader-folio">FILE {note.id.slice(0, 8).toUpperCase()}</span></div><h2 id="readerTitle">{note.title}</h2><p className="reader-summary">{note.short_description}</p>{(note.detail_description || note.resources.length > 0) && <div className="reader-extra">{note.detail_description && <div className="reader-detail"><span>IN THIS NOTE</span><p>{note.detail_description}</p></div>}{note.resources.map(resource => <div className="reader-meta" key={resource.id}><span>RELATED RESOURCE</span><a href={resource.url} target="_blank" rel="noopener noreferrer">{resource.label} <span aria-hidden="true">↗</span></a></div>)}</div>}</div><aside className="reader-side" aria-label="Note details and actions"><div className="reader-side-block reader-side-block--publisher"><span className="reader-side-label">PUBLISHED BY</span><button className="reader-publisher" type="button" aria-label={`View profile of ${note.publisher.display_name}`} onClick={() => { dialog.current?.close(); navigate(`/profile/${note.publisher.id}`); }}><span className="publisher-avatar" aria-hidden="true">{initials}<i>✳</i></span><span className="reader-publisher-text"><strong>{note.publisher.display_name}</strong><small>View profile ↗</small></span></button></div><div className="reader-side-block reader-side-block--file"><div className="reader-side-head"><span>NOTE FILE</span><strong>{note.id.slice(0, 8).toUpperCase()}</strong></div><span className="reader-side-label">FILED UNDER</span><div className="reader-tags"><abbr className="note-tag">{note.department.code}</abbr><abbr className="note-tag">{note.university.code}</abbr></div></div><div className="reader-side-actions"><button className={`reader-save${note.saved ? ' is-saved' : ''}`} type="button" aria-pressed={note.saved} disabled={busy} onClick={() => void updateEngagement('save')}><svg viewBox="0 0 30 34" aria-hidden="true"><path d="M5 3h20v27l-10-8L5 30zM10 9h10m-10 5h6" /></svg><span>{note.saved ? 'Saved' : 'Save note'}</span></button><button className={`reader-like${note.liked ? ' is-liked' : ''}`} type="button" aria-pressed={note.liked} disabled={busy} onClick={() => void updateEngagement('like')}><span aria-hidden="true">♥</span><span className="reader-like-label">{note.liked ? 'Liked' : 'Like'} · {note.like_count}</span></button><button className="reader-report" type="button" onClick={() => { if (!requireAccount()) return; dialog.current?.close(); openReport(note.id, note.title); }}>Report note ↗</button></div></aside></div>{error && <p role="alert" className="auth-error">{error}</p>}<div className="reader-document-bar"><div className="reader-view-tabs" role="tablist" aria-label="Note content"><button className={`reader-view-tab${tab === 'pdf' ? ' is-active' : ''}`} type="button" role="tab" aria-selected={tab === 'pdf'} onClick={() => setTab('pdf')}>Read PDF</button><button className={`reader-view-tab${tab === 'discussion' ? ' is-active' : ''}`} type="button" role="tab" aria-selected={tab === 'discussion'} onClick={() => setTab('discussion')}>Discussion <span>{comments.length}</span></button></div><div className="reader-document-actions"><a href={pdfUrl || undefined} target="_blank" rel="noopener">Open PDF ↗</a><a className="reader-download" href={pdfUrl || undefined} download={filename}>Download PDF ↓</a></div></div><div className="reader-pdf" role="tabpanel" hidden={tab !== 'pdf'}>{pdfUrl && <iframe src={`${pdfUrl}#view=FitH`} title={`PDF preview of ${note.title}`} />}</div><section className="reader-discussion" role="tabpanel" hidden={tab !== 'discussion'}><div className="discussion-inner"><div className="discussion-heading"><h3>Discussion <span>{comments.length}</span></h3></div>{comments.length ? <div className="discussion-posts">{comments.map(comment => <article className="discussion-post" key={comment.id}><div className="discussion-post-head"><span className="discussion-avatar" aria-hidden="true">{comment.author?.display_name.split(' ').map(part => part[0]).join('') ?? '—'}</span><strong>{comment.author?.display_name ?? 'Unavailable'}</strong><span className="discussion-post-time">{new Date(comment.created_at).toLocaleDateString()}</span></div><p>{comment.body ?? 'Comment unavailable.'}</p></article>)}</div> : <p className="discussion-empty">No comments yet. Start the conversation.</p>}<form className="discussion-compose" onSubmit={event => void postComment(event)}><label htmlFor="readerComment">Add a comment</label><textarea id="readerComment" name="comment" rows={3} placeholder="Ask a question or add a helpful note..." /><div className="discussion-compose-bottom"><button type="submit" disabled={busy}>Post comment ↗</button></div></form></div></section></>}</div></dialog>;
}
