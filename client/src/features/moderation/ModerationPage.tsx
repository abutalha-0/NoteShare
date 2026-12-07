import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { ModerationCaseDetail } from '../../../../contracts/api';
import { FeaturePage } from '../../shared/ui/FeaturePage';
import { useAuth } from '../auth/AuthProvider';
import { moderationApi } from './api';

export function ModerationPage() {
  const { account, signedIn } = useAuth();
  const { caseId } = useParams();
  const navigate = useNavigate();
  const allowed = !!account?.roles.some(role => role === 'moderator' || role === 'admin');
  const [cases, setCases] = useState<ModerationCaseDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (!allowed) { setCases([]); return; }
    let active = true;
    setLoading(true);
    const request = caseId ? moderationApi.detail(caseId).then(item => [item]) : moderationApi.cases('open').then(page => Promise.all(page.results.map(item => moderationApi.detail(item.id))));
    request.then(details => { if (active) { setCases(details); setError(''); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load review queue.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [allowed, account?.id, caseId]);
  async function act(id: string, kind: 'dismiss' | 'hide_content', explanation: string) {
    setBusy(id); setError('');
    try {
      await moderationApi.action(id, { kind, explanation });
      setCases(current => caseId ? current.map(item => item.id === id ? { ...item, status: 'resolved' } : item) : current.filter(item => item.id !== id));
      window.dispatchEvent(new Event('fieldnotes:moderation-changed'));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to resolve case.'); }
    finally { setBusy(null); }
  }
  return <><FeaturePage eyebrow="MODERATION" title="Review queue" description="Review reported content and decide what to do next." />{caseId && <button className="forum-back" type="button" onClick={() => navigate('/moderation')}>← Review queue</button>}<div className="list-heading" style={{ marginTop: 30 }}><h2>{caseId ? 'Case details' : 'Awaiting review'}</h2><span>{cases.length} ITEM{cases.length === 1 ? '' : 'S'}</span></div>{!signedIn ? <div className="empty-state"><h3>Sign in to review reports.</h3></div> : !allowed ? <div className="empty-state"><h3>Moderator access required.</h3></div> : loading ? <div className="empty-state"><h3>Loading reports…</h3></div> : <>{error && <p role="alert">{error}</p>}{cases.length ? cases.map(item => <article className="queue-item" key={item.id}><span className="note-meta">FLAGGED {item.target_type.replaceAll('_', ' ').toUpperCase()} / {item.report_count} REPORT{item.report_count === 1 ? '' : 'S'}</span><h2>{item.target_label}</h2><p>{item.reports.map(report => report.reason.replaceAll('_', ' ')).join(', ')}</p><p>Status: {item.status}</p>{item.status !== 'resolved' && <form onSubmit={event => { event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const explanation = String(data.get('explanation') ?? '').trim(); const kind = String((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')) as 'dismiss' | 'hide_content'; if (explanation) void act(item.id, kind, explanation); }}><div className="form-field"><label htmlFor={`explanation-${item.id}`}>Decision explanation</label><textarea id={`explanation-${item.id}`} name="explanation" required maxLength={5000} placeholder="Explain your decision" /></div><div className="section-actions"><button className="action-button secondary" type="submit" value="dismiss" disabled={busy === item.id}>DISMISS REPORT</button><button className="action-button" type="submit" value="hide_content" disabled={busy === item.id}>REMOVE CONTENT</button></div></form>}</article>) : <div className="empty-state"><h3>All clear.</h3><p>There are no reports awaiting review.</p></div>}</>}</>;
}
