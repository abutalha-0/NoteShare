import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface PublishedNote { id: string; title: string; description: string; code: string; category: string; body: string; author: string }
export interface DemoReport { id: string; title: string; reason: string; reports: number }
interface NoteDemoState { saved: string[]; likes: string[]; published: PublishedNote[]; reports: DemoReport[]; toggleSaved: (id: string) => void; toggleLike: (id: string) => void; addPublished: (note: PublishedNote) => void; addReport: (report: DemoReport) => void; resolveReport: (id: string) => void }
const Context = createContext<NoteDemoState | null>(null);
const storageKey = 'fieldnotes-react-demo-v1';

const initialReports = [{ id: 'flag-1', title: 'Linear Algebra Final Exam Answer Key 2024', reason: 'Potential copyrighted exam material', reports: 2 }];
function initialState(): { saved: string[]; likes: string[]; published: PublishedNote[]; reports: DemoReport[] } {
  try { const value = JSON.parse(localStorage.getItem(storageKey) ?? '{}'); return { saved: Array.isArray(value.saved) ? value.saved : [], likes: Array.isArray(value.likes) ? value.likes : [], published: Array.isArray(value.published) ? value.published : [], reports: Array.isArray(value.reports) ? value.reports : initialReports }; }
  catch { return { saved: [], likes: [], published: [], reports: initialReports }; }
}

export function NoteDemoProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState(initialState);
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* Storage may be unavailable. */ } }, [value]);
  const toggle = (field: 'saved' | 'likes', id: string) => setValue(current => ({ ...current, [field]: current[field].includes(id) ? current[field].filter(item => item !== id) : [...current[field], id] }));
  return <Context.Provider value={{ ...value, toggleSaved: id => toggle('saved', id), toggleLike: id => toggle('likes', id), addPublished: note => setValue(current => ({ ...current, published: [...current.published, note] })), addReport: report => setValue(current => ({ ...current, reports: [...current.reports, report] })), resolveReport: id => setValue(current => ({ ...current, reports: current.reports.filter(report => report.id !== id) })) }}>{children}</Context.Provider>;
}

export function useNoteDemo() { const value = useContext(Context); if (!value) throw new Error('NoteDemoProvider missing'); return value; }
