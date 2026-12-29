import React, { useState } from 'react';
import { CheckSquare, CalendarPlus, BellPlus, StickyNote, Music, Dumbbell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createId, nowIso, todayStr } from '../utils/id';
import { Modal } from './Modal';

type Mode = 'task' | 'event' | 'reminder' | 'note' | 'guitar' | 'workout';

export const QuickAddModal: React.FC = () => {
  const {
    quickAddOpen,
    setQuickAddOpen,
    data,
    upsertTask,
    upsertEvent,
    upsertReminder,
    upsertNote,
    upsertGuitarSession,
    upsertWorkout,
    notify,
  } = useApp();

  const [mode, setMode] = useState<Mode>('task');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('is');
  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [duration, setDuration] = useState('40');
  const [notes, setNotes] = useState('');

  const resetAndClose = () => {
    setTitle('');
    setNotes('');
    setQuickAddOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && mode !== 'guitar') {
      notify({ type: 'warning', title: 'Lütfen bir başlık girin' });
      return;
    }
    const ts = nowIso();
    if (mode === 'task') {
      upsertTask({
        id: createId('task'),
        title: title.trim(),
        description: notes.trim(),
        categoryId,
        priority: 'orta',
        status: 'yapilacak',
        dueDate: date,
        dueTime: time || undefined,
        tags: [],
        subtasks: [],
        recurrence: 'yok',
        attachmentIds: [],
        createdAt: ts,
        updatedAt: ts,
      });
      notify({ type: 'success', title: 'Görev eklendi' });
    } else if (mode === 'event') {
      upsertEvent({
        id: createId('ev'),
        title: title.trim(),
        categoryId,
        date,
        startTime: time,
        endTime,
        notes: notes.trim(),
        completed: false,
        reminderMinutesBefore: 15,
        attachmentIds: [],
        updatedAt: ts,
      });
      notify({ type: 'success', title: 'Plan bloğu eklendi' });
    } else if (mode === 'reminder') {
      const triggerAt = new Date(`${date}T${time || '09:00'}:00`).toISOString();
      upsertReminder({
        id: createId('rem'),
        title: title.trim(),
        message: notes.trim(),
        categoryId,
        triggerAt,
        repeat: 'yok',
        done: false,
        linkedType: 'custom',
        updatedAt: ts,
      });
      notify({ type: 'success', title: 'Hatırlatıcı kuruldu' });
    } else if (mode === 'note') {
      upsertNote({
        id: createId('note'),
        title: title.trim(),
        content: notes.trim(),
        categoryId,
        pinned: false,
        tags: [],
        attachmentIds: [],
        createdAt: ts,
        updatedAt: ts,
      });
      notify({ type: 'success', title: 'Not kaydedildi' });
    } else if (mode === 'guitar') {
      upsertGuitarSession({
        id: createId('gs'),
        date,
        durationMinutes: Math.max(5, Number(duration) || 30),
        focus: 'Teknik',
        pieceName: title.trim() || 'Genel Çalışma',
        notes: notes.trim(),
        attachmentIds: [],
        updatedAt: ts,
      });
      notify({ type: 'success', title: 'Gitar seansı kaydedildi' });
    } else if (mode === 'workout') {
      upsertWorkout({
        id: createId('wo'),
        date,
        type: 'Ağırlık',
        title: title.trim(),
        durationMinutes: Math.max(5, Number(duration) || 45),
        intensity: 'Orta',
        notes: notes.trim(),
        attachmentIds: [],
        updatedAt: ts,
      });
      notify({ type: 'success', title: 'Antrenman kaydedildi' });
    }
    resetAndClose();
  };

  const tabs: { id: Mode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'task', label: 'Görev', icon: CheckSquare },
    { id: 'event', label: 'Plan Bloğu', icon: CalendarPlus },
    { id: 'reminder', label: 'Hatırlatıcı', icon: BellPlus },
    { id: 'note', label: 'Not', icon: StickyNote },
    { id: 'guitar', label: 'Gitar', icon: Music },
    { id: 'workout', label: 'Spor', icon: Dumbbell },
  ];

  return (
    <Modal
      open={quickAddOpen}
      onClose={resetAndClose}
      title="Hızlı Ekle"
      subtitle="Tek yerden görev, plan, hatırlatıcı, not veya çalışma kaydı oluşturun."
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={resetAndClose}>
            İptal
          </button>
          <button type="submit" form="quick-add-form" className="btn-primary">
            Kaydet
          </button>
        </>
      }
    >
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mb-4">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      <form id="quick-add-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            {mode === 'guitar' ? 'Çalışılan Parça / Egzersiz' : 'Başlık'}
          </label>
          <input
            type="text"
            className="input-field"
            placeholder={
              mode === 'task'
                ? 'Ne yapılması gerekiyor?'
                : mode === 'event'
                ? 'Örn: Tez yazım bloğu'
                : mode === 'reminder'
                ? 'Neyi hatırlatayım?'
                : mode === 'note'
                ? 'Not başlığı...'
                : mode === 'guitar'
                ? 'Örn: Autumn Leaves & Pentatonik'
                : 'Örn: Alt vücut antrenmanı'
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>

        {(mode === 'task' || mode === 'event' || mode === 'reminder' || mode === 'note') && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Kategori
            </label>
            <select
              className="input-field"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode !== 'note' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Tarih
              </label>
              <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            {(mode === 'task' || mode === 'event' || mode === 'reminder') && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {mode === 'event' ? 'Başlangıç' : 'Saat'}
                </label>
                <input type="time" className="input-field" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
            )}
            {mode === 'event' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Bitiş
                </label>
                <input type="time" className="input-field" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            )}
            {(mode === 'guitar' || mode === 'workout') && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Süre (dk)
                </label>
                <input
                  type="number"
                  min={5}
                  className="input-field"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            {mode === 'note' ? 'İçerik' : 'Kısa Not (İsteğe bağlı)'}
          </label>
          <textarea
            className="input-field min-h-[76px]"
            placeholder="Detay ekleyin..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
};
