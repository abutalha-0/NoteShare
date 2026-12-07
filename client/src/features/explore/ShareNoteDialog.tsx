import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Course, Department, NoteKind, Subject, University } from '../../../../contracts/api';
import { academicsApi } from '../academics/api';
import { profilesApi } from '../profile/api';
import { notesApi } from './api';

const MAX_PDF_BYTES = 20 * 1024 * 1024;

export function ShareNoteDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [universities, setUniversities] = useState<University[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [course, setCourse] = useState('');
  const [subject, setSubject] = useState('');
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [pdfName, setPdfName] = useState('');
  const [savedPdf, setSavedPdf] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [kind, setKind] = useState<NoteKind>('lecture_notes');
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [progress, setProgress] = useState('');
  const [draftId, setDraftId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      academicsApi.universities(),
      academicsApi.departments(),
      academicsApi.subjects(),
      profilesApi.me().catch(() => null),
      notesApi.mine(),
    ]).then(async ([universityPage, departmentPage, subjectPage, profile, ownNotes]) => {
      if (!active) return;
      setUniversities(universityPage.results);
      setDepartments(departmentPage.results);
      setSubjects(subjectPage.results);
      const existingDraft = ownNotes.results.find(item => item.status === 'draft');
      if (existingDraft) {
        const draft = await notesApi.detail(existingDraft.id);
        if (!active) return;
        if (draft.owner?.status === 'draft' && !draft.owner.moderation_hidden) {
          setDraftId(draft.id);
          setUniversity(draft.university.id);
          setDepartment(draft.department.id);
          setCourse(draft.course?.id ?? '');
          setSubject(draft.subject.id);
          setTitle(draft.title);
          setSummary(draft.short_description);
          setKind(draft.kind ?? 'lecture_notes');
          setSavedPdf(Boolean(draft.pdf));
          setPdfName(draft.pdf?.filename ?? '');
          return;
        }
      }
      const preferredDepartment = departmentPage.results.find(item => item.id === profile?.department?.id);
      if (preferredDepartment && universityPage.results.some(item => item.id === preferredDepartment.university.id)) {
        setUniversity(preferredDepartment.university.id);
        setDepartment(preferredDepartment.id);
      } else if (profile?.university && universityPage.results.some(item => item.id === profile.university?.id)) {
        setUniversity(profile.university.id);
      }
    }).catch(cause => {
      if (active) {
        setLoadFailed(true);
        setError(cause instanceof Error ? cause.message : 'Unable to load note options.');
      }
    }).finally(() => { if (active) setDirectoryLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!department) { setCourses([]); setCoursesLoading(false); return; }
    let active = true;
    setCoursesLoading(true);
    academicsApi.courses(department).then(page => {
      if (active) setCourses(page.results);
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load courses.');
    }).finally(() => { if (active) setCoursesLoading(false); });
    return () => { active = false; };
  }, [department]);

  const availableDepartments = departments.filter(item => item.university.id === university);
  const selectedCourse = courses.find(item => item.id === course);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (progress) return;
    const data = new FormData(event.currentTarget);
    const pdf = data.get('pdf');
    const newPdf = pdf instanceof File && pdf.size > 0 ? pdf : null;
    if (!newPdf && !savedPdf) { setError('Choose a PDF to publish.'); return; }
    if (newPdf && !newPdf.name.toLowerCase().endsWith('.pdf')) { setError('Choose a PDF file.'); return; }
    if (newPdf && newPdf.size > MAX_PDF_BYTES) { setError('The PDF must be 20 MB or smaller.'); return; }
    if (!department || !subject) { setError('Choose a department and subject.'); return; }

    const input = {
      department_id: department,
      subject_id: subject,
      course_id: course || null,
      title: title.trim(),
      short_description: summary.trim(),
      kind,
    };
    setError('');
    setProgress('Saving note…');
    try {
      const draft = draftId ? await notesApi.update(draftId, input) : await notesApi.createDraft(input);
      setDraftId(draft.id);
      if (newPdf) {
        setProgress('Uploading PDF…');
        await notesApi.uploadPdf(draft.id, newPdf);
        setSavedPdf(true);
      }
      setProgress('Publishing note…');
      await notesApi.publish(draft.id);
      window.dispatchEvent(new Event('fieldnotes:notes-changed'));
      onClose();
      navigate(`/notes/${draft.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to publish note. You can retry.');
    } finally {
      setProgress('');
    }
  }

  return <>
    <span className="section-kicker">CONTRIBUTE TO THE COLLECTION</span>
    <h2 id="modalTitle">Share a note.</h2>
    <p>Add a title, summary, and PDF to the study library.</p>
    <form onSubmit={event => void submit(event)}>
      <div className="form-field">
        <label htmlFor="uploadTitle">Note title</label>
        <input id="uploadTitle" name="title" required maxLength={100} value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Graph Theory, explained" />
      </div>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="uploadUniversity">University</label>
          <select id="uploadUniversity" value={university} required disabled={directoryLoading} onChange={event => {
            setUniversity(event.target.value); setDepartment(''); setCourse(''); setSubject(''); setCourses([]);
          }}>
            <option value="">Choose university</option>
            {universities.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="uploadDepartment">Department</label>
          <select id="uploadDepartment" value={department} required disabled={!university || directoryLoading} onChange={event => {
            setDepartment(event.target.value); setCourse(''); setSubject(''); setCourses([]);
          }}>
            <option value="">Choose department</option>
            {availableDepartments.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
        </div>
      </div>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="uploadCourse">Course</label>
          <select id="uploadCourse" value={course} disabled={!department || coursesLoading} onChange={event => {
            const nextCourse = courses.find(item => item.id === event.target.value);
            setCourse(nextCourse?.id ?? '');
            setSubject(nextCourse?.subject.id ?? '');
          }}>
            <option value="">{coursesLoading ? 'Loading courses…' : 'No course / not listed'}</option>
            {courses.map(item => <option value={item.id} key={item.id}>{item.code} · {item.name}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="uploadSubject">Subject</label>
          <select id="uploadSubject" value={subject} required disabled={!department || Boolean(selectedCourse)} onChange={event => setSubject(event.target.value)}>
            <option value="">Choose subject</option>
            {subjects.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
        </div>
      </div>
      <p className="form-hint">Choosing a course fills in its subject. If your course is not listed, leave it blank and choose a subject.</p>
      <div className="form-field">
        <label htmlFor="uploadType">Type</label>
        <select id="uploadType" name="kind" value={kind} onChange={event => setKind(event.target.value as NoteKind)}>
          <option value="lecture_notes">LECTURE NOTES</option>
          <option value="exam_prep">EXAM PREP</option>
          <option value="problem_set">PROBLEM SET</option>
          <option value="study_guide">STUDY GUIDE</option>
          <option value="other">OTHER</option>
        </select>
      </div>
      <div className="form-field">
        <label htmlFor="uploadDescription">Summary</label>
        <textarea id="uploadDescription" name="description" required maxLength={300} value={summary} onChange={event => setSummary(event.target.value)} placeholder="What will classmates learn?" />
      </div>
      <div className="form-field">
        <label htmlFor="uploadPdf">PDF note</label>
        <input id="uploadPdf" name="pdf" type="file" accept="application/pdf,.pdf" required={!savedPdf} onChange={event => setPdfName(event.target.files?.[0]?.name ?? '')} />
        {pdfName && <small className="form-hint">Selected: {pdfName} · Maximum 20 MB</small>}
      </div>
      {error && <p className="auth-error" role="alert">{error}{draftId ? ' Your draft is saved; retry to publish it.' : ''}</p>}
      {progress && <p role="status">{progress}</p>}
      <div className="modal-actions">
        <button className="action-button secondary" type="button" onClick={onClose} disabled={Boolean(progress)}>CANCEL</button>
        <button className="action-button" type="submit" disabled={Boolean(progress) || directoryLoading || loadFailed || coursesLoading || !department || !subject}>
          {progress || 'PUBLISH NOTE'}
        </button>
      </div>
    </form>
  </>;
}
