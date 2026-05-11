/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider } from './context';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Plan2D } from './pages/Plan2D';
import { Kanban } from './pages/Kanban';
import { Settings } from './pages/Settings';
import { PlaceholderPage } from './pages/Placeholder';
import { Budget } from './pages/Budget';
import { Documents } from './pages/Documents';
import { Discussions } from './pages/Discussions';
import { Polls } from './pages/Polls';
import { Planning } from './pages/Planning';
import { Page } from './types';
import { Toaster } from 'sonner';

function AppContent() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard onNavigate={setCurrentPage} />;
      case 'plan': return <Plan2D />;
      case 'kanban': return <Kanban />;
      case 'settings': return <Settings />;
      case 'budget': return <Budget onNavigate={setCurrentPage} />;
      case 'ged': return <Documents />;
      case 'discussions': return <Discussions />;
      case 'polls': return <Polls />;
      case 'planning': return <Planning />;
      default: return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      <Toaster position="top-right" richColors />
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

