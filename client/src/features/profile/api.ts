import type { OwnProfile, ProfileUpdate, PublicProfile } from '../../../../contracts/api';
import { authSession } from '../auth/session';

const base = '/api/v1/profiles/';
export const profilesApi = {
  me: () => authSession.request<OwnProfile>(`${base}me/`),
  update: (input: ProfileUpdate) => authSession.request<OwnProfile>(`${base}me/`, { method: 'PATCH', json: input }),
  public: (id: string) => authSession.request<PublicProfile>(`${base}${encodeURIComponent(id)}/`),
  avatar: () => authSession.requestBlob(`${base}me/avatar/`),
  uploadAvatar: (image: File) => { const form = new FormData(); form.set('avatar', image); return authSession.request<{ avatar_url: string }>(`${base}me/avatar/`, { method: 'POST', body: form }); },
  deleteAvatar: () => authSession.request<{ avatar_url: null }>(`${base}me/avatar/`, { method: 'DELETE' }),
};
