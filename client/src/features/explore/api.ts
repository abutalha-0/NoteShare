import type { CommentInput, LikeResult, NoteCard, NoteComment, NoteDetail, NoteMetadataInput, OwnNoteCard, Page, SaveResult, SavedNoteEntry } from '../../../../contracts/api';
import { authSession } from '../auth/session';
import { apiPath } from '../../shared/api/query';

const base = '/api/v1/notes/';
const note = (id: string) => `${base}${encodeURIComponent(id)}/`;

export interface NoteFilters { q?: string; university?: string; department?: string; subject?: string; order?: 'recent' | 'liked'; offset?: number }
export const notesApi = {
  explore: (filters: NoteFilters = {}) => authSession.request<Page<NoteCard>>(apiPath(base, { ...filters, limit: 30 })),
  detail: (id: string) => authSession.request<NoteDetail>(note(id)),
  pdf: (id: string) => authSession.requestBlob(`${note(id)}pdf/`),
  comments: (id: string, offset = 0) => authSession.request<Page<NoteComment>>(apiPath(`${note(id)}comments/`, { limit: 100, offset })),
  comment: (id: string, input: CommentInput) => authSession.request<NoteComment>(`${note(id)}comments/`, { method: 'POST', json: input }),
  like: (id: string, liked: boolean) => authSession.request<LikeResult>(`${note(id)}like/`, { method: liked ? 'DELETE' : 'POST' }),
  save: (id: string, saved: boolean) => authSession.request<SaveResult>(`${note(id)}save/`, { method: saved ? 'DELETE' : 'POST' }),
  mine: () => authSession.request<Page<OwnNoteCard>>(`${base}me/`),
  saved: () => authSession.request<Page<SavedNoteEntry>>(`${base}me/saved/`),
  createDraft: (input: NoteMetadataInput) => authSession.request<NoteDetail>(`${base}me/`, { method: 'POST', json: input }),
  uploadPdf: (id: string, pdf: File) => {
    const form = new FormData(); form.set('pdf', pdf);
    return authSession.request<NoteDetail>(`${base}me/${encodeURIComponent(id)}/pdf/`, { method: 'POST', body: form });
  },
  publish: (id: string) => authSession.request<NoteDetail>(`${base}me/${encodeURIComponent(id)}/publish/`, { method: 'POST' }),
};
