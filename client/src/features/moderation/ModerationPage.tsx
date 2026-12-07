import { FeaturePage } from '../../shared/ui/FeaturePage';
import { useNoteDemo } from '../explore/NoteDemoState';

export function ModerationPage() {
  const { reports, resolveReport } = useNoteDemo();
  return <><FeaturePage eyebrow="MODERATION" title="Review queue" description="Review reported content and decide what to do next." /><div className="list-heading" style={{ marginTop: 30 }}><h2>Awaiting review</h2><span>{reports.length} ITEM{reports.length === 1 ? '' : 'S'}</span></div>{reports.length ? reports.map(item => <article className="queue-item" key={item.id}><span className="note-meta">FLAGGED NOTE / {item.reports} REPORTS</span><h2>{item.title}</h2><p>Reported reason: {item.reason}</p><div className="section-actions"><button className="action-button secondary" type="button" onClick={() => resolveReport(item.id)}>DISMISS REPORT</button><button className="action-button" type="button" onClick={() => resolveReport(item.id)}>REMOVE CONTENT</button></div></article>) : <div className="empty-state"><h3>All clear.</h3><p>There are no reports awaiting review.</p></div>}</>;
}
