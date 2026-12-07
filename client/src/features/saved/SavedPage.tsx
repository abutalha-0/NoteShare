import { FeaturePage } from '../../shared/ui/FeaturePage';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { routes } from '../../app/routes';
import { demoNotes } from '../explore/demoNotes';
import { NoteTile } from '../explore/NoteTile';
import { NoteReader } from '../explore/NoteReader';
import { useNoteDemo } from '../explore/NoteDemoState';

export function SavedPage() {
  const { saved } = useNoteDemo();
  const [readerIndex, setReaderIndex] = useState<number | null>(null);
  const notes = demoNotes.filter(note => saved.includes(note.id));
  return <><FeaturePage eyebrow="YOUR READING LIST" title="Saved notes" description="Keep useful explanations within reach. Saved notes stay in this browser." /><div className="list-heading"><h2>Your list</h2><span>{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span></div>{notes.length ? <div className="saved-card-list"><section className="note-gallery" aria-label="Saved notes">{notes.map((note, index) => <NoteTile key={note.id} note={note} position={index} onOpen={() => setReaderIndex(demoNotes.indexOf(note))} />)}</section></div> : <div className="empty-state"><h3>Nothing saved yet</h3><p>Save a note while browsing to find it here later.</p><Link className="link-button" to={routes.explore}>Explore notes ↗</Link></div>}{readerIndex !== null && <NoteReader index={readerIndex} onClose={() => setReaderIndex(null)} />}</>;
}
