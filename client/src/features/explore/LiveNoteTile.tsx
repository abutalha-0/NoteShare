import type { NoteCard } from '../../../../contracts/api';

export function LiveNoteTile({ note, position, onOpen }: { note: NoteCard; position: number; onOpen: () => void }) {
  return <button className={`note-tile note-tile--${position % 3}`} type="button" onClick={onOpen} aria-label={`Read ${note.title}. ${note.like_count} ${note.like_count === 1 ? 'like' : 'likes'}`}><span className="note-tile__spine" aria-hidden="true"><i /><i /><i /></span><span className="note-tile__tab" aria-hidden="true" /><div className="note-tile__body"><h2>{note.title}</h2><p>{note.short_description}</p><div className="note-tile__tags"><abbr className="note-tag" data-full={note.department.name} aria-label={note.department.name}>{note.department.code}</abbr><abbr className="note-tag" data-full={note.university.name} aria-label={note.university.name}>{note.university.code}</abbr><span className="note-tile__likes" aria-hidden="true"><span>♥</span> {note.like_count}</span></div></div></button>;
}
