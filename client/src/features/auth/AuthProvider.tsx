import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import type { CredentialsInput, CurrentAccount } from '../../../../contracts/api';

import { authSession, type AuthSnapshot } from './session';

interface AuthContextValue extends AuthSnapshot {
  login: (credentials: CredentialsInput) => Promise<CurrentAccount>;
  logout: () => Promise<void>;
  request: typeof authSession.request;
  requestBlob: typeof authSession.requestBlob;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(authSession.subscribe, authSession.getSnapshot);
  useEffect(() => { void authSession.restore(); }, []);
  return (
    <AuthContext.Provider value={{ ...snapshot, login: (credentials) => authSession.login(credentials), logout: () => authSession.logout(), request: (path, options) => authSession.request(path, options), requestBlob: (path, options) => authSession.requestBlob(path, options) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
