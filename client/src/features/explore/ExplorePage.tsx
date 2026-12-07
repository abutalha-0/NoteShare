import { useMemo, useState } from 'react';

import { demoNotes } from './demoNotes';
import { NoteTile } from './NoteTile';
import { NoteReader } from './NoteReader';

const universities = {
  mit: { short: 'MIT', full: 'Massachusetts Institute of Technology' },
  buet: { short: 'BUET', full: 'Bangladesh University of Engineering and Technology' },
  du: { short: 'DU', full: 'University of Dhaka' },
  stanford: { short: 'STAN', full: 'Stanford University' },
  harvard: { short: 'HU', full: 'Harvard University' },
  berkeley: { short: 'UCB', full: 'University of California, Berkeley' },
} as const;

const departments = {
  cs: { short: 'CSE', full: 'Computer Science and Engineering' },
  math: { short: 'MATH', full: 'Mathematics' },
} as const;

const subjectGroups = {
  all: [['CS101', 'Data Structures'], ['CS302', 'Operating Systems'], ['CS601', 'Machine Learning'], ['MATH201', 'Linear Algebra']],
  cs: [['CS101', 'Data Structures'], ['CS302', 'Operating Systems'], ['CS601', 'Machine Learning']],
  math: [['MATH201', 'Linear Algebra']],
} as const;

export function ExplorePage() {
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [university, setUniversity] = useState('all');
  const [department, setDepartment] = useState<'all' | 'cs' | 'math'>('all');
  const [subject, setSubject] = useState('all');
  const [readerIndex, setReaderIndex] = useState<number | null>(null);
  const activeFilters = [university, department, subject].filter((value) => value !== 'all').length;

  const notes = useMemo(() => {
    const search = query.trim().toLowerCase();
    return demoNotes.filter((note) => {
      const departmentInfo = departments[note.department as keyof typeof departments];
      const universityInfo = universities[note.university as keyof typeof universities];
      return (university === 'all' || university === note.university)
        && (department === 'all' || department === note.department)
        && (subject === 'all' || subject === note.code)
        && (!search || [note.title, note.description, note.code, departmentInfo.short, departmentInfo.full, universityInfo.short, universityInfo.full].join(' ').toLowerCase().includes(search));
    });
  }, [query, university, department, subject]);

  function clearFilters() {
    setUniversity('all');
    setDepartment('all');
    setSubject('all');
  }

  return (
    <>
      <h1 className="sr-only">Explore notes</h1>
      <div className={`explore-controls${filtersOpen ? ' filters-open' : ''}`}>
        <div className="explore-toolbar">
          <label className="searchbar">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 8h15l3 4-3 4H5zM11 16v10m-4 0h8M25 19l4 4m-4 0 4-4" /></svg>
            <span className="sr-only">Search notes</span>
            <input id="noteSearch" type="search" placeholder="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
          </label>
          <button id="filterToggle" className="filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="filterPanel" onClick={() => setFiltersOpen(!filtersOpen)}>
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 7h24l-9 10v8l-6 3V17zM9 12h14" /></svg><span>{activeFilters ? `Filters (${activeFilters})` : 'Filters'}</span>
          </button>
        </div>
        <div className="filter-panel" id="filterPanel" hidden={!filtersOpen}>
          <label htmlFor="universityFilter">University<select id="universityFilter" value={university} onChange={(event) => setUniversity(event.target.value)}><option value="all">All</option><option value="mit">MIT</option><option value="buet">BUET</option><option value="du">DU</option><option value="stanford">Stanford</option><option value="harvard">Harvard</option><option value="berkeley">UC Berkeley</option></select></label>
          <label htmlFor="departmentFilter">Department<select id="departmentFilter" value={department} onChange={(event) => { setDepartment(event.target.value as 'all' | 'cs' | 'math'); setSubject('all'); }}><option value="all">All</option><option value="cs">CSE</option><option value="math">Mathematics</option></select></label>
          <label htmlFor="subjectFilter">Subject<select id="subjectFilter" value={subject} onChange={(event) => setSubject(event.target.value)}><option value="all">All</option>{subjectGroups[department].map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label>
          <button id="clearFilters" className="filter-clear" type="button" disabled={activeFilters === 0} onClick={clearFilters}>Clear all</button>
        </div>
      </div>
      <section className="note-gallery" aria-label="Explore notes">
        {notes.length ? notes.map((note, index) => <NoteTile key={note.id} note={note} position={index} onOpen={() => setReaderIndex(demoNotes.indexOf(note))} />) : <div className="notes-empty"><strong>No matching notes</strong><p>Try another search or filter.</p></div>}
      </section>
      {readerIndex !== null && <NoteReader index={readerIndex} onClose={() => setReaderIndex(null)} />}
    </>
  );
}
