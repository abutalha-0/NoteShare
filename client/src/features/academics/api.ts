import type { Course, Department, Page, Subject, University } from '../../../../contracts/api';
import { authSession } from '../auth/session';
import { apiPath } from '../../shared/api/query';

const base = '/api/v1/academics/';
const list = <T>(collection: string, filters: Record<string, string | undefined> = {}) =>
  authSession.request<Page<T>>(apiPath(`${base}${collection}/`, { ...filters, limit: 100 }));

export const academicsApi = {
  universities: () => list<University>('universities'),
  departments: (university?: string) => list<Department>('departments', { university }),
  subjects: () => list<Subject>('subjects'),
  courses: (department?: string, subject?: string) => list<Course>('courses', { department, subject }),
};
