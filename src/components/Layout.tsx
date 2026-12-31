import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  CalendarDays,
  GraduationCap,
  Activity,
  Bell,
  FolderOpen,
  Settings,
  Plus,
  Search,
  Sun,
  Moon,
  Cloud,
  CloudOff,
  RefreshCw,
  Timer,
  AlertTriangle,
  Menu,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ViewId } from '../types';

const NAV_ITEMS: { id: ViewId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Genel Bakış', shortLabel: 'Özet', icon: LayoutDashboard },
  { id: 'tasks', label: 'Görevler', shortLabel: 'Görev', icon: CheckSquare },
  { id: 'planner', label: 'Planlayıcı', shortLabel: 'Plan', icon: CalendarDays },
  { id: 'thesis', label: 'Yüksek Lisans Tezi', shortLabel: 'Tez', icon: GraduationCap },
  { id: 'trackers', label: 'Aktiviteler & Takip', shortLabel: 'Takip', icon: Activity },
  { id: 'reminders', label: 'Hatırlatıcılar', shortLabel: 'Uyarı', icon: Bell },
  { id: 'files', label: 'Dosyalar & Notlar', shortLabel: 'Dosya', icon: FolderOpen },
  { id: 'settings', label: 'Drive & Ayarlar', shortLabel: 'Ayar', icon: Settings },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    data,
    settings,
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    syncStatus,
    syncWithGoogleDrive,
    isDriveConnected,
    setQuickAddOpen,
    setTimerOpen,
    updateSettings,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeRemindersCount = useMemo(
    () => data.reminders.filter((r) => !r.done).length,
    [data.reminders]
  );

  const openTasksCount = useMemo(
    () => data.tasks.filter((t) => t.status !== 'tamamlandi').length,
    [data.tasks]
  );

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => {
    updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const renderSyncPill = () => {
    const labelMap = {
      idle: isDriveConnected ? 'Drive Eşitle' : 'Drive Bağla',
      syncing: 'Eşitleniyor...',
      synced: 'Drive Güncel',
      offline: 'Çevrimdışı',
      error: 'Senkron Hatası',
      conflict: 'Çakışma Var',
    };
    const styleMap = {
      idle: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
      syncing: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300',
      synced: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300',
      offline: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300',
      error: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300',
      conflict: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200',
    };
    return (
      <button
        onClick={() => {
          if (settings.googleClientId && syncStatus !== 'syncing') {
            syncWithGoogleDrive(true);
          } else {
            setActiveView('settings');
          }
        }}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer hover:opacity-90 ${styleMap[syncStatus]}`}
        title={isDriveConnected ? 'Google Drive ile şimdi eşitle' : 'Google Drive ayarlarını aç'}
      >
        {syncStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
        {syncStatus === 'synced' && <Cloud className="w-3.5 h-3.5" />}
        {syncStatus === 'offline' && <CloudOff className="w-3.5 h-3.5" />}
        {(syncStatus === 'error' || syncStatus === 'conflict') && <AlertTriangle className="w-3.5 h-3.5" />}
        {syncStatus === 'idle' && <Cloud className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline">{labelMap[syncStatus]}</span>
      </button>
    );
  };

  const NavList = (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              setActiveView(item.id);
              setMobileMenuOpen(false);
            }}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
              active
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate flex-1 text-left">{item.label}</span>
            {item.id === 'tasks' && openTasksCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {openTasksCount}
              </span>
            )}
            {item.id === 'reminders' && activeRemindersCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-white/20 text-white' : 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-300'
                }`}
              >
                {activeRemindersCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/95 z-30">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100 dark:border-slate-800/80">
          <img src="./icon.svg" alt="Kişisel Asistan" className="w-9 h-9 rounded-xl shadow-sm shrink-0" />
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              Kişisel Asistan
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Planlayıcı · Tez · Drive
            </p>
          </div>
        </div>

        <div className="px-3 pt-4 pb-2">
          <button onClick={() => setQuickAddOpen(true)} className="btn-primary w-full">
            <Plus className="w-4 h-4" /> Hızlı Ekle
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">{NavList}</div>

        {/* Life Areas Legend */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Yaşam Alanları ({data.categories.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {data.categories.slice(0, 6).map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c.color }} />
                {c.name}
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[82vw] bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col animate-fade-in">
            <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <img src="./icon.svg" alt="Kişisel Asistan" className="w-8 h-8 rounded-lg" />
                <span className="font-bold text-sm">Kişisel Asistan</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-lg text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">{NavList}</div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 flex items-center gap-3 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/85 dark:bg-slate-950/80 backdrop-blur-md">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            aria-label="Menü"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Görev, tez, kitap veya not ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-transparent focus:border-indigo-400 focus:bg-white dark:focus:bg-slate-950 text-sm outline-none transition"
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            {renderSyncPill()}
            <button
              onClick={() => setTimerOpen(true)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
              title="Odak Zamanlayıcı & Gitar Metronomu"
            >
              <Timer className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveView('reminders')}
              className="relative p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
              title="Hatırlatıcılar"
            >
              <Bell className="w-4 h-4" />
              {activeRemindersCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
              title={isDark ? 'Açık Tema' : 'Koyu Tema'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setQuickAddOpen(true)}
              className="lg:hidden btn-primary p-2 rounded-xl"
              title="Hızlı Ekle"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe">
        <div className="grid grid-cols-5 h-14">
          {(['dashboard', 'tasks', 'planner', 'thesis', 'trackers'] as ViewId[]).map((vid) => {
            const item = NAV_ITEMS.find((x) => x.id === vid)!;
            const Icon = item.icon;
            const active = activeView === vid;
            return (
              <button
                key={vid}
                onClick={() => setActiveView(vid)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                  active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
