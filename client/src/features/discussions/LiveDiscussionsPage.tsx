import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { DiscussionReply, DiscussionTopic } from '../../../../contracts/api';
import { useAuth } from '../auth/AuthProvider';
import { discussionsApi } from './api';

const initials = (name: string) => name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase();
const date = (value: string) => new Date(value).toLocaleDateString();

export function LiveDiscussionsPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { signedIn, account } = useAuth();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [topics, setTopics] = useState<DiscussionTopic[]>([]);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<DiscussionTopic | null>(null);
  const [replies, setReplies] = useState<DiscussionReply[]>([]);
  const [newTopic, setNewTopic] = useState(false);
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { const timer = window.setTimeout(() => setSearch(query.trim()), 250); return () => window.clearTimeout(timer); }, [query]);
  useEffect(() => {
    let active = true; setLoading(true);
    discussionsApi.list(search).then(page => { if (active) { setTopics(page.results); setTotal(page.count); setError(''); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load discussions.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, account?.id]);
  useEffect(() => {
    if (!topicId) { setSelected(null); setReplies([]); return; }
    let active = true; setLoading(true);
    Promise.all([discussionsApi.detail(topicId), discussionsApi.replies(topicId)]).then(([topic, page]) => { if (active) { setSelected(topic); setReplies(page.results); setError(''); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load discussion.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [topicId]);
  function requireAccount() { if (signedIn) return true; window.dispatchEvent(new Event('fieldnotes:sign-in-requested')); return false; }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!requireAccount() || busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      const topic = await discussionsApi.create({ title: String(data.get('title')).trim(), description: String(data.get('description')).trim() || null });
      setTopics(current => [topic, ...current]); setTotal(current => current + 1); setNewTopic(false); navigate(`/discussions/${topic.id}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to start discussion.'); }
    finally { setBusy(false); }
  }
  async function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!topicId || !requireAccount() || busy) return;
    const input = event.currentTarget.elements.namedItem('reply') as HTMLTextAreaElement;
    const body = input.value.trim(); if (!body) return;
    setBusy(true); setError('');
    try { const item = await discussionsApi.reply(topicId, { body }); setReplies(current => [...current, item]); input.value = ''; setComposing(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to post reply.'); }
    finally { setBusy(false); }
  }
  if (newTopic) return <section className="forum-new" aria-labelledby="newDiscussionTitle"><button className="forum-back" type="button" onClick={() => setNewTopic(false)}>← All discussions</button><div className="forum-new-head"><span>NEW DISCUSSION</span><h1 id="newDiscussionTitle">Start a discussion.</h1><p>A title is enough. Add a description if more context would help.</p></div><form className="forum-new-form" onSubmit={event => void create(event)}><div className="form-field"><label htmlFor="discussionTitle">Title <span aria-hidden="true">*</span></label><input id="discussionTitle" name="title" required maxLength={140} placeholder="What would you like to discuss?" /></div><div className="form-field"><label htmlFor="discussionDescription">Description <span className="form-optional">Optional</span></label><textarea id="discussionDescription" name="description" maxLength={500} placeholder="Add context, an example, or what you have tried..." /></div>{error && <p role="alert">{error}</p>}<div className="forum-new-actions"><button className="action-button secondary" type="button" onClick={() => setNewTopic(false)}>Cancel</button><button className="action-button" type="submit" disabled={busy}>Start discussion ↗</button></div></form></section>;
  if (topicId) return <section className="forum-full-thread" aria-labelledby="discussionReaderTitle"><button className="forum-back" type="button" onClick={() => navigate('/discussions')}>← All discussions</button>{loading ? <p>Loading discussion…</p> : error ? <p role="alert">{error}</p> : selected ? <><div className="forum-thread-head"><div className="forum-thread-content"><div className="forum-thread-code"><span aria-hidden="true">✳</span> THE START · {date(selected.created_at)}</div><h1 id="discussionReaderTitle">{selected.title}</h1>{selected.description && <p className="forum-thread-question">{selected.description}</p>}<div className="forum-thread-author"><span className="forum-author-mark" aria-hidden="true">{initials(selected.author.display_name)}</span><span>Started by <button className="profile-author-link" type="button" onClick={() => navigate(`/profile/${selected.author.id}`)}>{selected.author.display_name}</button></span></div></div></div><div className="forum-thread-responses"><div className="forum-response-heading"><h2>What people are saying</h2><span>{String(replies.length).padStart(2, '0')} REPLIES</span></div>{replies.map(item => <section className="forum-response-group" key={item.id}><article className="forum-response is-root"><span className="forum-response-avatar" aria-hidden="true">{initials(item.author?.display_name ?? '') || '—'}</span><div className="forum-response-content"><div className="forum-response-by"><strong>{item.author?.display_name ?? 'Unavailable'}</strong><span>{date(item.created_at)}</span></div><p>{item.body ?? 'Reply unavailable.'}</p></div></article></section>)}{!replies.length && <p className="forum-no-responses">No replies yet. Be the first to join in.</p>}{selected.status === 'open' && <form className="forum-reply-composer" onSubmit={event => void reply(event)}><div className="forum-compose-inner">{!composing ? <button className="forum-compose-trigger" type="button" onClick={() => { if (requireAccount()) setComposing(true); }}><span className="forum-compose-mark" aria-hidden="true">{initials(account?.email ?? 'AR')}</span><span>Write a reply...</span><span className="forum-compose-arrow" aria-hidden="true">↗</span></button> : <div className="forum-compose-fields"><div className="forum-compose-top"><label htmlFor="forumReplyText">Add your thought</label><button type="button" aria-label="Collapse reply editor" onClick={() => setComposing(false)}>×</button></div><div className="forum-reply-target">Responding to original post by {selected.author.display_name}</div><textarea id="forumReplyText" name="reply" rows={3} required maxLength={1000} placeholder="Add to the conversation..." /><button className="forum-compose-send" type="submit" disabled={busy}>Send reply ↗</button></div>}</div></form>}{error && <p role="alert">{error}</p>}</div></> : null}</section>;
  return <section className="forum-board" aria-labelledby="forumTitle"><header className="forum-head"><div><h1 id="forumTitle">Discussions<span className="forum-title-dot">.</span></h1><p>Ask something. Pick up someone else's thought.</p></div><button className="forum-start" type="button" onClick={() => { if (requireAccount()) setNewTopic(true); }}><span className="forum-start-plus" aria-hidden="true">＋</span><span>Start a discussion</span></button></header><div className="forum-search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 3.5h12v12h-12zM15.5 15.5 21 21" /></svg><label className="sr-only" htmlFor="discussionSearch">Search discussions</label><input id="discussionSearch" type="search" autoComplete="off" placeholder="Search discussions" value={query} onChange={event => setQuery(event.target.value)} /><button type="button" aria-label="Clear discussion search" hidden={!query} onClick={() => setQuery('')}>×</button></div><div id="discussionResults"><div className="forum-list-head"><span>WHAT'S BEING TALKED ABOUT</span><span>{String(total).padStart(2, '0')} {query ? (total === 1 ? 'MATCH' : 'MATCHES') : (total === 1 ? 'TOPIC' : 'TOPICS')}</span></div>{loading ? <div className="forum-search-empty"><p>Loading discussions…</p></div> : error ? <div className="forum-search-empty" role="alert"><p>{error}</p></div> : topics.length ? <div className="forum-list">{topics.map((topic, index) => <button className="forum-topic" key={topic.id} type="button" onClick={() => navigate(`/discussions/${topic.id}`)} aria-label={`Open discussion: ${topic.title}`}><span className="forum-topic-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><span className="forum-topic-main"><strong>{topic.title}</strong><span className="forum-topic-author">Started by {topic.author.display_name}</span></span><span className="forum-topic-aside"><b>{topic.reply_count}</b><small>{topic.reply_count === 1 ? 'reply' : 'replies'}</small></span></button>)}</div> : <div className="forum-search-empty"><span aria-hidden="true">✳</span><p>{query ? <>No discussions match <strong>“{query.trim()}”</strong>.</> : 'No discussions yet.'}</p>{query && <button type="button" onClick={() => setQuery('')}>Clear search ↗</button>}</div>}{topics.length < total && <button className="forum-more" type="button" onClick={async () => { try { const page = await discussionsApi.list(search, topics.length); setTopics(current => [...current, ...page.results]); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load more discussions.'); } }}>Show more discussions ↓</button>}</div></section>;
}
