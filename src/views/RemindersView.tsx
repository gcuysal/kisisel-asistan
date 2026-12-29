import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  Plus,
  Clock,
  CheckCircle2,
  Circle,
  Trash2,
  Volume2,
  Repeat,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Recurrence, Reminder } from '../types';
import { createId, formatDateTimeTr, nowIso, toLocalDateTimeInput } from '../utils/id';
import { playReminderChime } from '../utils/audio';
import { Modal } from '../components/Modal';
import { CategoryBadge, RECURRENCE_LABEL } from '../components/CategoryBadge';

export const RemindersView: React.FC = () => {
  const {
    data,
    settings,
    getCategory,
    upsertReminder,
    toggleReminderDone,
    snoozeReminder,
    deleteReminder,
    requestNotificationPermission,
    updateSettings,
    notify,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [categoryId, setCategoryId] = useState('is');
  const [triggerLocal, setTriggerLocal] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 3600 * 1000).toISOString())
  );
  const [repeat, setRepeat] = useState<Recurrence>('yok');

  const active = useMemo(
    () =>
      data.reminders
        .filter((r) => !r.done)
        .sort((a, b) => (a.snoozedUntil || a.triggerAt).localeCompare(b.snoozedUntil || b.triggerAt)),
    [data.reminders]
  );

  const completed = useMemo(
    () => data.reminders.filter((r) => r.done),
    [data.reminders]
  );

  const notifGranted =
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !triggerLocal) return;
    const rem: Reminder = {
      id: createId('rem'),
      title: title.trim(),
      message: message.trim(),
      categoryId,
      triggerAt: new Date(triggerLocal).toISOString(),
      repeat,
      done: false,
      linkedType: 'custom',
      updatedAt: nowIso(),
    };
    upsertReminder(rem);
    notify({ type: 'success', title: 'Hatırlatıcı oluşturuldu' });
    setTitle('');
    setMessage('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Hatırlatıcılar</h2>
          <p className="text-sm text-slate-500">
            Uygulama içi uyarı, sesli bildirim ve tarayıcı bildirimleriyle hiçbir şeyi kaçırmayın.
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Yeni Hatırlatıcı
        </button>
      </div>

      {/* Notification Controls Banner */}
      <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Tarayıcı Bildirimleri: {notifGranted && settings.notificationsEnabled ? 'Aktif' : 'Kapalı'}
            </p>
            <p className="text-xs text-slate-500">
              Uygulama açıkken veya telefon ana ekranından açıldığında bildirim alırsınız.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => {
              playReminderChime();
              notify({ type: 'info', title: 'Ses testi çalındı' });
            }}
            className="btn-secondary text-xs"
          >
            <Volume2 className="w-3.5 h-3.5" /> Sesi Test Et
          </button>
          <button
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              settings.soundEnabled
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
            }`}
          >
            Ses: {settings.soundEnabled ? 'Açık' : 'Kapalı'}
          </button>
          {!notifGranted && (
            <button onClick={requestNotificationPermission} className="btn-primary text-xs">
              <Bell className="w-3.5 h-3.5" /> Bildirimlere İzin Ver
            </button>
          )}
        </div>
      </div>

      {/* Active Reminders */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
          Aktif Hatırlatıcılar ({active.length})
        </h3>
        {active.length === 0 ? (
          <div className="surface-card py-12 text-center text-sm text-slate-500">
            Şu an aktif hatırlatıcınız yok.
          </div>
        ) : (
          active.map((r) => {
            const target = r.snoozedUntil || r.triggerAt;
            const overdue = new Date(target).getTime() < Date.now();
            return (
              <div
                key={r.id}
                className={`surface-card p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${
                  overdue ? 'border-rose-300 dark:border-rose-800/70' : ''
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    onClick={() => toggleReminderDone(r.id)}
                    className="mt-0.5 text-slate-400 hover:text-emerald-500 cursor-pointer shrink-0"
                  >
                    <Circle className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</p>
                    {r.message && <p className="text-xs text-slate-500 mt-0.5">{r.message}</p>}
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <CategoryBadge category={getCategory(r.categoryId)} />
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          overdue ? 'text-rose-500' : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {formatDateTimeTr(target)}
                        {r.snoozedUntil ? ' (ertelendi)' : ''}
                      </span>
                      {r.repeat !== 'yok' && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Repeat className="w-3 h-3" /> {RECURRENCE_LABEL[r.repeat]}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pl-8 sm:pl-0 shrink-0">
                  <button onClick={() => snoozeReminder(r.id, 15)} className="btn-secondary text-[11px] py-1.5 px-2.5">
                    +15 dk
                  </button>
                  <button onClick={() => snoozeReminder(r.id, 60)} className="btn-secondary text-[11px] py-1.5 px-2.5">
                    +1 sa
                  </button>
                  <button onClick={() => snoozeReminder(r.id, 1440)} className="btn-secondary text-[11px] py-1.5 px-2.5">
                    Yarın
                  </button>
                  <button
                    onClick={() => deleteReminder(r.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Completed Reminders */}
      {completed.length > 0 && (
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            Tamamlananlar ({completed.length})
          </h3>
          {completed.map((r) => (
            <div key={r.id} className="surface-card p-3 opacity-60 flex items-center gap-3">
              <button onClick={() => toggleReminderDone(r.id)} className="text-emerald-500 cursor-pointer">
                <CheckCircle2 className="w-4 h-4" />
              </button>
              <span className="flex-1 text-sm line-through">{r.title}</span>
              <span className="text-xs text-slate-400">{formatDateTimeTr(r.triggerAt)}</span>
              <button onClick={() => deleteReminder(r.id)} className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* New Reminder Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Yeni Hatırlatıcı"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>İptal</button>
            <button type="submit" form="rem-form" className="btn-primary">Kur</button>
          </>
        }
      >
        <form id="rem-form" onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Başlık *</label>
            <input className="input-field" placeholder="Örn: Danışmana e-posta gönder" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Açıklama</label>
            <input className="input-field" value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tarih & Saat</label>
              <input type="datetime-local" className="input-field" value={triggerLocal} onChange={(e) => setTriggerLocal(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kategori</label>
              <select className="input-field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tekrar</label>
              <select className="input-field" value={repeat} onChange={(e) => setRepeat(e.target.value as Recurrence)}>
                <option value="yok">Yok</option>
                <option value="gunluk">Günlük</option>
                <option value="haftalik">Haftalık</option>
                <option value="aylik">Aylık</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
