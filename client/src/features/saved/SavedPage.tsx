import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { NoteCard, SavedNoteEntry } from '../../../../contracts/api';
import { FeaturePage } from '../../shared/ui/FeaturePage';
import { routes } from '../../app/routes';
import { useAuth } from '../auth/AuthProvider';
import { notesApi } from '../explore/api';
import { LiveNoteTile } from '../explore/LiveNoteTile';
import { LiveNoteReader } from '../explore/LiveNoteReader';

export function SavedPage() {
  const { signedIn, account } = useAuth();
  const [entries, setEntries] = useState<SavedNoteEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!signedIn) { setEntries([]); return; }
    let active = true; setLoading(true);
    notesApi.saved().then(page => { if (active) { setEntries(page.results); setError(''); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load saved notes.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [signedIn, account?.id]);
  const available = entries.filter((entry): entry is Extract<SavedNoteEntry, { available: true }> => entry.available);
  const unavailable = entries.filter(entry => !entry.available);
  return <><FeaturePage eyebrow="YOUR READING LIST" title="Saved notes" description="Keep useful explanations within reach." /><div className="list-heading"><h2>Your list</h2><span>{entries.length} {entries.length === 1 ? 'note' : 'notes'}</span></div>{!signedIn ? <div className="empty-state"><h3>Sign in to view saved notes.</h3><p>Your reading list is tied to your account.</p></div> : loading ? <div className="empty-state"><h3>Loading saved notes…</h3></div> : error ? <div className="empty-state" role="alert"><h3>Could not load saved notes.</h3><p>{error}</p></div> : entries.length ? <div className="saved-card-list"><section className="note-gallery" aria-label="Saved notes">{available.map((entry, index) => <LiveNoteTile key={entry.note_id} note={entry.note} position={index} onOpen={() => setSelectedId(entry.note_id)} />)}{unavailable.map(entry => <div className="notes-empty" key={entry.note_id}><strong>Saved note unavailable</strong><p>This note is no longer available to read.</p><button className="filter-clear" type="button" onClick={async () => { try { await notesApi.save(entry.note_id, true); setEntries(current => current.filter(item => item.note_id !== entry.note_id)); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to remove saved note.'); } }}>Remove from list</button></div>)}</section></div> : <div className="empty-state"><h3>Nothing saved yet</h3><p>Save a note while browsing to find it here later.</p><Link className="link-button" to={routes.explore}>Explore notes ↗</Link></div>}{selectedId && <LiveNoteReader id={selectedId} onClose={() => { setSelectedId(null); void notesApi.saved().then(page => setEntries(page.results)); }} onChanged={updated => setEntries(current => current.map(entry => entry.available && entry.note_id === updated.id ? { ...entry, note: updated as NoteCard } : entry))} />}</>;
}
