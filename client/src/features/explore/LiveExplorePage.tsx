import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Department, NoteCard, Subject, University } from '../../../../contracts/api';
import { academicsApi } from '../academics/api';
import { useAuth } from '../auth/AuthProvider';
import { notesApi } from './api';
import { LiveNoteTile } from './LiveNoteTile';
import { LiveNoteReader } from './LiveNoteReader';

export function LiveExplorePage() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [subject, setSubject] = useState('');
  const [universities, setUniversities] = useState<University[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [notes, setNotes] = useState<NoteCard[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [directoryError, setDirectoryError] = useState('');
  const { account } = useAuth();
  const { noteId } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(query.trim()), 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  useEffect(() => {
    let active = true;
    Promise.all([academicsApi.universities(), academicsApi.departments(), academicsApi.subjects()]).then(([universityPage, departmentPage, subjectPage]) => {
      if (active) { setUniversities(universityPage.results); setDepartments(departmentPage.results); setSubjects(subjectPage.results); setDirectoryError(''); }
    }).catch(cause => { if (active) setDirectoryError(cause instanceof Error ? cause.message : 'Unable to load filters.'); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    notesApi.explore({ q: search, university, department, subject }).then(page => {
      if (active) { setNotes(page.results); setTotal(page.count); setError(''); }
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load notes.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, university, department, subject, account?.id]);
  const activeFilters = [university, department, subject].filter(Boolean).length;
  const visibleDepartments = departments.filter(item => !university || item.university.id === university);
  function clearFilters() { setUniversity(''); setDepartment(''); setSubject(''); }
  async function more() {
    try {
      const page = await notesApi.explore({ q: search, university, department, subject, offset: notes.length });
      setNotes(current => [...current, ...page.results]); setTotal(page.count);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load more notes.'); }
  }
  return <><h1 className="sr-only">Explore notes</h1><div className={`explore-controls${filtersOpen ? ' filters-open' : ''}`}><div className="explore-toolbar"><label className="searchbar"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 8h15l3 4-3 4H5zM11 16v10m-4 0h8M25 19l4 4m-4 0 4-4" /></svg><span className="sr-only">Search notes</span><input id="noteSearch" type="search" placeholder="Search notes" value={query} onChange={event => setQuery(event.target.value)} autoComplete="off" /></label><button id="filterToggle" className="filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="filterPanel" onClick={() => setFiltersOpen(!filtersOpen)}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 7h24l-9 10v8l-6 3V17zM9 12h14" /></svg><span>{activeFilters ? `Filters (${activeFilters})` : 'Filters'}</span></button></div><div className="filter-panel" id="filterPanel" hidden={!filtersOpen}><label htmlFor="universityFilter">University<select id="universityFilter" value={university} onChange={event => { setUniversity(event.target.value); setDepartment(''); }}><option value="">All</option>{universities.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label htmlFor="departmentFilter">Department<select id="departmentFilter" value={department} onChange={event => setDepartment(event.target.value)}><option value="">All</option>{visibleDepartments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label htmlFor="subjectFilter">Subject<select id="subjectFilter" value={subject} onChange={event => setSubject(event.target.value)}><option value="">All</option>{subjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><button id="clearFilters" className="filter-clear" type="button" disabled={activeFilters === 0} onClick={clearFilters}>Clear all</button>{directoryError && <p role="alert">{directoryError}</p>}</div></div><section className="note-gallery" aria-label="Explore notes">{loading ? <div className="notes-empty"><strong>Loading notes…</strong></div> : error ? <div className="notes-empty" role="alert"><strong>Could not load notes</strong><p>{error}</p></div> : notes.length ? notes.map((note, index) => <LiveNoteTile key={note.id} note={note} position={index} onOpen={() => navigate(`/notes/${note.id}`)} />) : <div className="notes-empty"><strong>No matching notes</strong><p>Try another search or filter.</p></div>}</section>{notes.length < total && <button className="forum-more" type="button" onClick={() => void more()}>Show more notes ↓</button>}{noteId && <LiveNoteReader id={noteId} onClose={() => navigate('/', { replace: true })} onChanged={updated => setNotes(current => current.map(item => item.id === updated.id ? updated : item))} />}</>;
}
