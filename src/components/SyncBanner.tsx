import React from 'react';
import { BellRing, CheckCircle2, AlertTriangle, Info, X, Clock, CloudCog, GitMerge } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from './Modal';
import { formatDateTimeTr } from '../utils/id';

export const SyncBannerAndToasts: React.FC = () => {
  const { toasts, dismissToast, snoozeReminder, toggleReminderDone, conflict, resolveConflict } = useApp();

  return (
    <>
      {/* Floating Toasts */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
        {toasts.map((t) => {
          const iconMap = {
            success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
            warning: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
            error: <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />,
            info: <Info className="w-5 h-5 text-sky-500 shrink-0" />,
            reminder: <BellRing className="w-5 h-5 text-indigo-500 shrink-0 animate-bounce" />,
          };
          return (
            <div
              key={t.id}
              className="pointer-events-auto animate-slide-up rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-xl p-3.5 flex flex-col gap-2"
            >
              <div className="flex items-start gap-3">
                {iconMap[t.type]}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {t.title}
                  </p>
                  {t.message && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {t.message}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => dismissToast(t.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {t.type === 'reminder' && t.reminderId && (
                <div className="flex items-center gap-1.5 pl-8">
                  <button
                    onClick={() => {
                      snoozeReminder(t.reminderId!, 10);
                      dismissToast(t.id);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Clock className="w-3 h-3" /> 10 dk
                  </button>
                  <button
                    onClick={() => {
                      snoozeReminder(t.reminderId!, 60);
                      dismissToast(t.id);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Clock className="w-3 h-3" /> 1 sa
                  </button>
                  <button
                    onClick={() => {
                      toggleReminderDone(t.reminderId!);
                      dismissToast(t.id);
                    }}
                    className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                  >
                    Tamamla
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Drive Sync Conflict Dialog */}
      <Modal
        open={Boolean(conflict)}
        onClose={() => undefined}
        title="Google Drive Senkronizasyon Çakışması"
        subtitle="Hem bu cihazda hem de başka bir cihazda son senkronizasyondan sonra değişiklik yapılmış."
        size="md"
      >
        {conflict && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Bu Cihaz</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  {formatDateTimeTr(conflict.localData.updatedAt)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {conflict.localData.tasks.length} görev · {conflict.localData.notes.length} not ·{' '}
                  {conflict.localData.attachments.length} dosya
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60">
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">Google Drive</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  {formatDateTimeTr(conflict.remoteModifiedTime || conflict.remoteData.updatedAt)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {conflict.remoteData.tasks.length} görev · {conflict.remoteData.notes.length} not ·{' '}
                  {conflict.remoteData.attachments.length} dosya
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => resolveConflict('merge')}
                className="btn-primary w-full py-3 justify-start"
              >
                <GitMerge className="w-4 h-4 shrink-0" />
                <span className="text-left">
                  <span className="block text-sm font-semibold">Akıllı Birleştir (Önerilen)</span>
                  <span className="block text-[11px] font-normal opacity-90">
                    Her iki cihazdaki güncel kayıtları birleştirir, veri kaybı olmaz.
                  </span>
                </span>
              </button>
              <button
                onClick={() => resolveConflict('remote')}
                className="btn-secondary w-full py-2.5 justify-start"
              >
                <CloudCog className="w-4 h-4 shrink-0" />
                <span>Bulut (Google Drive) sürümünü kullan</span>
              </button>
              <button
                onClick={() => resolveConflict('local')}
                className="btn-ghost w-full py-2.5 justify-start"
              >
                <span>Bu cihazdaki sürümü Google Drive’a yaz</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
