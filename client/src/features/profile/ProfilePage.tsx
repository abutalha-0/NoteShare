import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Department, DiscussionTopic, NoteCard, OwnProfile, PublicProfile, University } from '../../../../contracts/api';
import { routes } from '../../app/routes';
import { academicsApi } from '../academics/api';
import { useAuth } from '../auth/AuthProvider';
import { discussionsApi } from '../discussions/api';
import { notesApi } from '../explore/api';
import { usePrototypeModal } from '../../app/ModalContext';
import { profilesApi } from './api';
import { allPages } from '../../shared/api/query';

const initials = (name: string) => name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase();

export function ProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { signedIn, account } = useAuth();
  const own = !userId;
  const [profile, setProfile] = useState<OwnProfile | PublicProfile | null>(null);
  const [preview, setPreview] = useState<PublicProfile | null>(null);
  const [notes, setNotes] = useState<NoteCard[]>([]);
  const [topics, setTopics] = useState<DiscussionTopic[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [universities, setUniversities] = useState<University[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [universityId, setUniversityId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(false);
  const [publicView, setPublicView] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { openUpload } = usePrototypeModal();

  useEffect(() => {
    if (own && !signedIn) { setProfile(null); setLoading(false); return; }
    let active = true; setLoading(true); setError('');
    const target = userId ?? account!.id;
    const profileRequest = own ? profilesApi.me() : profilesApi.public(target);
    const notesRequest = own ? notesApi.mine().then(page => page.results.filter(item => item.status === 'published')) : allPages(offset => notesApi.explore({ publisher: target, offset })).then(page => page.results);
    const topicsRequest = own ? discussionsApi.mine() : discussionsApi.byAuthor(target);
    Promise.all([profileRequest, notesRequest, topicsRequest, ...(own ? [notesApi.saved()] : [])]).then(([result, noteList, topicPage, savedPage]) => {
      if (!active) return;
      setProfile(result); setNotes(noteList); setTopics(topicPage.results);
      if (own && savedPage && 'count' in savedPage) setSavedCount(savedPage.count);
      setUniversityId(result.university?.id ?? ''); setDepartmentId(result.department?.id ?? '');
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load profile.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [own, signedIn, account?.id, userId]);
  useEffect(() => {
    if (!editing) return;
    let active = true;
    Promise.all([academicsApi.universities(), academicsApi.departments()]).then(([a, b]) => { if (active) { setUniversities(a.results); setDepartments(b.results); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load directory.'); });
    return () => { active = false; };
  }, [editing]);
  useEffect(() => {
    if (!profile?.avatar_url || removeAvatar) { setAvatarUrl(''); return; }
    if (!own) { setAvatarUrl(profile.avatar_url); return; }
    let active = true; let url = '';
    profilesApi.avatar().then(blob => { url = URL.createObjectURL(blob); if (active) setAvatarUrl(url); else URL.revokeObjectURL(url); }).catch(() => { if (active) setAvatarUrl(''); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [profile?.avatar_url, own, removeAvatar, avatarVersion]);
  async function showPublicView() {
    if (!account) return;
    try { setPreview(await profilesApi.public(account.id)); setPublicView(true); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to preview public profile.'); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!own || busy) return;
    const data = new FormData(event.currentTarget);
    const photo = data.get('photo');
    setBusy(true); setError('');
    try {
      await profilesApi.update({ display_name: String(data.get('name')).trim(), university_id: universityId || null, department_id: departmentId || null, interests: String(data.get('interests')).split(',').map(item => item.trim()).filter(Boolean), bio: String(data.get('bio')).trim() || null });
      if (removeAvatar) await profilesApi.deleteAvatar();
      else if (photo instanceof File && photo.size) await profilesApi.uploadAvatar(photo);
      setProfile(await profilesApi.me()); setAvatarVersion(current => current + 1); setRemoveAvatar(false); setEditing(false); window.dispatchEvent(new Event('fieldnotes:profile-changed'));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to save profile.'); }
    finally { setBusy(false); }
  }
  if (loading) return <div className="empty-state"><h3>Loading profile…</h3></div>;
  if (!profile) return <div className="empty-state"><h3>{own && !signedIn ? 'Sign in to view your profile.' : 'Profile unavailable.'}</h3>{error && <p role="alert">{error}</p>}</div>;
  const shown = publicView && preview ? preview : profile;
  const displayName = shown.display_name || ('email' in shown ? shown.email.split('@')[0] : 'Member');
  const universityName = shown.university?.name ?? 'University not listed';
  const departmentName = shown.department?.name ?? 'Department not listed';
  const visibleDepartments = departments.filter(item => !universityId || item.university.id === universityId);
  const isPublic = !own || publicView;
  return <section className={`account-profile${isPublic ? ' account-profile--public' : ''}`} aria-labelledby="profileTitle">{(publicView || userId) && <button className="profile-back" type="button" onClick={() => { if (publicView) setPublicView(false); else navigate(routes.explore); }}>← Back</button>}<header className="account-hero"><div className="profile-topline"><span className="account-kicker">{isPublic ? 'FIELDNOTES / MEMBER PROFILE' : <>YOUR PROFILE <span className="profile-private-label">PRIVATE CONTROLS</span></>}</span>{isPublic ? <span className="profile-readonly-label">PUBLIC PROFILE</span> : <div className="profile-hero-actions">{!editing && <button className="profile-edit-toggle" type="button" onClick={() => void showPublicView()}>Preview public view ↗</button>}<button id="profileEditToggle" className="profile-edit-toggle" type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Cancel editing' : 'Edit profile ↗'}</button></div>}</div><div className="account-identity"><span className="account-monogram" aria-hidden="true">{avatarUrl ? <img src={avatarUrl} alt="" /> : initials(displayName)}<span>✳</span></span><div><h1 id="profileTitle">{displayName}<span>.</span></h1><p>{universityName} <span aria-hidden="true">/</span> {departmentName}</p></div></div></header>{editing && !isPublic ? <form className="profile-edit" onSubmit={event => void save(event)}><div className="profile-edit-head"><h2>Edit profile</h2><p>Changes are saved to your account.</p></div><div className="profile-edit-grid"><div className="profile-edit-avatar"><span className="account-monogram">{avatarUrl ? <img src={avatarUrl} alt="" /> : initials(displayName)}<span>✳</span></span><label htmlFor="profilePhoto">Profile photo <small>PNG, JPG or WebP · up to 2 MB</small></label><input id="profilePhoto" name="photo" type="file" accept="image/png,image/jpeg,image/webp" onChange={() => setRemoveAvatar(false)} /><button type="button" onClick={() => setRemoveAvatar(true)}>Use initials instead</button></div><div className="profile-edit-fields"><label>Display name<input name="name" defaultValue={profile.display_name ?? ''} maxLength={60} required /></label><label>University<select name="university" value={universityId} onChange={event => { setUniversityId(event.target.value); setDepartmentId(''); }}><option value="">Not listed</option>{universities.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label>Department or program<select name="department" value={departmentId} onChange={event => setDepartmentId(event.target.value)} disabled={!universityId}><option value="">Not listed</option>{visibleDepartments.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label>Subjects and interests<input name="interests" defaultValue={profile.interests.join(', ')} maxLength={800} /></label><label>Short bio<textarea name="bio" defaultValue={profile.bio ?? ''} maxLength={280} rows={4} /></label></div></div>{error && <p className="auth-error" role="alert">{error}</p>}<div className="profile-edit-actions"><button className="profile-edit-cancel" type="button" onClick={() => setEditing(false)}>Cancel</button><button className="profile-edit-save" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes ↗'}</button></div></form> : <><div className="account-tabs" role="tablist" aria-label="Profile sections">{(isPublic ? ['overview', 'notes', 'discussions'] : ['overview', 'notes', 'discussions', 'activity']).map(item => <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div><div id="profilePanel" role="tabpanel" tabIndex={0}>{error && <p className="auth-error" role="alert">{error}</p>}{tab === 'overview' ? <><div className="profile-counts" aria-label="Contributions"><div><strong>{notes.length}</strong><span>Notes published</span></div><div><strong>{topics.length}</strong><span>Discussions started</span></div><div><strong>—</strong><span>Replies</span></div></div><div className="account-details"><section className="account-about"><h2>About</h2><p>{shown.bio || 'No bio added yet.'}</p></section><section className="account-studies"><h2>Studies</h2><dl><div><dt>University</dt><dd>{universityName}</dd></div><div><dt>Department</dt><dd>{departmentName}</dd></div><div><dt>Interests</dt><dd>{shown.interests.join(', ') || 'Not listed'}</dd></div></dl></section></div>{!isPublic && <section className="account-space"><h2>Your space <span className="profile-private-label">ONLY YOU</span></h2><div className="account-routes"><Link to={routes.saved}><span className="account-route-index" aria-hidden="true">01</span><strong>Saved notes</strong><small>{savedCount} saved</small><span className="account-route-arrow" aria-hidden="true">↗</span></Link><button type="button" onClick={openUpload}><span className="account-route-index" aria-hidden="true">02</span><strong>Share a note</strong><small>Add to the library</small><span className="account-route-arrow" aria-hidden="true">↗</span></button></div></section>}</> : tab === 'notes' ? <section className="profile-collection"><div className="profile-collection-head"><h2>Published notes</h2><span>{String(notes.length).padStart(2, '0')} FILES</span></div><div className="profile-collection-list">{notes.map((note, index) => <button className="profile-collection-row" type="button" key={note.id} onClick={() => navigate(`/notes/${note.id}`)}><span className="profile-collection-index">{String(index + 1).padStart(2, '0')}</span><span className="profile-collection-copy"><strong>{note.title}</strong><small>{note.short_description}</small></span><span className="profile-collection-arrow" aria-hidden="true">↗</span></button>)}</div>{!notes.length && <p className="profile-collection-empty">No published notes yet.</p>}</section> : tab === 'discussions' ? <section className="profile-collection"><div className="profile-collection-head"><h2>Discussions started</h2><span>{String(topics.length).padStart(2, '0')} TOPICS</span></div>{topics.length ? <div className="profile-collection-list">{topics.map((topic, index) => <button className="profile-collection-row" type="button" key={topic.id} onClick={() => navigate(`/discussions/${topic.id}`)}><span className="profile-collection-index">{String(index + 1).padStart(2, '0')}</span><span className="profile-collection-copy"><strong>{topic.title}</strong><small>{topic.description}</small></span><span className="profile-collection-arrow" aria-hidden="true">↗</span></button>)}</div> : <p className="profile-collection-empty">No discussions started yet.</p>}</section> : <section className="account-activity"><div className="account-activity-head"><h2>Recent activity</h2><span>{String(notes.length + topics.length).padStart(2, '0')} ITEMS</span></div><div className="account-activity-empty"><p>Your shared notes and discussions appear in their sections above.</p><Link to={routes.discussions}>Explore discussions ↗</Link></div></section>}</div></>}</section>;
}
