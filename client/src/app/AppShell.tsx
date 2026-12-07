import { NavLink, Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';

import { routes } from './routes';

type Theme = 'light' | 'dark';

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('fieldnotes-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Storage may be unavailable. */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const items = [
  { to: routes.explore, label: 'Explore notes', icon: '▤', end: true },
  { to: routes.discussions, label: 'Discussions', icon: '▥' },
  { to: routes.saved, label: 'Saved notes', icon: '▣' },
  { to: routes.notifications, label: 'Notifications', icon: '◇' },
  { to: routes.profile, label: 'Profile', icon: '◉' },
  { to: routes.moderation, label: 'Review queue', icon: '✳' },
] as const;

export function AppShell() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#142129' : '#e7edf0');
    try { localStorage.setItem('fieldnotes-theme', theme); } catch { /* Storage may be unavailable. */ }
  }, [theme]);

  return (
    <div className="app-shell">
      <header className="masthead">
        <NavLink className="brand" to={routes.explore} aria-label="Fieldnotes home"><span className="brand-mark">f<span>✳</span></span><span>fieldnotes</span></NavLink>
        <span className="masthead-center">YOUR SHARED STUDY LIBRARY</span>
        <div className="masthead-actions">
          <button className="theme-toggle" type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>{theme === 'light' ? '☾' : '☀'}</button>
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar" aria-label="Main navigation">
          <p className="sidebar-caption">YOUR DESK</p>
          <nav className="main-nav">
            {items.map(({ to, label, icon, ...rest }) => (
              <NavLink key={to} to={to} end={'end' in rest ? rest.end : false} className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`}><span aria-hidden="true" className="nav-icon">{icon}</span><span>{label}</span></NavLink>
            ))}
          </nav>
          <p className="sidebar-footer">FIELDNOTES<br />STUDY TOGETHER</p>
        </aside>
        <div className="paper-stage"><div className="paper-window"><div className="window-bar"><span>✳ &nbsp;STUDY LIBRARY</span><span>FIELDNOTES / 01</span></div><main id="main-content" tabIndex={-1}><Outlet /></main></div></div>
      </div>
    </div>
  );
}
