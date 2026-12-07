import type { CommentInput, LikeResult, NoteCard, NoteComment, NoteDetail, NoteMetadataInput, OwnNoteCard, Page, SaveResult, SavedNoteEntry } from '../../../../contracts/api';
import { authSession } from '../auth/session';
import { allPages, apiPath } from '../../shared/api/query';

const base = '/api/v1/notes/';
const note = (id: string) => `${base}${encodeURIComponent(id)}/`;

export interface NoteFilters { q?: string; university?: string; department?: string; subject?: string; publisher?: string; order?: 'recent' | 'liked'; offset?: number }
export const notesApi = {
  explore: (filters: NoteFilters = {}) => authSession.request<Page<NoteCard>>(apiPath(base, { ...filters, limit: 30 })),
  detail: (id: string) => authSession.request<NoteDetail>(note(id)),
  pdf: (id: string) => authSession.requestBlob(`${note(id)}pdf/`),
  comments: (id: string) => allPages(offset => authSession.request<Page<NoteComment>>(apiPath(`${note(id)}comments/`, { limit: 100, offset }))),
  comment: (id: string, input: CommentInput) => authSession.request<NoteComment>(`${note(id)}comments/`, { method: 'POST', json: input }),
  like: (id: string, liked: boolean) => authSession.request<LikeResult>(`${note(id)}like/`, { method: liked ? 'DELETE' : 'POST' }),
  save: (id: string, saved: boolean) => authSession.request<SaveResult>(`${note(id)}save/`, { method: saved ? 'DELETE' : 'POST' }),
  mine: () => allPages(offset => authSession.request<Page<OwnNoteCard>>(apiPath(`${base}me/`, { limit: 100, offset }))),
  saved: () => allPages(offset => authSession.request<Page<SavedNoteEntry>>(apiPath(`${base}me/saved/`, { limit: 100, offset }))),
  createDraft: (input: NoteMetadataInput) => authSession.request<NoteDetail>(`${base}me/`, { method: 'POST', json: input }),
  update: (id: string, input: NoteMetadataInput) => authSession.request<NoteDetail>(`${base}me/${encodeURIComponent(id)}/`, { method: 'PATCH', json: input }),
  uploadPdf: (id: string, pdf: File) => {
    const form = new FormData(); form.set('pdf', pdf);
    return authSession.request<{ pdf: NoteDetail['pdf'] }>(`${base}me/${encodeURIComponent(id)}/pdf/`, { method: 'POST', body: form });
  },
  publish: (id: string) => authSession.request<NoteDetail>(`${base}me/${encodeURIComponent(id)}/publish/`, { method: 'POST' }),
};
