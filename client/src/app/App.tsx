import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from './AppShell';
import { routes } from './routes';
import { ModerationPage } from '../features/moderation/ModerationPage';
import { NotificationsPage } from '../features/notifications/NotificationsPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { SavedPage } from '../features/saved/SavedPage';
import { ExplorePage } from '../features/explore/ExplorePage';
import { DiscussionsPage } from '../features/discussions/DiscussionsPage';
import { AuthPage } from '../features/auth/AuthPage';
import { useAuth } from '../features/auth/AuthProvider';

export function App() {
  const { signedIn, restoring } = useAuth();
  if (restoring) return null;
  if (!signedIn) return <AuthPage />;

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path={routes.explore} element={<ExplorePage />} />
        <Route path="/notes/:noteId" element={<ExplorePage />} />
        <Route path={routes.discussions} element={<DiscussionsPage />} />
        <Route path="/discussions/:topicId" element={<DiscussionsPage />} />
        <Route path={routes.saved} element={<SavedPage />} />
        <Route path={routes.notifications} element={<NotificationsPage />} />
        <Route path={routes.profile} element={<ProfilePage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
        <Route path={routes.moderation} element={<ModerationPage />} />
        <Route path="/moderation/cases/:caseId" element={<ModerationPage />} />
      </Route>
      <Route path="*" element={<Navigate to={routes.explore} replace />} />
    </Routes>
  );
}
