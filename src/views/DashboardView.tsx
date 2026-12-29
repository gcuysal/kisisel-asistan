import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  GraduationCap,
  BookOpen,
  Music,
  Dumbbell,
  Bell,
  ArrowRight,
  CalendarClock,
  Flame,
  Sparkles,
  Cloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  addDaysStr,
  computeStreak,
  daysBetween,
  formatDateTr,
  formatMinutes,
  formatRelativeDayTr,
  isDateInCurrentWeek,
  todayStr,
} from '../utils/id';
import { CategoryBadge, PRIORITY_META } from '../components/CategoryBadge';
import { ProgressRing, WeeklyBarChart } from '../components/MiniChart';
import { AttachmentCountChip } from '../components/FileAttachments';
import { getGitarOkulumTodayKey } from '../utils/gitarOkulum';

export const DashboardView: React.FC = () => {
  const {
    data,
    settings,
    getCategory,
    setActiveView,
    setActiveTrackerTab,
    openNewTask,
    openEditTask,
    toggleTaskDone,
    toggleReminderDone,
    isDriveConnected,
  } = useApp();

  const today = todayStr();

  const todayTasks = useMemo(
    () =>
      data.tasks
        .filter((t) => t.status !== 'tamamlandi' && (!t.dueDate || t.dueDate <= today))
        .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
        .slice(0, 6),
    [data.tasks, today]
  );

  const completedToday = useMemo(
    () => data.tasks.filter((t) => t.completedAt?.slice(0, 10) === today).length,
    [data.tasks, today]
  );

  const todayEvents = useMemo(
    () =>
      data.plannerEvents
        .filter((e) => e.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [data.plannerEvents, today]
  );

  const thesisProgress = useMemo(() => {
    const ms = data.thesis.milestones;
    if (ms.length === 0) return 0;
    return Math.round(ms.reduce((acc, m) => acc + m.progress, 0) / ms.length);
  }, [data.thesis.milestones]);

  const thesisDaysLeft = data.thesis.targetDate ? daysBetween(today, data.thesis.targetDate) : null;

  const activeBook = useMemo(
    () => data.books.find((b) => b.status === 'okuyorum') || data.books[0],
    [data.books]
  );

  const weeklyGuitarMins = useMemo(
    () =>
      data.guitarSessions
        .filter((s) => isDateInCurrentWeek(s.date))
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [data.guitarSessions]
  );

  const weeklyWorkoutMins = useMemo(
    () =>
      data.workouts
        .filter((w) => isDateInCurrentWeek(w.date))
        .reduce((sum, w) => sum + w.durationMinutes, 0),
    [data.workouts]
  );

  const guitarStreak = useMemo(
    () => computeStreak(data.guitarSessions.map((s) => s.date)),
    [data.guitarSessions]
  );
  const goDoneTodayCount = (data.gitarOkulum?.gdone?.[getGitarOkulumTodayKey()] || []).length;

  const sportStreak = useMemo(
    () => computeStreak(data.workouts.map((w) => w.date)),
    [data.workouts]
  );

  const upcomingReminders = useMemo(
    () =>
      data.reminders
        .filter((r) => !r.done)
        .sort((a, b) => (a.snoozedUntil || a.triggerAt).localeCompare(b.snoozedUntil || b.triggerAt))
        .slice(0, 4),
    [data.reminders]
  );

  const last7DaysChart = useMemo(() => {
    const labels = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    return Array.from({ length: 7 }).map((_, i) => {
      const d = addDaysStr(today, i - 6);
      const dayIdx = new Date(`${d}T12:00:00`).getDay();
      const mins =
        data.guitarSessions.filter((s) => s.date === d).reduce((sum, s) => sum + s.durationMinutes, 0) +
        data.workouts.filter((w) => w.date === d).reduce((sum, w) => sum + w.durationMinutes, 0) +
        data.growthEntries.filter((g) => g.date === d).reduce((sum, g) => sum + (g.durationMinutes || 0), 0);
      return {
        label: labels[dayIdx],
        value: mins,
        color: d === today ? '#4f46e5' : '#6366f1',
        tooltip: `${formatDateTr(d, { day: 'numeric', month: 'short' })}: ${formatMinutes(mins)}`,
      };
    });
  }, [data.guitarSessions, data.workouts, data.growthEntries, today]);

  const openTotal = data.tasks.filter((t) => t.status !== 'tamamlandi').length;
  const donePct = openTotal + completedToday > 0 ? (completedToday / (openTotal + completedToday)) * 100 : 100;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-teal-600 text-white p-6 sm:p-7 shadow-lg shadow-indigo-600/15">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-56 h-56 rounded-full bg-teal-300/15 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-100/90">
              {formatDateTr(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">
              {greeting}{settings.userDisplayName && settings.userDisplayName !== 'Kullanıcı' ? `, ${settings.userDisplayName}` : ''}
            </h2>
            <p className="text-sm text-indigo-100 mt-1.5 max-w-xl">
              Bugün için <span className="font-bold text-white">{todayTasks.length} öncelikli görev</span>,{' '}
              <span className="font-bold text-white">{todayEvents.length} plan bloğu</span> ve{' '}
              <span className="font-bold text-white">{upcomingReminders.length} aktif hatırlatıcı</span> görünüyor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => openNewTask()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-semibold text-sm shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Yeni Görev
            </button>
            <button
              onClick={() => setActiveView('settings')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm backdrop-blur transition cursor-pointer"
            >
              <Cloud className="w-4 h-4" />
              {isDriveConnected ? 'Drive Bağlı' : 'Drive’a Bağla'}
            </button>
          </div>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          onClick={() => setActiveView('thesis')}
          className="surface-card p-4 flex items-center gap-4 hover:border-violet-300 dark:hover:border-violet-700 transition cursor-pointer"
        >
          <ProgressRing value={thesisProgress} color="#7c3aed" size={68} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 whitespace-nowrap">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" /> Tez İlerlemesi
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
              {data.thesis.milestones.filter((m) => m.status === 'tamamlandi').length}/{data.thesis.milestones.length} Aşama
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {thesisDaysLeft !== null ? (thesisDaysLeft >= 0 ? `Teslime ${thesisDaysLeft} gün` : `${Math.abs(thesisDaysLeft)} gün geçti`) : 'Tarih belirlenmedi'}
            </p>
          </div>
        </div>

        <div
          onClick={() => {
            setActiveTrackerTab('gitar');
            setActiveView('trackers');
          }}
          className="surface-card p-4 flex items-center gap-4 hover:border-amber-300 dark:hover:border-amber-700 transition cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Music className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Gitar Çalışma (Hafta)</p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              {formatMinutes(weeklyGuitarMins)}
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 whitespace-nowrap">
              <Flame className="w-3.5 h-3.5 text-orange-500 shrink-0" /> {guitarStreak} gün · Okul {goDoneTodayCount}/3
            </p>
          </div>
        </div>

        <div
          onClick={() => {
            setActiveTrackerTab('spor');
            setActiveView('trackers');
          }}
          className="surface-card p-4 flex items-center gap-4 hover:border-rose-300 dark:hover:border-rose-700 transition cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Dumbbell className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Spor (Bu Hafta)</p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              {formatMinutes(weeklyWorkoutMins)}
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <Flame className="w-3.5 h-3.5 text-orange-500" /> {sportStreak} günlük seri
            </p>
          </div>
        </div>

        <div
          onClick={() => {
            setActiveTrackerTab('kitap');
            setActiveView('trackers');
          }}
          className="surface-card p-4 flex items-center gap-4 hover:border-pink-300 dark:hover:border-pink-700 transition cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-pink-600 dark:text-pink-400">Şu An Okunan</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
              {activeBook ? activeBook.title : 'Kitap eklenmedi'}
            </p>
            {activeBook && activeBook.totalPages > 0 ? (
              <div className="mt-1.5">
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-pink-500 transition-all"
                    style={{ width: `${Math.min(100, Math.round((activeBook.currentPage / activeBook.totalPages) * 100))}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {activeBook.currentPage}/{activeBook.totalPages} sayfa
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 mt-0.5">{data.books.length} kitap kayıtlı</p>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Today's Tasks + Weekly Chart */}
        <div className="lg:col-span-2 space-y-5">
          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Öncelikli & Bugünkü Görevler
                </h3>
                <p className="text-xs text-slate-500">
                  Tamamlanan bugün: {completedToday} · Açık toplam: {openTotal}
                </p>
              </div>
              <button
                onClick={() => setActiveView('tasks')}
                className="btn-ghost text-xs text-indigo-600 dark:text-indigo-400"
              >
                Tümü <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {todayTasks.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Bugün için bekleyen görev yok. Harika gidiyorsunuz!
              </div>
            ) : (
              <div className="space-y-2">
                {todayTasks.map((task) => {
                  const cat = getCategory(task.categoryId);
                  const prio = PRIORITY_META[task.priority];
                  const overdue = task.dueDate && task.dueDate < today;
                  return (
                    <div
                      key={task.id}
                      className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition group"
                    >
                      <button
                        onClick={() => toggleTaskDone(task.id)}
                        className="mt-0.5 text-slate-400 hover:text-emerald-500 transition cursor-pointer shrink-0"
                        title="Tamamlandı olarak işaretle"
                      >
                        {task.status === 'tamamlandi' ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>
                      <div
                        className="min-w-0 flex-1 cursor-pointer"
                        onClick={() => openEditTask(task)}
                      >
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                          <CategoryBadge category={cat} />
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${prio.bg} ${prio.color}`}>
                            {prio.label}
                          </span>
                          {task.dueDate && (
                            <span
                              className={`text-[11px] font-medium ${
                                overdue ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {formatRelativeDayTr(task.dueDate)}
                              {task.dueTime ? ` · ${task.dueTime}` : ''}
                            </span>
                          )}
                          <AttachmentCountChip count={task.attachmentIds.length} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  Son 7 Gün Aktivite Süresi
                </h3>
                <p className="text-xs text-slate-500">
                  Gitar çalışma + Spor + Kişisel gelişim toplam dakikaları
                </p>
              </div>
              <ProgressRing value={donePct} size={52} strokeWidth={5} color="#10b981" />
            </div>
            <WeeklyBarChart data={last7DaysChart} />
          </div>
        </div>

        {/* Right: Today's Schedule + Reminders */}
        <div className="space-y-5">
          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-indigo-500" /> Bugünkü Plan
              </h3>
              <button
                onClick={() => setActiveView('planner')}
                className="btn-ghost text-xs text-indigo-600 dark:text-indigo-400"
              >
                Takvim <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {todayEvents.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Bugün için planlanmış zaman bloğu yok.
              </p>
            ) : (
              <div className="space-y-2.5">
                {todayEvents.map((ev) => {
                  const cat = getCategory(ev.categoryId);
                  return (
                    <div
                      key={ev.id}
                      onClick={() => setActiveView('planner')}
                      className="flex gap-3 p-3 rounded-xl border-l-4 bg-slate-50/80 dark:bg-slate-800/40 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/70 transition"
                      style={{ borderLeftColor: cat?.color || '#4f46e5' }}
                    >
                      <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 shrink-0 pt-0.5">
                        <div>{ev.startTime}</div>
                        <div className="opacity-60">{ev.endTime}</div>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {ev.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {cat?.name}{ev.notes ? ` · ${ev.notes}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-rose-500" /> Hatırlatıcılar
              </h3>
              <button
                onClick={() => setActiveView('reminders')}
                className="btn-ghost text-xs text-indigo-600 dark:text-indigo-400"
              >
                Yönet <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {upcomingReminders.length === 0 ? (
              <p className="text-sm text-slate-500 py-5 text-center">Aktif hatırlatıcı yok.</p>
            ) : (
              <div className="space-y-2">
                {upcomingReminders.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40"
                  >
                    <button
                      onClick={() => toggleReminderDone(r.id)}
                      className="mt-0.5 text-slate-400 hover:text-emerald-500 cursor-pointer shrink-0"
                    >
                      <Circle className="w-4 h-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {r.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {new Date(r.snoozedUntil || r.triggerAt).toLocaleString('tr-TR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
