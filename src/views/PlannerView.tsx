import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Download,
  CheckCircle2,
  Circle,
  Trash2,
  CalendarDays,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PlannerEvent } from '../types';
import { addDaysStr, createId, formatDateInput, formatDateTr, getStartOfWeek, nowIso, todayStr } from '../utils/id';
import { downloadIcs } from '../utils/ics';
import { Modal } from '../components/Modal';
import { FileAttachments } from '../components/FileAttachments';

const WEEKDAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export const PlannerView: React.FC = () => {
  const { data, getCategory, upsertEvent, deleteEvent, notify } = useApp();
  const [viewMode, setViewMode] = useState<'week' | 'day' | 'month'>('week');
  const [cursorDate, setCursorDate] = useState(todayStr());

  // Event modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlannerEvent | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evCategory, setEvCategory] = useState('is');
  const [evDate, setEvDate] = useState(todayStr());
  const [evStart, setEvStart] = useState('09:00');
  const [evEnd, setEvEnd] = useState('10:00');
  const [evNotes, setEvNotes] = useState('');
  const [evRemBefore, setEvRemBefore] = useState('15');
  const [evAttachments, setEvAttachments] = useState<string[]>([]);
  const [evId, setEvId] = useState('');

  const today = todayStr();

  const openNewEvent = (date: string, start = '09:00') => {
    setEditing(null);
    setEvId(createId('ev'));
    setEvTitle('');
    setEvCategory(data.categories[0]?.id || 'is');
    setEvDate(date);
    setEvStart(start);
    const [h, m] = start.split(':').map(Number);
    setEvEnd(`${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    setEvNotes('');
    setEvRemBefore('15');
    setEvAttachments([]);
    setModalOpen(true);
  };

  const openEditEvent = (ev: PlannerEvent) => {
    setEditing(ev);
    setEvId(ev.id);
    setEvTitle(ev.title);
    setEvCategory(ev.categoryId);
    setEvDate(ev.date);
    setEvStart(ev.startTime);
    setEvEnd(ev.endTime);
    setEvNotes(ev.notes || '');
    setEvRemBefore(String(ev.reminderMinutesBefore ?? 15));
    setEvAttachments(ev.attachmentIds);
    setModalOpen(true);
  };

  const saveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    upsertEvent({
      id: evId,
      title: evTitle.trim(),
      categoryId: evCategory,
      date: evDate,
      startTime: evStart,
      endTime: evEnd,
      notes: evNotes.trim(),
      completed: editing?.completed || false,
      reminderMinutesBefore: Number(evRemBefore),
      attachmentIds: evAttachments,
      updatedAt: nowIso(),
    });
    notify({ type: 'success', title: editing ? 'Plan güncellendi' : 'Plan bloğu eklendi' });
    setModalOpen(false);
  };

  const weekDays = useMemo(() => {
    const start = getStartOfWeek(cursorDate);
    return Array.from({ length: 7 }).map((_, i) => addDaysStr(start, i));
  }, [cursorDate]);

  const monthCells = useMemo(() => {
    const [y, m] = cursorDate.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const startOffset = first.getDay() === 0 ? 6 : first.getDay() - 1;
    const gridStart = new Date(y, m - 1, 1 - startOffset);
    return Array.from({ length: 42 }).map((_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      return {
        date: formatDateInput(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === m - 1,
      };
    });
  }, [cursorDate]);

  const moveCursor = (dir: -1 | 1) => {
    if (viewMode === 'day') setCursorDate(addDaysStr(cursorDate, dir));
    else if (viewMode === 'week') setCursorDate(addDaysStr(cursorDate, dir * 7));
    else {
      const [y, m] = cursorDate.split('-').map(Number);
      const next = new Date(y, m - 1 + dir, 15);
      setCursorDate(formatDateInput(next));
    }
  };

  const eventsForDate = (d: string) =>
    data.plannerEvents.filter((e) => e.date === d).sort((a, b) => a.startTime.localeCompare(b.startTime));

  const tasksForDate = (d: string) =>
    data.tasks.filter((t) => t.dueDate === d && t.status !== 'tamamlandi');

  const thesisForDate = (d: string) =>
    data.thesis.milestones.filter((m) => m.dueDate === d && m.status !== 'tamamlandi');

  const headerLabel = useMemo(() => {
    if (viewMode === 'day') {
      return formatDateTr(cursorDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
    if (viewMode === 'week') {
      return `${formatDateTr(weekDays[0], { day: 'numeric', month: 'short' })} — ${formatDateTr(weekDays[6], { day: 'numeric', month: 'short', year: 'numeric' })}`;
    }
    return formatDateTr(cursorDate, { month: 'long', year: 'numeric' });
  }, [viewMode, cursorDate, weekDays]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Planlayıcı & Takvim</h2>
          <p className="text-sm text-slate-500">
            Zaman blokları oluşturun ve .ics olarak telefon takviminize aktarın.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              downloadIcs(data);
              notify({ type: 'success', title: '.ics takvim dosyası indirildi', message: 'Google/Apple Takvim’e içe aktarabilirsiniz.' });
            }}
            className="btn-secondary text-xs"
          >
            <Download className="w-3.5 h-3.5" /> .ics Aktar
          </button>
          <button onClick={() => openNewEvent(cursorDate)} className="btn-primary">
            <Plus className="w-4 h-4" /> Plan Bloğu
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="surface-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => moveCursor(-1)} className="btn-ghost p-2">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => setCursorDate(today)} className="btn-secondary text-xs py-1.5">
            Bugün
          </button>
          <button onClick={() => moveCursor(1)} className="btn-ghost p-2">
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100 ml-1 capitalize">
            {headerLabel}
          </span>
        </div>

        <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(
            [
              ['day', 'Gün'],
              ['week', 'Hafta'],
              ['month', 'Ay'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setViewMode(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                viewMode === id
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((d, idx) => {
            const isToday = d === today;
            const evs = eventsForDate(d);
            const tks = tasksForDate(d);
            const ths = thesisForDate(d);
            return (
              <div
                key={d}
                className={`surface-card p-3 flex flex-col gap-2 min-h-[210px] ${
                  isToday ? 'ring-2 ring-indigo-500/60 border-indigo-400' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {WEEKDAYS_TR[idx]}
                    </p>
                    <p className={`text-base font-extrabold ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}`}>
                      {Number(d.slice(8, 10))}
                    </p>
                  </div>
                  <button
                    onClick={() => openNewEvent(d)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-500 cursor-pointer"
                    title="Plan ekle"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5 flex-1">
                  {evs.map((ev) => {
                    const cat = getCategory(ev.categoryId);
                    return (
                      <div
                        key={ev.id}
                        onClick={() => openEditEvent(ev)}
                        className={`p-2 rounded-xl text-left border-l-[3px] cursor-pointer transition hover:opacity-90 ${
                          ev.completed ? 'opacity-55 line-through' : ''
                        }`}
                        style={{
                          backgroundColor: `${cat?.color || '#4f46e5'}18`,
                          borderLeftColor: cat?.color || '#4f46e5',
                        }}
                      >
                        <p className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                          {ev.startTime}–{ev.endTime}
                        </p>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight mt-0.5">
                          {ev.title}
                        </p>
                      </div>
                    );
                  })}

                  {tks.map((t) => {
                    const cat = getCategory(t.categoryId);
                    return (
                      <div
                        key={t.id}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                      >
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: cat?.color }} />
                        <span className="truncate">{t.title}</span>
                      </div>
                    );
                  })}

                  {ths.map((m) => (
                    <div
                      key={m.id}
                      className="px-2 py-1 rounded-lg bg-violet-100 dark:bg-violet-950/60 text-[11px] font-medium text-violet-700 dark:text-violet-300 truncate"
                    >
                      🎓 {m.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Day View */}
      {viewMode === 'day' && (
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-indigo-500" />
              Günün Akışı
            </h3>
            <button onClick={() => openNewEvent(cursorDate)} className="btn-secondary text-xs">
              <Plus className="w-3.5 h-3.5" /> Blok Ekle
            </button>
          </div>

          {eventsForDate(cursorDate).length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">Bu güne ait plan bloğu bulunmuyor.</p>
          ) : (
            <div className="space-y-2.5">
              {eventsForDate(cursorDate).map((ev) => {
                const cat = getCategory(ev.categoryId);
                return (
                  <div
                    key={ev.id}
                    className="flex items-center gap-4 p-4 rounded-2xl border-l-4 bg-slate-50 dark:bg-slate-800/50"
                    style={{ borderLeftColor: cat?.color || '#4f46e5' }}
                  >
                    <button
                      onClick={() => upsertEvent({ ...ev, completed: !ev.completed })}
                      className="text-slate-400 hover:text-emerald-500 cursor-pointer shrink-0"
                    >
                      {ev.completed ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5" />}
                    </button>
                    <div className="font-mono text-xs font-bold text-slate-500 shrink-0 w-24">
                      {ev.startTime} – {ev.endTime}
                    </div>
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => openEditEvent(ev)}>
                      <p className={`text-sm font-bold ${ev.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                        {ev.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {cat?.name}{ev.notes ? ` · ${ev.notes}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteEvent(ev.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tasksForDate(cursorDate).length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Bu Güne Bitişli Görevler
              </p>
              <div className="space-y-1.5">
                {tasksForDate(cursorDate).map((t) => (
                  <div key={t.id} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-sm flex items-center justify-between">
                    <span className="font-medium">{t.title}</span>
                    <span className="text-xs text-slate-400">{t.dueTime || ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="surface-card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
            {WEEKDAYS_TR.map((d) => (
              <div key={d} className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
            {monthCells.map((cell) => {
              const evs = eventsForDate(cell.date);
              const tks = tasksForDate(cell.date);
              const isToday = cell.date === today;
              return (
                <div
                  key={cell.date}
                  onClick={() => {
                    setCursorDate(cell.date);
                    setViewMode('day');
                  }}
                  className={`min-h-[84px] sm:min-h-[104px] p-1.5 sm:p-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition ${
                    !cell.inMonth ? 'opacity-40 bg-slate-50/40 dark:bg-slate-950/30' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`w-6 h-6 inline-flex items-center justify-center rounded-full text-xs font-bold ${
                        isToday ? 'bg-indigo-600 text-white' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openNewEvent(cell.date);
                      }}
                      className="hidden sm:inline-flex p-0.5 rounded text-slate-300 hover:text-indigo-500"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {evs.slice(0, 2).map((ev) => {
                      const cat = getCategory(ev.categoryId);
                      return (
                        <div
                          key={ev.id}
                          className="text-[10px] font-medium truncate px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: `${cat?.color || '#4f46e5'}22`, color: cat?.color || '#4f46e5' }}
                        >
                          {ev.startTime} {ev.title}
                        </div>
                      );
                    })}
                    {tks.slice(0, 1).map((t) => (
                      <div key={t.id} className="text-[10px] truncate px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        • {t.title}
                      </div>
                    ))}
                    {evs.length + tks.length > 3 && (
                      <div className="text-[9px] text-slate-400 px-1">+{evs.length + tks.length - 3} daha</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Plan Bloğunu Düzenle' : 'Yeni Plan Bloğu'}
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <div>
              {editing && (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    deleteEvent(editing.id);
                    setModalOpen(false);
                  }}
                >
                  <Trash2 className="w-4 h-4" /> Sil
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                İptal
              </button>
              <button type="submit" form="event-form" className="btn-primary">
                Kaydet
              </button>
            </div>
          </div>
        }
      >
        <form id="event-form" onSubmit={saveEvent} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Başlık *</label>
            <input
              type="text"
              className="input-field"
              placeholder="Örn: Tez yazım bloğu / Gitar çalışması"
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              autoFocus
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Kategori</label>
              <select className="input-field" value={evCategory} onChange={(e) => setEvCategory(e.target.value)}>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Tarih</label>
              <input type="date" className="input-field" value={evDate} onChange={(e) => setEvDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Başlangıç</label>
              <input type="time" className="input-field" value={evStart} onChange={(e) => setEvStart(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Bitiş</label>
              <input type="time" className="input-field" value={evEnd} onChange={(e) => setEvEnd(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Hatırlat</label>
              <select className="input-field" value={evRemBefore} onChange={(e) => setEvRemBefore(e.target.value)}>
                <option value="0">Tam saatinde</option>
                <option value="10">10 dk önce</option>
                <option value="15">15 dk önce</option>
                <option value="30">30 dk önce</option>
                <option value="60">1 saat önce</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Not</label>
            <textarea className="input-field min-h-[72px]" value={evNotes} onChange={(e) => setEvNotes(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Ek Dosyalar</label>
            <FileAttachments
              attachmentIds={evAttachments}
              onChangeIds={setEvAttachments}
              categoryId={evCategory}
              linkedType="event"
              linkedId={evId}
              compact
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
