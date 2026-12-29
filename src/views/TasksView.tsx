import React, { useMemo, useState } from 'react';
import {
  Plus,
  List,
  Columns3,
  CheckCircle2,
  Circle,
  Repeat,
  Bell,
  Clock,
  CheckSquare,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Priority, TaskStatus } from '../types';
import { CategoryBadge, PRIORITY_META, RECURRENCE_LABEL, STATUS_META } from '../components/CategoryBadge';
import { AttachmentCountChip } from '../components/FileAttachments';
import { formatRelativeDayTr, todayStr } from '../utils/id';

const COLUMNS: TaskStatus[] = ['yapilacak', 'devam', 'beklemede', 'tamamlandi'];

export const TasksView: React.FC = () => {
  const { data, searchQuery, getCategory, openNewTask, openEditTask, toggleTaskDone, upsertTask, deleteTask } = useApp();
  const [layout, setLayout] = useState<'list' | 'board'>('list');
  const [filterCat, setFilterCat] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [showCompleted, setShowCompleted] = useState(true);
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority' | 'updated'>('dueDate');

  const today = todayStr();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const prioOrder: Record<Priority, number> = { kritik: 0, yuksek: 1, orta: 2, dusuk: 3 };
    return data.tasks
      .filter((t) => {
        if (filterCat !== 'all' && t.categoryId !== filterCat) return false;
        if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
        if (layout === 'list' && !showCompleted && t.status === 'tamamlandi') return false;
        if (q) {
          const hay = `${t.title} ${t.description} ${t.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'tamamlandi' && b.status !== 'tamamlandi') return 1;
        if (a.status !== 'tamamlandi' && b.status === 'tamamlandi') return -1;
        if (sortBy === 'priority') return prioOrder[a.priority] - prioOrder[b.priority];
        if (sortBy === 'updated') return b.updatedAt.localeCompare(a.updatedAt);
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
      });
  }, [data.tasks, filterCat, filterPriority, showCompleted, searchQuery, sortBy, layout]);

  const renderTaskCard = (task: (typeof data.tasks)[number], compact = false) => {
    const cat = getCategory(task.categoryId);
    const prio = PRIORITY_META[task.priority];
    const done = task.status === 'tamamlandi';
    const overdue = !done && task.dueDate && task.dueDate < today;
    const subDone = task.subtasks.filter((s) => s.done).length;

    return (
      <div
        key={task.id}
        className={`surface-card p-3.5 hover:border-indigo-300 dark:hover:border-indigo-700 transition flex items-start gap-3 ${
          done ? 'opacity-65' : ''
        }`}
      >
        <button
          onClick={() => toggleTaskDone(task.id)}
          className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-500 transition cursor-pointer"
        >
          {done ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5" />}
        </button>

        <div className="min-w-0 flex-1 cursor-pointer" onClick={() => openEditTask(task)}>
          <div className="flex items-start justify-between gap-2">
            <p className={`text-sm font-semibold leading-snug ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
              {task.title}
            </p>
            {!compact && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${STATUS_META[task.status].badge}`}>
                {STATUS_META[task.status].label}
              </span>
            )}
          </div>

          {!compact && task.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{task.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 mt-2">
            <CategoryBadge category={cat} />
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${prio.bg} ${prio.color}`}>
              {prio.label}
            </span>
            {task.dueDate && (
              <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${overdue ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'}`}>
                <Clock className="w-3 h-3" />
                {formatRelativeDayTr(task.dueDate)}
                {task.dueTime ? ` ${task.dueTime}` : ''}
              </span>
            )}
            {task.subtasks.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <CheckSquare className="w-3 h-3" />
                {subDone}/{task.subtasks.length}
              </span>
            )}
            {task.recurrence !== 'yok' && (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-indigo-500" title={`Tekrar: ${RECURRENCE_LABEL[task.recurrence]}`}>
                <Repeat className="w-3 h-3" />
              </span>
            )}
            {task.reminderAt && (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-500" title="Hatırlatıcı aktif">
                <Bell className="w-3 h-3" />
              </span>
            )}
            <AttachmentCountChip count={task.attachmentIds.length} />
          </div>
        </div>

        {!compact && (
          <button
            onClick={() => deleteTask(task.id)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer shrink-0"
            title="Sil"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Görevler</h2>
          <p className="text-sm text-slate-500">
            İş, tez, gitar, spor, kitap ve kişisel gelişim görevlerinizi yönetin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
            <button
              onClick={() => setLayout('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                layout === 'list' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Liste
            </button>
            <button
              onClick={() => setLayout('board')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                layout === 'board' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" /> Kanban
            </button>
          </div>
          <button
            onClick={() => openNewTask(filterCat === 'all' ? undefined : filterCat)}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" /> Yeni Görev
          </button>
        </div>
      </div>

      {/* Category Pills & Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilterCat('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
            filterCat === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Tümü ({data.tasks.length})
        </button>
        {data.categories.map((cat) => {
          const count = data.tasks.filter((t) => t.categoryId === cat.id && t.status !== 'tamamlandi').length;
          const active = filterCat === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setFilterCat(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              style={active ? { backgroundColor: cat.color } : undefined}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: active ? '#ffffff' : cat.color }}
              />
              {cat.name}
              <span className="opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          className="input-field w-auto py-2 text-xs"
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
        >
          <option value="all">Tüm Öncelikler</option>
          <option value="kritik">Kritik</option>
          <option value="yuksek">Yüksek</option>
          <option value="orta">Orta</option>
          <option value="dusuk">Düşük</option>
        </select>

        <select
          className="input-field w-auto py-2 text-xs"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'dueDate' | 'priority' | 'updated')}
        >
          <option value="dueDate">Tarihe Göre Sırala</option>
          <option value="priority">Önceliğe Göre Sırala</option>
          <option value="updated">Son Güncelleme</option>
        </select>

        {layout === 'list' && (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer ml-auto">
            <input
              type="checkbox"
              checked={showCompleted}
              onChange={(e) => setShowCompleted(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            Tamamlananları göster
          </label>
        )}
      </div>

      {/* Content */}
      {layout === 'list' ? (
        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <div className="surface-card py-14 text-center space-y-2">
              <p className="text-sm font-medium text-slate-500">Bu filtreye uygun görev bulunamadı.</p>
              <button onClick={() => openNewTask(filterCat === 'all' ? undefined : filterCat)} className="btn-secondary text-xs">
                <Plus className="w-3.5 h-3.5" /> Yeni görev oluştur
              </button>
            </div>
          ) : (
            filtered.map((t) => renderTaskCard(t))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col);
            return (
              <div
                key={col}
                className="rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/80 p-3 space-y-2.5 min-h-[200px]"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${STATUS_META[col].dot}`} />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {STATUS_META[col].label}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-500">
                    {colTasks.length}
                  </span>
                </div>
                {colTasks.map((t) => (
                  <div key={t.id} className="space-y-1">
                    {renderTaskCard(t, true)}
                    <div className="flex items-center justify-end gap-1 px-1">
                      {COLUMNS.filter((c) => c !== col).map((targetCol) => (
                        <button
                          key={targetCol}
                          onClick={() =>
                            upsertTask({
                              ...t,
                              status: targetCol,
                              completedAt: targetCol === 'tamamlandi' ? new Date().toISOString() : undefined,
                            })
                          }
                          className="text-[10px] px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-800/80 text-slate-500 hover:text-indigo-600 cursor-pointer"
                          title={`${STATUS_META[targetCol].label} sütununa taşı`}
                        >
                          → {STATUS_META[targetCol].label.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
