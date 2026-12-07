import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Notification, NotificationPage } from '../../../../contracts/api';
import { useAuth } from '../auth/AuthProvider';
import { notificationsApi } from './api';

const marks: Record<Notification['kind'], string> = {
  discussion_reply: '↪', note_comment: '✎', note_like: '♥', new_note: '✳', moderation_update: '⚑',
};
const labels: Record<Notification['kind'], string> = {
  discussion_reply: 'DISCUSSION REPLY', note_comment: 'NOTE COMMENT', note_like: 'NOTE LIKE', new_note: 'NEW NOTE', moderation_update: 'MODERATION UPDATE',
};

export function NotificationsPage() {
  const { signedIn, account } = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState<NotificationPage | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (!signedIn) { setPage(null); return; }
    let active = true;
    setLoading(true);
    notificationsApi.list().then(result => { if (active) { setPage(result); setError(''); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load notifications.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [signedIn, account?.id]);

  async function open(item: Notification) {
    if (busy) return;
    setBusy(item.id);
    try {
      if (!item.read_at) {
        const updated = await notificationsApi.markRead(item.id);
        setPage(current => current && ({ ...current, unread_count: Math.max(0, current.unread_count - 1), results: current.results.map(entry => entry.id === item.id ? updated : entry) }));
        window.dispatchEvent(new Event('fieldnotes:notifications-changed'));
      }
      if (item.destination?.startsWith('/')) navigate(item.destination);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to open notification.'); }
    finally { setBusy(null); }
  }

  function group(items: Notification[], label: string) {
    return <section className="notification-group" aria-label={label}><div className="notification-group-heading"><h2>{label}</h2><span>{String(items.length).padStart(2, '0')} ITEMS</span></div><div className="notification-list">{items.map(item => <button className={`notification-row${item.read_at ? '' : ' is-new'}`} type="button" key={item.id} disabled={busy === item.id} onClick={() => void open(item)} aria-label={item.message}><span className="notification-mark" data-kind={item.kind} aria-hidden="true">{marks[item.kind]}</span><span className="notification-copy"><small>{labels[item.kind]}</small><strong>{item.message}</strong><span>{item.destination ? 'Open related item' : 'Item unavailable'}</span></span><span className="notification-time">{new Date(item.created_at).toLocaleDateString()}</span><span className="notification-arrow" aria-hidden="true">↗</span></button>)}</div></section>;
  }
  const items = page?.results ?? [];
  return <section className="notification-board" aria-labelledby="notificationTitle"><header className="notification-header"><div><span className="notification-eyebrow">YOUR DESK / INBOX</span><h1 id="notificationTitle">Notifications<span aria-hidden="true">.</span></h1><p>Replies, note activity, and new material from your courses.</p></div><span className="notification-new-count">{String(page?.unread_count ?? 0).padStart(2, '0')} <small>NEW</small></span></header>{!signedIn ? <p className="notification-group">Sign in to view your notifications.</p> : loading ? <p className="notification-group">Loading notifications…</p> : error ? <p className="notification-group" role="alert">{error}</p> : items.length ? <>{group(items.filter(item => !item.read_at), 'New')}{group(items.filter(item => item.read_at), 'Earlier')}{page && page.count > items.length && <button className="forum-more" type="button" onClick={async () => { try { const next = await notificationsApi.list(items.length); setPage({ ...next, results: [...items, ...next.results] }); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load more notifications.'); } }}>Show more ↓</button>}</> : <div className="empty-state"><h3>No notifications yet.</h3><p>New activity will appear here.</p></div>}</section>;
}
