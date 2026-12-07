import { demoNotes } from './demoNotes';
import { useNoteDemo } from './NoteDemoState';

const universities: Record<string, { short: string; full: string }> = { mit: { short: 'MIT', full: 'Massachusetts Institute of Technology' }, buet: { short: 'BUET', full: 'Bangladesh University of Engineering and Technology' }, du: { short: 'DU', full: 'University of Dhaka' }, stanford: { short: 'STAN', full: 'Stanford University' }, harvard: { short: 'HU', full: 'Harvard University' }, berkeley: { short: 'UCB', full: 'University of California, Berkeley' } };
const departments: Record<string, { short: string; full: string }> = { cs: { short: 'CSE', full: 'Computer Science and Engineering' }, math: { short: 'MATH', full: 'Mathematics' } };

export function NoteTile({ note, position, onOpen }: { note: (typeof demoNotes)[number]; position: number; onOpen: () => void }) {
  const { likes } = useNoteDemo();
  const count = note.likes + Number(likes.includes(note.id));
  const department = departments[note.department], university = universities[note.university];
  return <button className={`note-tile note-tile--${position % 3} note-tile--department-${note.department}`} type="button" onClick={onOpen} aria-label={`Read ${note.title}. ${count} ${count === 1 ? 'like' : 'likes'}`}><span className="note-tile__spine" aria-hidden="true"><i /><i /><i /></span><span className="note-tile__tab" aria-hidden="true" /><div className="note-tile__body"><h2>{note.title}</h2><p>{note.description}</p><div className="note-tile__tags"><abbr className="note-tag" data-full={department.full} aria-label={department.full}>{department.short}</abbr><abbr className="note-tag" data-full={university.full} aria-label={university.full}>{university.short}</abbr><span className="note-tile__likes" aria-hidden="true"><span>♥</span> {count}</span></div></div></button>;
}
