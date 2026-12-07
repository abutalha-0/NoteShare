import { notificationExamples } from './demoNotifications';

export function NotificationsPage() {
  function group(section: string, label: string) {
    const items = notificationExamples.filter(item => item.section === section);
    return <section className="notification-group" aria-label={label}><div className="notification-group-heading"><h2>{label}</h2><span>{String(items.length).padStart(2, '0')} ITEMS</span></div><div className="notification-list">{items.map(item => <button className={`notification-row${section === 'new' ? ' is-new' : ''}`} type="button" key={`${item.section}-${item.title}`} aria-label={`${item.title}: ${item.context}. ${item.time}`}><span className="notification-mark" data-kind={item.kind} aria-hidden="true">{item.mark}</span><span className="notification-copy"><small>{item.type}</small><strong>{item.title}</strong><span>{item.context}</span></span><span className="notification-time">{item.time}</span><span className="notification-arrow" aria-hidden="true">↗</span></button>)}</div></section>;
  }
  return <section className="notification-board" aria-labelledby="notificationTitle"><header className="notification-header"><div><span className="notification-eyebrow">YOUR DESK / INBOX</span><h1 id="notificationTitle">Notifications<span aria-hidden="true">.</span></h1><p>Replies, note activity, and new material from your courses.</p></div><span className="notification-new-count">04 <small>NEW</small></span></header>{group('new', 'New')}{group('earlier', 'Earlier')}</section>;
}
