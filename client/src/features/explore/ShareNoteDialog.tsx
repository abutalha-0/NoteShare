import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Course, Department, NoteKind, Subject } from '../../../../contracts/api';
import { academicsApi } from '../academics/api';
import { notesApi } from './api';

export function ShareNoteDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [department, setDepartment] = useState('');
  const [subject, setSubject] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    Promise.all([academicsApi.departments(), academicsApi.subjects()]).then(([a, b]) => { if (active) { setDepartments(a.results); setSubjects(b.results); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load academic directory.'); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!department || !subject) { setCourses([]); return; }
    let active = true;
    academicsApi.courses(department, subject).then(page => { if (active) setCourses(page.results); }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load courses.'); });
    return () => { active = false; };
  }, [department, subject]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const data = new FormData(event.currentTarget);
    const pdf = data.get('pdf');
    if (!(pdf instanceof File) || !pdf.size) { setError('Choose a PDF to publish.'); return; }
    const input = { department_id: department, subject_id: subject, title: String(data.get('title')).trim(), short_description: String(data.get('description')).trim(), course_id: String(data.get('course')) || null, kind: String(data.get('kind')) as NoteKind };
    setBusy(true); setError('');
    try {
      const draft = draftId ? await notesApi.update(draftId, input) : await notesApi.createDraft(input);
      setDraftId(draft.id);
      await notesApi.uploadPdf(draft.id, pdf);
      await notesApi.publish(draft.id);
      window.dispatchEvent(new Event('fieldnotes:notes-changed'));
      onClose(); navigate(`/notes/${draft.id}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to publish note.'); }
    finally { setBusy(false); }
  }
  return <><span className="section-kicker">CONTRIBUTE TO THE COLLECTION</span><h2 id="modalTitle">Share a note.</h2><p>Add a title, summary, and PDF to the study library.</p><form onSubmit={event => void submit(event)}><div className="form-field"><label htmlFor="uploadTitle">Note title</label><input id="uploadTitle" name="title" required maxLength={100} placeholder="e.g. Graph Theory, explained" /></div><div className="form-grid"><div className="form-field"><label htmlFor="uploadDepartment">Department</label><select id="uploadDepartment" name="department" value={department} required onChange={event => { setDepartment(event.target.value); setSubject(''); }}><option value="">Choose department</option>{departments.map(item => <option value={item.id} key={item.id}>{item.university.code} / {item.name}</option>)}</select></div><div className="form-field"><label htmlFor="uploadSubject">Subject</label><select id="uploadSubject" name="subject" value={subject} required onChange={event => setSubject(event.target.value)}><option value="">Choose subject</option>{subjects.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></div></div><div className="form-grid"><div className="form-field"><label htmlFor="uploadCourse">Course</label><select id="uploadCourse" name="course"><option value="">No course</option>{courses.map(item => <option value={item.id} key={item.id}>{item.code} · {item.name}</option>)}</select></div><div className="form-field"><label htmlFor="uploadType">Type</label><select id="uploadType" name="kind" defaultValue="lecture_notes"><option value="lecture_notes">LECTURE NOTES</option><option value="exam_prep">EXAM PREP</option><option value="problem_set">PROBLEM SET</option><option value="study_guide">STUDY GUIDE</option><option value="other">OTHER</option></select></div></div><div className="form-field"><label htmlFor="uploadDescription">Summary</label><textarea id="uploadDescription" name="description" required maxLength={300} placeholder="What will classmates learn?" /></div><div className="form-field"><label htmlFor="uploadPdf">PDF note</label><input id="uploadPdf" name="pdf" type="file" accept="application/pdf,.pdf" required /></div>{error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button className="action-button secondary" type="button" onClick={onClose}>CANCEL</button><button className="action-button" type="submit" disabled={busy || !department || !subject}>{busy ? 'PUBLISHING…' : 'PUBLISH NOTE'}</button></div></form></>;
}
