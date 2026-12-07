import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLayoutEffect, useState } from 'react';

import { routes } from './routes';
import { AuthDialog } from '../features/auth/AuthDialog';
import { usePrototypeModal } from './ModalContext';
import { useAuth } from '../features/auth/AuthProvider';
import { notificationsApi } from '../features/notifications/api';
import { moderationApi } from '../features/moderation/api';
import { profilesApi } from '../features/profile/api';

type Theme = 'light' | 'dark';

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('fieldnotes-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Browser storage may be unavailable. */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function Icon({ name }: { name: 'notes' | 'discussion' | 'saved' | 'bell' | 'profile' | 'shield' }) {
  const paths = {
    notes: <path d="M6 10h12l4 4h12v19H6zM6 14h16M11 20h18M11 25h14" />,
    discussion: <><path d="M5 8h24v18H17l-7 6v-6H5zM15 14h19v16h-7l-5 5v-5" /><path d="M11 15h10m-10 5h7" /></>,
    saved: <path d="M9 5h22v30l-11-8-11 8zM14 11h12m-12 6h8" />,
    bell: <path d="M10 28h20l-3-4V17c0-5-3-9-7-9s-7 4-7 9v7zM17 32c1 2 5 2 6 0M20 5v3" />,
    profile: <path d="M8 34v-3c0-6 5-10 12-10s12 4 12 10v3H8zM20 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM31 6v7m-3.5-3.5h7" />,
    shield: <path d="M20 5 33 10v11c0 8-6 13-13 15C13 34 7 29 7 21V10zM20 13v11m0 5v1" />,
  };
  return <svg viewBox="0 0 40 40" aria-hidden="true">{paths[name]}</svg>;
}

const navigation = [
  { to: routes.explore, label: 'Explore notes', icon: 'notes' },
  { to: routes.discussions, label: 'Discussions', icon: 'discussion' },
  { to: routes.saved, label: 'Saved notes', icon: 'saved' },
  { to: routes.notifications, label: 'Notifications', icon: 'bell' },
  { to: routes.profile, label: 'Profile', icon: 'profile' },
  { to: routes.moderation, label: 'Review queue', icon: 'shield' },
] as const;

