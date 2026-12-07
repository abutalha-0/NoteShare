import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { App } from './app/App';
import { AuthProvider } from './features/auth/AuthProvider';
import { NoteDemoProvider } from './features/explore/NoteDemoState';
import { ModalProvider } from './app/ModalContext';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider><NoteDemoProvider><ModalProvider><App /></ModalProvider></NoteDemoProvider></AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
