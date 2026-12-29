import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Plus,
  BookMarked,
  Users,
  CheckSquare,
  Square,
  Trash2,
  Edit3,
  ExternalLink,
  ArrowUpRight,
  ListChecks,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { TaskStatus, ThesisMeeting, ThesisMilestone, ThesisReference } from '../types';
import { createId, daysBetween, formatDateTr, nowIso, todayStr } from '../utils/id';
import { Modal } from '../components/Modal';
import { ProgressRing } from '../components/MiniChart';
import { AttachmentCountChip, FileAttachments } from '../components/FileAttachments';
import { STATUS_META } from '../components/CategoryBadge';

const REF_STATUS_LABEL: Record<ThesisReference['status'], { label: string; cls: string }> = {
  okunacak: { label: 'Okunacak', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  okunuyor: { label: 'Okunuyor', cls: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' },
  'not-alindi': { label: 'Not Alındı', cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' },
  'atif-yapildi': { label: 'Atıf Yapıldı', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
};

export const ThesisView: React.FC = () => {
  const {
    data,
    updateThesisMeta,
    upsertMilestone,
    deleteMilestone,
    upsertReference,
    deleteReference,
    upsertMeeting,
    deleteMeeting,
    upsertTask,
    notify,
    searchQuery,
  } = useApp();

  const [tab, setTab] = useState<'milestones' | 'references' | 'meetings'>('milestones');
  const [metaModalOpen, setMetaModalOpen] = useState(false);

  // Meta editor
  const [metaDraft, setMetaDraft] = useState({
    title: data.thesis.title,
    subtitle: data.thesis.subtitle,
    advisor: data.thesis.advisor,
    department: data.thesis.department,
    targetDate: data.thesis.targetDate,
    abstractNote: data.thesis.abstractNote,
  });

  // Milestone modal
  const [msModal, setMsModal] = useState<ThesisMilestone | null>(null);
  const [msNewSub, setMsNewSub] = useState('');

  // Reference modal
  const [refModal, setRefModal] = useState<ThesisReference | null>(null);
  const [refTags, setRefTags] = useState('');

  // Meeting modal
  const [meetModal, setMeetModal] = useState<ThesisMeeting | null>(null);
  const [meetNewAction, setMeetNewAction] = useState('');

  const avgProgress = useMemo(() => {
    const list = data.thesis.milestones;
    if (list.length === 0) return 0;
    return Math.round(list.reduce((s, m) => s + m.progress, 0) / list.length);
  }, [data.thesis.milestones]);

  const daysLeft = data.thesis.targetDate ? daysBetween(todayStr(), data.thesis.targetDate) : null;
  const q = searchQuery.trim().toLowerCase();

  const openNewMilestone = () => {
    setMsModal({
      id: createId('ms'),
      title: '',
      chapter: `Bölüm ${data.thesis.milestones.length + 1}`,
      status: 'yapilacak',
      progress: 0,
      dueDate: data.thesis.targetDate,
      notes: '',
      subtasks: [],
      attachmentIds: [],
      updatedAt: nowIso(),
    });
    setMsNewSub('');
  };

  const openNewReference = () => {
    setRefModal({
      id: createId('ref'),
      title: '',
      authors: '',
      year: String(new Date().getFullYear()),
      source: '',
      doiOrUrl: '',
      status: 'okunacak',
      tags: [],
      notes: '',
      attachmentIds: [],
      updatedAt: nowIso(),
    });
    setRefTags('');
  };

  const openNewMeeting = () => {
    setMeetModal({
      id: createId('meet'),
      date: todayStr(),
      title: '',
      agenda: '',
      notes: '',
      actionItems: [],
      attachmentIds: [],
      updatedAt: nowIso(),
    });
    setMeetNewAction('');
  };

  const convertActionToTask = (meeting: ThesisMeeting, actionId: string, text: string) => {
    const taskId = createId('task');
    const ts = nowIso();
    upsertTask({
      id: taskId,
      title: `[Tez] ${text}`,
      description: `Danışman toplantısı: ${meeting.title} (${formatDateTr(meeting.date)})`,
      categoryId: 'yuksek-lisans',
      priority: 'yuksek',
      status: 'yapilacak',
      dueDate: todayStr(),
      tags: ['tez', 'toplantı'],
      subtasks: [],
      recurrence: 'yok',
      attachmentIds: [],
      createdAt: ts,
      updatedAt: ts,
    });
    upsertMeeting({
      ...meeting,
      actionItems: meeting.actionItems.map((a) =>
        a.id === actionId ? { ...a, convertedTaskId: taskId } : a
      ),
    });
    notify({ type: 'success', title: 'Görevlere eklendi', message: `"${text}" yüksek lisans görevi olarak oluşturuldu.` });
  };

  return (
    <div className="space-y-5">
      {/* Thesis Hero Card */}
      <div className="surface-card p-5 sm:p-6 bg-gradient-to-br from-violet-50 via-white to-indigo-50/70 dark:from-violet-950/35 dark:via-slate-900 dark:to-indigo-950/25 border-violet-200/70 dark:border-violet-800/50">
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          <ProgressRing value={avgProgress} size={88} strokeWidth={8} color="#7c3aed" sublabel="İlerleme" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              <GraduationCap className="w-4 h-4" /> Yüksek Lisans Tezi
              {daysLeft !== null && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/60 text-[11px] font-semibold normal-case">
                  {daysLeft >= 0 ? `Teslime ${daysLeft} gün` : `${Math.abs(daysLeft)} gün geçti`}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1 leading-snug">
              {data.thesis.title}
            </h2>
            {data.thesis.subtitle && (
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{data.thesis.subtitle}</p>
            )}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-2.5">
              <span><strong>Danışman:</strong> {data.thesis.advisor || '—'}</span>
              <span><strong>Enstitü:</strong> {data.thesis.department || '—'}</span>
              <span><strong>Hedef Teslim:</strong> {formatDateTr(data.thesis.targetDate)}</span>
              <span><strong>Kaynakça:</strong> {data.thesis.references.length} eser</span>
            </div>
          </div>
          <button
            onClick={() => {
              setMetaDraft({
                title: data.thesis.title,
                subtitle: data.thesis.subtitle,
                advisor: data.thesis.advisor,
                department: data.thesis.department,
                targetDate: data.thesis.targetDate,
                abstractNote: data.thesis.abstractNote,
              });
              setMetaModalOpen(true);
            }}
            className="btn-secondary shrink-0 self-start md:self-center text-xs"
          >
            <Edit3 className="w-3.5 h-3.5" /> Tez Bilgilerini Düzenle
          </button>
        </div>
        {data.thesis.abstractNote && (
          <p className="mt-4 pt-3.5 border-t border-violet-200/50 dark:border-violet-800/40 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {data.thesis.abstractNote}
          </p>
        )}
      </div>

      {/* Tabs & Add button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          {(
            [
              ['milestones', 'Aşamalar & Bölümler', ListChecks],
              ['references', 'Kaynakça & Makaleler', BookMarked],
              ['meetings', 'Danışman Toplantıları', Users],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === id
                  ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            if (tab === 'milestones') openNewMilestone();
            else if (tab === 'references') openNewReference();
            else openNewMeeting();
          }}
          className="btn-primary bg-violet-600 hover:bg-violet-500"
        >
          <Plus className="w-4 h-4" />
          {tab === 'milestones' ? 'Aşama Ekle' : tab === 'references' ? 'Kaynak Ekle' : 'Toplantı Ekle'}
        </button>
      </div>

      {/* Tab 1: Milestones */}
      {tab === 'milestones' && (
        <div className="space-y-3">
          {data.thesis.milestones
            .filter((m) => !q || `${m.title} ${m.chapter} ${m.notes}`.toLowerCase().includes(q))
            .map((m) => (
              <div
                key={m.id}
                className="surface-card p-4 sm:p-5 hover:border-violet-300 dark:hover:border-violet-700 transition cursor-pointer"
                onClick={() => {
                  setMsModal(m);
                  setMsNewSub('');
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                      {m.chapter}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{m.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_META[m.status].badge}`}>
                      {STATUS_META[m.status].label}
                    </span>
                    {m.dueDate && (
                      <span className="text-xs text-slate-500 font-medium">{formatDateTr(m.dueDate)}</span>
                    )}
                    <AttachmentCountChip count={m.attachmentIds.length} />
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 transition-all duration-300"
                      style={{ width: `${m.progress}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold font-mono text-violet-600 dark:text-violet-400 w-10 text-right">
                    %{m.progress}
                  </span>
                </div>

                {m.notes && <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 line-clamp-2">{m.notes}</p>}

                {m.subtasks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {m.subtasks.map((s) => (
                      <span
                        key={s.id}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] ${
                          s.done
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 line-through'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {s.done ? <CheckSquare className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                        {s.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          {data.thesis.milestones.length === 0 && (
            <div className="surface-card py-12 text-center text-sm text-slate-500">
              Henüz tez aşaması eklenmedi.
            </div>
          )}
        </div>
      )}

      {/* Tab 2: References */}
      {tab === 'references' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {data.thesis.references
            .filter((r) => !q || `${r.title} ${r.authors} ${r.source} ${r.notes} ${r.tags.join(' ')}`.toLowerCase().includes(q))
            .map((r) => {
              const st = REF_STATUS_LABEL[r.status];
              return (
                <div
                  key={r.id}
                  onClick={() => {
                    setRefModal(r);
                    setRefTags(r.tags.join(', '));
                  }}
                  className="surface-card p-4 hover:border-violet-300 dark:hover:border-violet-700 transition cursor-pointer flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.cls}`}>{st.label}</span>
                    <span className="text-xs font-mono font-bold text-slate-400">{r.year}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{r.title}</h4>
                  <p className="text-xs text-slate-500">{r.authors}{r.source ? ` · ${r.source}` : ''}</p>
                  {r.notes && <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{r.notes}</p>}
                  <div className="flex items-center justify-between pt-2 mt-auto border-t border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap gap-1">
                      {r.tags.map((t) => (
                        <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                          #{t}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <AttachmentCountChip count={r.attachmentIds.length} />
                      {r.doiOrUrl && (
                        <a
                          href={r.doiOrUrl.startsWith('http') ? r.doiOrUrl : `https://doi.org/${r.doiOrUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-violet-600 hover:underline inline-flex items-center gap-0.5 text-[11px] font-medium"
                        >
                          DOI/Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          {data.thesis.references.length === 0 && (
            <div className="md:col-span-2 surface-card py-12 text-center text-sm text-slate-500">
              Kaynakça listeniz boş. Makale, kitap veya PDF eklemek için “Kaynak Ekle” butonuna basın.
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Advisor Meetings */}
      {tab === 'meetings' && (
        <div className="space-y-3.5">
          {data.thesis.meetings
            .filter((m) => !q || `${m.title} ${m.agenda} ${m.notes}`.toLowerCase().includes(q))
            .map((m) => (
              <div key={m.id} className="surface-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                      {formatDateTr(m.date)}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{m.title}</h4>
                    {m.agenda && <p className="text-xs text-slate-500 mt-0.5">Gündem: {m.agenda}</p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <AttachmentCountChip count={m.attachmentIds.length} />
                    <button
                      onClick={() => {
                        setMeetModal(m);
                        setMeetNewAction('');
                      }}
                      className="btn-ghost p-2 text-xs"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {m.notes && (
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap bg-slate-50 dark:bg-slate-800/40 rounded-xl p-3">
                    {m.notes}
                  </p>
                )}
                {m.actionItems.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Aksiyon Maddeleri</p>
                    {m.actionItems.map((ai) => (
                      <div key={ai.id} className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                        <button
                          onClick={() =>
                            upsertMeeting({
                              ...m,
                              actionItems: m.actionItems.map((x) => (x.id === ai.id ? { ...x, done: !x.done } : x)),
                            })
                          }
                          className="text-violet-500 cursor-pointer"
                        >
                          {ai.done ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                        </button>
                        <span className={`flex-1 text-sm ${ai.done ? 'line-through text-slate-400' : ''}`}>
                          {ai.text}
                        </span>
                        {!ai.convertedTaskId ? (
                          <button
                            onClick={() => convertActionToTask(m, ai.id, ai.text)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer shrink-0"
                          >
                            Göreve aktar <ArrowUpRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-[10px] font-semibold text-emerald-600">Göreve aktarıldı</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          {data.thesis.meetings.length === 0 && (
            <div className="surface-card py-12 text-center text-sm text-slate-500">
              Henüz danışman toplantı notu eklenmedi.
            </div>
          )}
        </div>
      )}

      {/* Meta Modal */}
      <Modal
        open={metaModalOpen}
        onClose={() => setMetaModalOpen(false)}
        title="Tez Bilgilerini Düzenle"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setMetaModalOpen(false)}>İptal</button>
            <button
              className="btn-primary bg-violet-600 hover:bg-violet-500"
              onClick={() => {
                updateThesisMeta(metaDraft);
                setMetaModalOpen(false);
                notify({ type: 'success', title: 'Tez bilgileri güncellendi' });
              }}
            >
              Kaydet
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Tez Başlığı</label>
            <input className="input-field" value={metaDraft.title} onChange={(e) => setMetaDraft({ ...metaDraft, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Alt Başlık / Odak</label>
            <input className="input-field" value={metaDraft.subtitle} onChange={(e) => setMetaDraft({ ...metaDraft, subtitle: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Danışman</label>
              <input className="input-field" value={metaDraft.advisor} onChange={(e) => setMetaDraft({ ...metaDraft, advisor: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Enstitü / Bölüm</label>
              <input className="input-field" value={metaDraft.department} onChange={(e) => setMetaDraft({ ...metaDraft, department: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Hedef Teslim Tarihi</label>
            <input type="date" className="input-field" value={metaDraft.targetDate} onChange={(e) => setMetaDraft({ ...metaDraft, targetDate: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Araştırma Özeti / Hipotez Notu</label>
            <textarea className="input-field min-h-[86px]" value={metaDraft.abstractNote} onChange={(e) => setMetaDraft({ ...metaDraft, abstractNote: e.target.value })} />
          </div>
        </div>
      </Modal>

      {/* Milestone Modal */}
      <Modal
        open={Boolean(msModal)}
        onClose={() => setMsModal(null)}
        title="Tez Aşaması / Bölüm"
        size="lg"
        footer={
          msModal && (
            <div className="flex justify-between w-full">
              <button
                className="btn-danger"
                onClick={() => {
                  deleteMilestone(msModal.id);
                  setMsModal(null);
                }}
              >
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setMsModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-violet-600 hover:bg-violet-500"
                  onClick={() => {
                    if (!msModal.title.trim()) return;
                    upsertMilestone(msModal);
                    setMsModal(null);
                    notify({ type: 'success', title: 'Tez aşaması kaydedildi' });
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {msModal && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Bölüm Kodu</label>
                <input className="input-field" value={msModal.chapter} onChange={(e) => setMsModal({ ...msModal, chapter: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Başlık *</label>
                <input className="input-field" value={msModal.title} onChange={(e) => setMsModal({ ...msModal, title: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Durum</label>
                <select
                  className="input-field"
                  value={msModal.status}
                  onChange={(e) => {
                    const status = e.target.value as TaskStatus;
                    setMsModal({
                      ...msModal,
                      status,
                      progress: status === 'tamamlandi' ? 100 : msModal.progress,
                    });
                  }}
                >
                  <option value="yapilacak">Yapılacak</option>
                  <option value="devam">Devam Ediyor</option>
                  <option value="beklemede">Beklemede</option>
                  <option value="tamamlandi">Tamamlandı</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Hedef Tarih</label>
                <input type="date" className="input-field" value={msModal.dueDate || ''} onChange={(e) => setMsModal({ ...msModal, dueDate: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">İlerleme (%{msModal.progress})</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={msModal.progress}
                  onChange={(e) => setMsModal({ ...msModal, progress: Number(e.target.value) })}
                  className="w-full accent-violet-600 mt-2.5"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notlar</label>
              <textarea className="input-field min-h-[82px]" value={msModal.notes} onChange={(e) => setMsModal({ ...msModal, notes: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold">Alt Adımlar</label>
              <div className="flex gap-2">
                <input
                  className="input-field py-2"
                  placeholder="Alt adım ekle..."
                  value={msNewSub}
                  onChange={(e) => setMsNewSub(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && msNewSub.trim()) {
                      e.preventDefault();
                      setMsModal({
                        ...msModal,
                        subtasks: [...msModal.subtasks, { id: createId('st'), title: msNewSub.trim(), done: false }],
                      });
                      setMsNewSub('');
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    if (!msNewSub.trim()) return;
                    setMsModal({
                      ...msModal,
                      subtasks: [...msModal.subtasks, { id: createId('st'), title: msNewSub.trim(), done: false }],
                    });
                    setMsNewSub('');
                  }}
                >
                  Ekle
                </button>
              </div>
              {msModal.subtasks.map((s) => (
                <div key={s.id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <button
                    onClick={() =>
                      setMsModal({
                        ...msModal,
                        subtasks: msModal.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)),
                      })
                    }
                    className="text-violet-500 cursor-pointer"
                  >
                    {s.done ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                  </button>
                  <span className={`flex-1 text-sm ${s.done ? 'line-through text-slate-400' : ''}`}>{s.title}</span>
                  <button
                    onClick={() => setMsModal({ ...msModal, subtasks: msModal.subtasks.filter((x) => x.id !== s.id) })}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ek Dosyalar (Taslak DOCX/PDF, Veri Tablosu)</label>
              <FileAttachments
                attachmentIds={msModal.attachmentIds}
                onChangeIds={(ids) => setMsModal({ ...msModal, attachmentIds: ids })}
                categoryId="yuksek-lisans"
                linkedType="thesis-milestone"
                linkedId={msModal.id}
                compact
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Reference Modal */}
      <Modal
        open={Boolean(refModal)}
        onClose={() => setRefModal(null)}
        title="Kaynak / Makale Kaydı"
        size="lg"
        footer={
          refModal && (
            <div className="flex justify-between w-full">
              <button
                className="btn-danger"
                onClick={() => {
                  deleteReference(refModal.id);
                  setRefModal(null);
                }}
              >
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setRefModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-violet-600 hover:bg-violet-500"
                  onClick={() => {
                    if (!refModal.title.trim()) return;
                    upsertReference({
                      ...refModal,
                      tags: refTags.split(',').map((x) => x.trim()).filter(Boolean),
                    });
                    setRefModal(null);
                    notify({ type: 'success', title: 'Kaynak kaydedildi' });
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {refModal && (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Eser / Makale Başlığı *</label>
              <input className="input-field" value={refModal.title} onChange={(e) => setRefModal({ ...refModal, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Yazarlar</label>
                <input className="input-field" placeholder="Yılmaz, A., Demir, B." value={refModal.authors} onChange={(e) => setRefModal({ ...refModal, authors: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Yıl</label>
                <input className="input-field" value={refModal.year} onChange={(e) => setRefModal({ ...refModal, year: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Dergi / Konferans / Kitap</label>
                <input className="input-field" value={refModal.source} onChange={(e) => setRefModal({ ...refModal, source: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Durum</label>
                <select className="input-field" value={refModal.status} onChange={(e) => setRefModal({ ...refModal, status: e.target.value as ThesisReference['status'] })}>
                  <option value="okunacak">Okunacak</option>
                  <option value="okunuyor">Okunuyor</option>
                  <option value="not-alindi">Not Alındı</option>
                  <option value="atif-yapildi">Atıf Yapıldı</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">DOI veya Bağlantı</label>
                <input className="input-field" placeholder="https://doi.org/..." value={refModal.doiOrUrl || ''} onChange={(e) => setRefModal({ ...refModal, doiOrUrl: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Etiketler (virgülle)</label>
                <input className="input-field" placeholder="yöntem, literatür" value={refTags} onChange={(e) => setRefTags(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Özet & Notlar</label>
              <textarea className="input-field min-h-[82px]" value={refModal.notes} onChange={(e) => setRefModal({ ...refModal, notes: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Makale PDF / Ek Dosya</label>
              <FileAttachments
                attachmentIds={refModal.attachmentIds}
                onChangeIds={(ids) => setRefModal({ ...refModal, attachmentIds: ids })}
                categoryId="yuksek-lisans"
                linkedType="thesis-ref"
                linkedId={refModal.id}
                compact
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Meeting Modal */}
      <Modal
        open={Boolean(meetModal)}
        onClose={() => setMeetModal(null)}
        title="Danışman Toplantı Notu"
        size="lg"
        footer={
          meetModal && (
            <div className="flex justify-between w-full">
              <button
                className="btn-danger"
                onClick={() => {
                  deleteMeeting(meetModal.id);
                  setMeetModal(null);
                }}
              >
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setMeetModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-violet-600 hover:bg-violet-500"
                  onClick={() => {
                    if (!meetModal.title.trim()) return;
                    upsertMeeting(meetModal);
                    setMeetModal(null);
                    notify({ type: 'success', title: 'Toplantı notu kaydedildi' });
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {meetModal && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tarih</label>
                <input type="date" className="input-field" value={meetModal.date} onChange={(e) => setMeetModal({ ...meetModal, date: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Başlık *</label>
                <input className="input-field" value={meetModal.title} onChange={(e) => setMeetModal({ ...meetModal, title: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Gündem</label>
              <input className="input-field" value={meetModal.agenda} onChange={(e) => setMeetModal({ ...meetModal, agenda: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Görüşme Notları</label>
              <textarea className="input-field min-h-[100px]" value={meetModal.notes} onChange={(e) => setMeetModal({ ...meetModal, notes: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold">Aksiyon Maddeleri</label>
              <div className="flex gap-2">
                <input
                  className="input-field py-2"
                  placeholder="Yeni aksiyon maddesi..."
                  value={meetNewAction}
                  onChange={(e) => setMeetNewAction(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && meetNewAction.trim()) {
                      e.preventDefault();
                      setMeetModal({
                        ...meetModal,
                        actionItems: [...meetModal.actionItems, { id: createId('ai'), text: meetNewAction.trim(), done: false }],
                      });
                      setMeetNewAction('');
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    if (!meetNewAction.trim()) return;
                    setMeetModal({
                      ...meetModal,
                      actionItems: [...meetModal.actionItems, { id: createId('ai'), text: meetNewAction.trim(), done: false }],
                    });
                    setMeetNewAction('');
                  }}
                >
                  Ekle
                </button>
              </div>
              {meetModal.actionItems.map((a) => (
                <div key={a.id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="flex-1 text-sm">{a.text}</span>
                  <button
                    onClick={() => setMeetModal({ ...meetModal, actionItems: meetModal.actionItems.filter((x) => x.id !== a.id) })}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ek Dosyalar</label>
              <FileAttachments
                attachmentIds={meetModal.attachmentIds}
                onChangeIds={(ids) => setMeetModal({ ...meetModal, attachmentIds: ids })}
                categoryId="yuksek-lisans"
                linkedType="thesis-meeting"
                linkedId={meetModal.id}
                compact
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