export function AppShell() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [accountOpen, setAccountOpen] = useState(false);
  const { openUpload } = usePrototypeModal();
  const { account, signedIn } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [affiliation, setAffiliation] = useState<{ university: string; department: string; initials: string } | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const authLinkMode = location.pathname === '/verify-email' ? 'verify' : location.pathname === '/reset-password' ? 'confirm-reset' : null;
  const isExplore = location.pathname === routes.explore || location.pathname.startsWith('/notes/') || authLinkMode !== null;
  const closeAccount = () => { setAccountOpen(false); if (authLinkMode) navigate(routes.explore, { replace: true }); };

  useLayoutEffect(() => {
    document.body.classList.toggle('explore-only', isExplore);
    document.body.classList.toggle('discussions-view', location.pathname.startsWith(routes.discussions));
    document.body.classList.toggle('notifications-view', location.pathname === routes.notifications);
    return () => document.body.classList.remove('explore-only', 'discussions-view', 'notifications-view');
  }, [isExplore, location.pathname]);

  useLayoutEffect(() => {
    const openAccount = () => setAccountOpen(true);
    window.addEventListener('fieldnotes:sign-in-requested', openAccount);
    return () => window.removeEventListener('fieldnotes:sign-in-requested', openAccount);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#282d2c' : '#e7edf0');
    try { localStorage.setItem('fieldnotes-theme', theme); } catch { /* Browser storage may be unavailable. */ }
  }, [theme]);

  useLayoutEffect(() => {
    if (!signedIn) { setUnreadCount(0); setReviewCount(0); return; }
    let active = true;
    const refreshNotifications = () => { notificationsApi.list().then(page => { if (active) setUnreadCount(page.unread_count); }).catch(() => undefined); };
    refreshNotifications();
    window.addEventListener('fieldnotes:notifications-changed', refreshNotifications);
    const refreshModeration = () => { if (account?.roles.includes('moderator') || account?.roles.includes('admin')) moderationApi.cases('open').then(page => { if (active) setReviewCount(page.count); }).catch(() => undefined); };
    refreshModeration();
    window.addEventListener('fieldnotes:moderation-changed', refreshModeration);
    return () => { active = false; window.removeEventListener('fieldnotes:notifications-changed', refreshNotifications); window.removeEventListener('fieldnotes:moderation-changed', refreshModeration); };
  }, [signedIn, account?.id, location.pathname]);

  useLayoutEffect(() => {
    if (!signedIn) { setAffiliation(null); return; }
    let active = true;
    const refreshProfile = () => { profilesApi.me().then(profile => { if (active) { const name = profile.display_name || profile.email.split('@')[0]; setAffiliation({ university: profile.university?.code ?? 'FIELDNOTES', department: profile.department?.code ?? 'STUDY LIBRARY', initials: name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase() }); } }).catch(() => undefined); };
    refreshProfile();
    window.addEventListener('fieldnotes:profile-changed', refreshProfile);
    return () => { active = false; window.removeEventListener('fieldnotes:profile-changed', refreshProfile); };
  }, [signedIn, account?.id]);

  return (
    <div className="app-shell">
      <header className="masthead">
        <NavLink className="brand" to={routes.explore} aria-label="Fieldnotes home"><span className="brand-mark">f<span>✳</span></span><span className="brand-name">fieldnotes</span></NavLink>
        <span className="masthead-center">{affiliation ? `${affiliation.university} / ${affiliation.department}` : 'FIELDNOTES / STUDY LIBRARY'}</span>
        <div className="top-actions">
          <button className="upload-trigger" type="button" onClick={openUpload}><span aria-hidden="true">＋</span> Share note</button>
          <button className="theme-toggle" type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} aria-pressed={theme === 'dark'} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            <svg className="theme-icon theme-icon--moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.8A8.8 8.8 0 0 1 8.2 3.8 8.9 8.9 0 1 0 20.2 15.8Z" /></svg>
            <svg className="theme-icon theme-icon--sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          </button>
          <NavLink className="top-notifications" to={routes.notifications} aria-label={`Notifications, ${unreadCount} new`}><Icon name="bell" />{unreadCount > 0 && <i aria-hidden="true" />}</NavLink>
          <button className="avatar" type="button" aria-label="Open account" onClick={() => setAccountOpen(true)}>{affiliation?.initials ?? 'FN'}</button>
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar" aria-label="Main navigation">
          <div className="sidebar-caption">YOUR DESK</div>
          <nav className="main-nav">
            {navigation.map(({ to, label, icon }) => (
              <NavLink key={to} to={to} end={to === routes.explore} data-view={to === routes.profile ? 'user-profile' : to.slice(1) || 'explore'} className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}${to === routes.moderation ? ' review-link' : ''}`} aria-label={label}><Icon name={icon} /><span>{label}</span>{to === routes.notifications && unreadCount > 0 && <em>{unreadCount}</em>}{to === routes.moderation && reviewCount > 0 && <em>{reviewCount}</em>}</NavLink>
            ))}
          </nav>
          <div className="sidebar-bottom"><p>FIELDNOTES<br />STUDY LIBRARY</p></div>
        </aside>
        <div className="paper-stage"><div className="paper-window"><div className="window-bar"><span><span aria-hidden="true">✳</span> STUDY LIBRARY</span><span>{affiliation ? `${affiliation.university} / ${affiliation.department}` : 'FIELDNOTES'}</span></div><main id="mainContent" className={isExplore ? 'search-only' : undefined} tabIndex={-1}><Outlet /></main></div></div>
      </div>
      {(accountOpen || authLinkMode) && <AuthDialog initialMode={authLinkMode ?? 'login'} initialToken={new URLSearchParams(location.search).get('token') ?? ''} onLinkComplete={() => setAccountOpen(true)} onClose={closeAccount} />}
    </div>
  );
}
