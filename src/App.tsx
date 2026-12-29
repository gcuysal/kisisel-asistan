import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { TaskModal } from './components/TaskModal';
import { QuickAddModal } from './components/QuickAddModal';
import { FocusTimerModal } from './components/FocusTimer';
import { SyncBannerAndToasts } from './components/SyncBanner';
import { DashboardView } from './views/DashboardView';
import { TasksView } from './views/TasksView';
import { PlannerView } from './views/PlannerView';
import { ThesisView } from './views/ThesisView';
import { TrackersView } from './views/TrackersView';
import { RemindersView } from './views/RemindersView';
import { FilesNotesView } from './views/FilesNotesView';
import { SettingsView } from './views/SettingsView';

const AppShell: React.FC = () => {
  const { ready, activeView } = useApp();

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        <img src="./icon.svg" alt="Kişisel Asistan" className="w-12 h-12 rounded-2xl shadow-md animate-pulse" />
        <p className="text-sm font-medium">Kişisel Asistan hazırlanıyor...</p>
      </div>
    );
  }

  return (
    <Layout>
      {activeView === 'dashboard' && <DashboardView />}
      {activeView === 'tasks' && <TasksView />}
      {activeView === 'planner' && <PlannerView />}
      {activeView === 'thesis' && <ThesisView />}
      {activeView === 'trackers' && <TrackersView />}
      {activeView === 'reminders' && <RemindersView />}
      {activeView === 'files' && <FilesNotesView />}
      {activeView === 'settings' && <SettingsView />}

      <TaskModal />
      <QuickAddModal />
      <FocusTimerModal />
      <SyncBannerAndToasts />
    </Layout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
