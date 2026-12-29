import React, { useMemo, useState } from 'react';
import {
  Music,
  BookOpen,
  Dumbbell,
  Sparkles,
  Plus,
  Flame,
  Timer,
  Trash2,
  Quote,
  Star,
  RefreshCw,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Download,
  Upload,
  Link2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Book, GrowthEntry, GuitarPiece, GuitarSession, TrackerTab, Workout } from '../types';
import {
  computeGitarOkulumStreak,
  getGitarOkulumDailyExercises,
  getGitarOkulumTodayKey,
  parseGitarOkulumImport,
} from '../utils/gitarOkulum';
import {
  addDaysStr,
  computeStreak,
  createId,
  formatDateTr,
  formatMinutes,
  isDateInCurrentWeek,
  nowIso,
  todayStr,
} from '../utils/id';
import { Modal } from '../components/Modal';
import { WeeklyBarChart } from '../components/MiniChart';
import { AttachmentCountChip, FileAttachments } from '../components/FileAttachments';

export const TrackersView: React.FC = () => {
  const {
    data,
    activeTrackerTab,
    setActiveTrackerTab,
    setTimerOpen,
    upsertGuitarSession,
    deleteGuitarSession,
    upsertGuitarPiece,
    deleteGuitarPiece,
    toggleGitarOkulumExercise,
    setGitarOkulumAutoLog,
    importGitarOkulumState,
    syncGitarOkulumFromSnapshot,
    gitarOkulumLive,
    upsertEvent,
    upsertBook,
    deleteBook,
    upsertWorkout,
    deleteWorkout,
    upsertGrowthEntry,
    deleteGrowthEntry,
    notify,
  } = useApp();

  const [guitarSessionModal, setGuitarSessionModal] = useState<GuitarSession | null>(null);
  const [guitarPieceModal, setGuitarPieceModal] = useState<GuitarPiece | null>(null);
  const [bookModal, setBookModal] = useState<Book | null>(null);
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuotePage, setNewQuotePage] = useState('');
  const [workoutModal, setWorkoutModal] = useState<Workout | null>(null);
  const [growthModal, setGrowthModal] = useState<GrowthEntry | null>(null);
  const [goSyncModalOpen, setGoSyncModalOpen] = useState(false);
  const [goPasteText, setGoPasteText] = useState('');

  const today = todayStr();
  const goTodayKey = getGitarOkulumTodayKey();
  const goState = data.gitarOkulum;
  const goTodayExercises = useMemo(() => getGitarOkulumDailyExercises(), []);
  const goDoneToday = goState?.gdone?.[goTodayKey] || [];
  const goStreak = useMemo(() => computeGitarOkulumStreak(goState?.gdone), [goState?.gdone]);
  const goTotalMinsToday = goTodayExercises.reduce((sum, ex) => sum + ex.durationMinutes, 0);

  const tabs: { id: TrackerTab; label: string; icon: React.ComponentType<{ className?: string }>; color: string }[] = [
    { id: 'gitar', label: 'Gitar Çalışma', icon: Music, color: 'text-amber-600 dark:text-amber-400' },
    { id: 'kitap', label: 'Kitap Okuma', icon: BookOpen, color: 'text-pink-600 dark:text-pink-400' },
    { id: 'spor', label: 'Spor', icon: Dumbbell, color: 'text-rose-600 dark:text-rose-400' },
    { id: 'kisisel-gelisim', label: 'Kişisel Gelişim', icon: Sparkles, color: 'text-emerald-600 dark:text-emerald-400' },
  ];

  // Aggregations
  const guitarWeeklyMins = useMemo(
    () => data.guitarSessions.filter((s) => isDateInCurrentWeek(s.date)).reduce((a, b) => a + b.durationMinutes, 0),
    [data.guitarSessions]
  );
  const guitarStreak = useMemo(() => computeStreak(data.guitarSessions.map((s) => s.date)), [data.guitarSessions]);

  const sportWeeklyMins = useMemo(
    () => data.workouts.filter((w) => isDateInCurrentWeek(w.date)).reduce((a, b) => a + b.durationMinutes, 0),
    [data.workouts]
  );
  const sportStreak = useMemo(() => computeStreak(data.workouts.map((w) => w.date)), [data.workouts]);

  const growthWeeklyMins = useMemo(
    () => data.growthEntries.filter((g) => isDateInCurrentWeek(g.date)).reduce((a, b) => a + (b.durationMinutes || 0), 0),
    [data.growthEntries]
  );

  const build7DayChart = (entries: { date: string; durationMinutes?: number }[], color: string) => {
    const labels = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    return Array.from({ length: 7 }).map((_, i) => {
      const d = addDaysStr(today, i - 6);
      const dayIdx = new Date(`${d}T12:00:00`).getDay();
      const mins = entries.filter((e) => e.date === d).reduce((sum, e) => sum + (e.durationMinutes || 0), 0);
      return { label: labels[dayIdx], value: mins, color };
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Alışkanlık & Aktivite Takibi
          </h2>
          <p className="text-sm text-slate-500">
            Gitar, kitap okuma, spor ve kişisel gelişim kayıtlarınız ve dosya ekleriniz.
          </p>
        </div>
        <button onClick={() => setTimerOpen(true)} className="btn-secondary text-xs self-start sm:self-center">
          <Timer className="w-4 h-4 text-amber-500" /> Sayaç & Metronom
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTrackerTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTrackerTab(t.id)}
              className={`surface-card p-3 flex items-center justify-center gap-2 text-sm font-bold transition cursor-pointer ${
                active ? 'ring-2 ring-indigo-500 border-indigo-400' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <Icon className={`w-4 h-4 ${t.color}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* GUITAR TAB */}
      {activeTrackerTab === 'gitar' && (
        <div className="space-y-5">
          {/* Gitar Okulum Integration Card */}
          <div className="surface-card p-5 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/60 dark:from-amber-950/30 dark:via-slate-900 dark:to-orange-950/20 border-amber-200/80 dark:border-amber-800/50 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Link2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Gitar Okulum Günlük Programı
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300">
                      {goDoneToday.length}/3 tamamlandı
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                      <Flame className="w-3.5 h-3.5" /> {goStreak} gün seri
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        gitarOkulumLive
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${gitarOkulumLive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                      {gitarOkulumLive ? 'Canlı bağlı' : 'Dosya modu'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Masaüstündeki <strong>Gitar Okulum</strong> uygulamanızla aynı günlük 3 egzersiz rotasyonu ({goTotalMinsToday} dk). İşaretlediğiniz egzersizler otomatik seansa dönüşür ve Drive ile iPhone’a eşitlenir.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    const startHour = 21;
                    const endTotalMins = startHour * 60 + goTotalMinsToday;
                    const eh = String(Math.floor(endTotalMins / 60) % 24).padStart(2, '0');
                    const em = String(endTotalMins % 60).padStart(2, '0');
                    upsertEvent({
                      id: createId('ev'),
                      title: 'Gitar Okulum Günlük Antrenman',
                      categoryId: 'gitar',
                      date: today,
                      startTime: `${String(startHour).padStart(2, '0')}:00`,
                      endTime: `${eh}:${em}`,
                      notes: goTodayExercises.map((ex, idx) => `${idx + 1}. ${ex.title} (${ex.durationLabel}): ${ex.description}`).join('\n'),
                      completed: goDoneToday.length === 3,
                      reminderMinutesBefore: 10,
                      attachmentIds: [],
                      updatedAt: nowIso(),
                    });
                    notify({
                      type: 'success',
                      title: 'Planlayıcıya eklendi',
                      message: `Bugün 21:00–${eh}:${em} bloğu oluşturuldu.`,
                    });
                  }}
                  className="btn-secondary text-xs py-1.5"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-indigo-500" /> Planlayıcıya Ekle
                </button>
                <button
                  onClick={() => syncGitarOkulumFromSnapshot(false)}
                  className="btn-secondary text-xs py-1.5"
                  title="Bilgisayardaki Gitar Okulum snapshot dosyasını yükle"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-600" /> Eşitle
                </button>
                <button
                  onClick={() => setGoSyncModalOpen(true)}
                  className="btn-secondary text-xs py-1.5"
                >
                  İçe / Dışa Aktar
                </button>
              </div>
            </div>

            {/* 3 Daily Exercises */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {goTodayExercises.map((ex, slotIdx) => {
                const done = goDoneToday.includes(slotIdx);
                return (
                  <button
                    key={ex.idx}
                    type="button"
                    onClick={() => toggleGitarOkulumExercise(goTodayKey, slotIdx)}
                    className={`text-left p-3.5 rounded-2xl border transition cursor-pointer flex items-start gap-2.5 ${
                      done
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300/70 dark:border-emerald-800/60'
                        : 'bg-white dark:bg-slate-900/80 border-slate-200/80 dark:border-slate-700/70 hover:border-amber-400'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm font-bold ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                          {ex.title}
                        </span>
                        <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 shrink-0">
                          {ex.durationLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                        {ex.description}
                      </p>
                      <span className="inline-block text-[10px] font-semibold text-slate-400 mt-1.5">
                        {ex.focus}{ex.defaultBpm ? ` · ${ex.defaultBpm} BPM` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-500">Gitar Okulum Şarkıları:</span>
                {(goState?.songs || []).length === 0 ? (
                  <span className="text-slate-400">Henüz şarkı çekilmedi</span>
                ) : (
                  (goState?.songs || []).map((song) => {
                    const inRep = data.guitarPieces.some(
                      (p) => p.title.toLowerCase() === song.toLowerCase() || song.toLowerCase().includes(p.title.toLowerCase())
                    );
                    return (
                      <span
                        key={song}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/50 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                      >
                        🎵 {song}
                        {inRep ? (
                          <span className="text-emerald-600 text-[10px]">✓</span>
                        ) : (
                          <button
                            onClick={() => {
                              const dashIdx = song.indexOf(' - ');
                              upsertGuitarPiece({
                                id: createId('gp'),
                                title: song,
                                artist: dashIdx > 0 ? song.slice(0, dashIdx).trim() : '',
                                difficulty: 'Orta',
                                mastery: 20,
                                tuning: 'Standart (EADGBE)',
                                notes: 'Gitar Okulum uygulamasından eklendi.',
                                attachmentIds: [],
                                updatedAt: nowIso(),
                              });
                              notify({ type: 'success', title: `${song} repertuvara eklendi` });
                            }}
                            className="text-amber-600 hover:underline cursor-pointer"
                          >
                            + Ekle
                          </button>
                        )}
                      </span>
                    );
                  })
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={goState?.autoLogSessions !== false}
                  onChange={(e) => setGitarOkulumAutoLog(e.target.checked)}
                  className="rounded accent-amber-500"
                />
                Otomatik seans kaydı
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="surface-card p-5 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Haftalık Gitar Pratiği</p>
                <p className="text-3xl font-extrabold mt-1">{formatMinutes(guitarWeeklyMins)}</p>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" /> {guitarStreak} gün kesintisiz seri
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setGuitarSessionModal({
                      id: createId('gs'),
                      date: today,
                      durationMinutes: 30,
                      focus: 'Teknik',
                      bpm: 90,
                      pieceName: '',
                      notes: '',
                      attachmentIds: [],
                      updatedAt: nowIso(),
                    })
                  }
                  className="btn-primary bg-amber-500 hover:bg-amber-600 flex-1 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Seans Ekle
                </button>
                <button onClick={() => setTimerOpen(true)} className="btn-secondary text-xs">
                  Metronom
                </button>
              </div>
            </div>
            <div className="surface-card p-5 lg:col-span-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Son 7 Gün Çalışma Süresi</p>
              <WeeklyBarChart data={build7DayChart(data.guitarSessions, '#f59e0b')} height={100} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Repertoire */}
            <div className="surface-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">Repertuvar & Parçalar</h3>
                <button
                  onClick={() =>
                    setGuitarPieceModal({
                      id: createId('gp'),
                      title: '',
                      artist: '',
                      difficulty: 'Orta',
                      mastery: 25,
                      currentBpm: 70,
                      targetBpm: 110,
                      tuning: 'Standart (EADGBE)',
                      notes: '',
                      attachmentIds: [],
                      updatedAt: nowIso(),
                    })
                  }
                  className="btn-secondary text-xs py-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Parça Ekle
                </button>
              </div>
              {data.guitarPieces.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">Henüz parça eklenmedi.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.guitarPieces.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setGuitarPieceModal(p)}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{p.title}</p>
                          <p className="text-xs text-slate-500">
                            {p.artist || '—'} · {p.difficulty} {p.currentBpm ? `· ${p.currentBpm}/${p.targetBpm || '?'} BPM` : ''}
                          </p>
                        </div>
                        <AttachmentCountChip count={p.attachmentIds.length} />
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: `${p.mastery}%` }} />
                        </div>
                        <span className="text-[11px] font-bold font-mono text-amber-600">%{p.mastery}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sessions */}
            <div className="surface-card p-5 space-y-3">
              <h3 className="font-bold text-slate-900 dark:text-white">Son Çalışma Seansları</h3>
              {data.guitarSessions.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">Henüz seans kaydı yok.</p>
              ) : (
                <div className="space-y-2">
                  {[...data.guitarSessions]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((s) => (
                      <div
                        key={s.id}
                        onClick={() => setGuitarSessionModal(s)}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{s.pieceName || s.focus}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {formatDateTr(s.date)} · {s.focus} {s.bpm ? `· ${s.bpm} BPM` : ''}
                          </p>
                          {s.notes && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{s.notes}</p>}
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                            {s.durationMinutes} dk
                          </span>
                          <div><AttachmentCountChip count={s.attachmentIds.length} /></div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BOOKS TAB */}
      {activeTrackerTab === 'kitap' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-3 text-xs font-semibold text-slate-500">
              <span>Okuyorum: <strong className="text-pink-600">{data.books.filter((b) => b.status === 'okuyorum').length}</strong></span>
              <span>Okunacak: <strong className="text-slate-700 dark:text-slate-200">{data.books.filter((b) => b.status === 'okunacak').length}</strong></span>
              <span>Bitirilen: <strong className="text-emerald-600">{data.books.filter((b) => b.status === 'bitti').length}</strong></span>
            </div>
            <button
              onClick={() => {
                setBookModal({
                  id: createId('book'),
                  title: '',
                  author: '',
                  totalPages: 300,
                  currentPage: 0,
                  status: 'okuyorum',
                  startDate: today,
                  genre: '',
                  coverColor: '#ec4899',
                  notes: '',
                  quotes: [],
                  attachmentIds: [],
                  updatedAt: nowIso(),
                });
                setNewQuoteText('');
                setNewQuotePage('');
              }}
              className="btn-primary bg-pink-600 hover:bg-pink-500 text-xs"
            >
              <Plus className="w-4 h-4" /> Kitap Ekle
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {data.books.map((b) => {
              const pct = b.totalPages > 0 ? Math.min(100, Math.round((b.currentPage / b.totalPages) * 100)) : 0;
              return (
                <div key={b.id} className="surface-card p-4 flex flex-col gap-3">
                  <div className="flex gap-3.5 cursor-pointer" onClick={() => { setBookModal(b); setNewQuoteText(''); setNewQuotePage(''); }}>
                    <div
                      className="w-14 h-20 rounded-xl shrink-0 shadow-inner flex items-center justify-center text-white font-bold text-lg"
                      style={{ backgroundColor: b.coverColor || '#ec4899' }}
                    >
                      {b.title.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        b.status === 'bitti'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : b.status === 'okuyorum'
                          ? 'bg-pink-50 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}>
                        {b.status === 'bitti' ? 'Bitti' : b.status === 'okuyorum' ? 'Okuyorum' : 'Okunacak'}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-2">{b.title}</h4>
                      <p className="text-xs text-slate-500 truncate">{b.author}</p>
                      {b.rating ? (
                        <div className="flex items-center gap-0.5 mt-1 text-amber-400">
                          {Array.from({ length: b.rating }).map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-current" />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>{b.currentPage} / {b.totalPages} sayfa</span>
                      <span className="font-bold text-pink-600">%{pct}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-pink-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex gap-1.5">
                      {b.status !== 'bitti' && (
                        <>
                          <button
                            onClick={() => {
                              const nextPage = Math.min(b.totalPages, b.currentPage + 10);
                              upsertBook({
                                ...b,
                                currentPage: nextPage,
                                status: nextPage >= b.totalPages ? 'bitti' : 'okuyorum',
                                finishDate: nextPage >= b.totalPages ? today : undefined,
                              });
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-pink-100 dark:bg-slate-800 text-[11px] font-semibold cursor-pointer"
                          >
                            +10 sf
                          </button>
                          <button
                            onClick={() => {
                              const nextPage = Math.min(b.totalPages, b.currentPage + 25);
                              upsertBook({
                                ...b,
                                currentPage: nextPage,
                                status: nextPage >= b.totalPages ? 'bitti' : 'okuyorum',
                                finishDate: nextPage >= b.totalPages ? today : undefined,
                              });
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-pink-100 dark:bg-slate-800 text-[11px] font-semibold cursor-pointer"
                          >
                            +25 sf
                          </button>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      {b.quotes.length > 0 && (
                        <span className="inline-flex items-center gap-0.5"><Quote className="w-3 h-3" /> {b.quotes.length}</span>
                      )}
                      <AttachmentCountChip count={b.attachmentIds.length} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {data.books.length === 0 && (
            <div className="surface-card py-12 text-center text-sm text-slate-500">Kütüphaneniz boş.</div>
          )}
        </div>
      )}

      {/* SPORT TAB */}
      {activeTrackerTab === 'spor' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="surface-card p-5 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Haftalık Spor</p>
                <p className="text-3xl font-extrabold mt-1">{formatMinutes(sportWeeklyMins)}</p>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" /> {sportStreak} günlük seri · Toplam {data.workouts.length} kayıt
                </p>
              </div>
              <button
                onClick={() =>
                  setWorkoutModal({
                    id: createId('wo'),
                    date: today,
                    type: 'Ağırlık',
                    title: '',
                    durationMinutes: 45,
                    intensity: 'Orta',
                    metrics: '',
                    energyRating: 4,
                    notes: '',
                    attachmentIds: [],
                    updatedAt: nowIso(),
                  })
                }
                className="btn-primary bg-rose-500 hover:bg-rose-600 text-xs"
              >
                <Plus className="w-4 h-4" /> Antrenman Ekle
              </button>
            </div>
            <div className="surface-card p-5 lg:col-span-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Son 7 Gün Antrenman Süresi</p>
              <WeeklyBarChart data={build7DayChart(data.workouts, '#ef4444')} height={100} />
            </div>
          </div>

          <div className="space-y-2.5">
            {[...data.workouts]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((w) => (
                <div
                  key={w.id}
                  onClick={() => setWorkoutModal(w)}
                  className="surface-card p-4 hover:border-rose-300 dark:hover:border-rose-700 transition cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
                        {w.type}
                      </span>
                      <span className="text-xs text-slate-500">{formatDateTr(w.date)}</span>
                      <span className="text-[11px] text-slate-400">Yoğunluk: {w.intensity}</span>
                    </div>
                    <h4 className="text-sm font-bold mt-1">{w.title}</h4>
                    {w.metrics && <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{w.metrics}</p>}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800">
                      {w.durationMinutes} dk
                    </span>
                    <div><AttachmentCountChip count={w.attachmentIds.length} /></div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* PERSONAL GROWTH TAB */}
      {activeTrackerTab === 'kisisel-gelisim' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="surface-card p-5 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Haftalık Gelişim</p>
                <p className="text-3xl font-extrabold mt-1">{formatMinutes(growthWeeklyMins)}</p>
                <p className="text-xs text-slate-500 mt-1">{data.growthEntries.length} hedef & günlük kaydı</p>
              </div>
              <button
                onClick={() =>
                  setGrowthModal({
                    id: createId('gr'),
                    date: today,
                    kind: 'Hedef',
                    title: '',
                    durationMinutes: 30,
                    progress: 20,
                    notes: '',
                    attachmentIds: [],
                    updatedAt: nowIso(),
                  })
                }
                className="btn-primary bg-emerald-600 hover:bg-emerald-500 text-xs"
              >
                <Plus className="w-4 h-4" /> Kayıt / Hedef Ekle
              </button>
            </div>
            <div className="surface-card p-5 lg:col-span-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Son 7 Gün Gelişim Süresi</p>
              <WeeklyBarChart data={build7DayChart(data.growthEntries, '#10b981')} height={100} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[...data.growthEntries]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((g) => (
                <div
                  key={g.id}
                  onClick={() => setGrowthModal(g)}
                  className="surface-card p-4 hover:border-emerald-300 dark:hover:border-emerald-700 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      {g.kind}
                    </span>
                    <span className="text-xs text-slate-400">{formatDateTr(g.date)}</span>
                  </div>
                  <h4 className="text-sm font-bold">{g.title}</h4>
                  {g.notes && <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">{g.notes}</p>}
                  {typeof g.progress === 'number' && (
                    <div className="flex items-center gap-2 pt-1">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${g.progress}%` }} />
                      </div>
                      <span className="text-[11px] font-bold text-emerald-600">%{g.progress}</span>
                    </div>
                  )}
                  <AttachmentCountChip count={g.attachmentIds.length} />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Gitar Okulum Import/Export Modal */}
      <Modal
        open={goSyncModalOpen}
        onClose={() => setGoSyncModalOpen(false)}
        title="Gitar Okulum İlerleme Aktarımı"
        subtitle="Masaüstü Gitar Okulum (gdone) verisini içe veya dışa aktarabilirsiniz."
        size="md"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setGoSyncModalOpen(false)}>Kapat</button>
            <button
              className="btn-primary bg-amber-500 hover:bg-amber-600"
              onClick={() => {
                try {
                  const payload = parseGitarOkulumImport(goPasteText);
                  const { addedSongs, mergedDays } = importGitarOkulumState({
                    ...payload,
                    addSongsToRepertoire: true,
                  });
                  setGoPasteText('');
                  setGoSyncModalOpen(false);
                  notify({
                    type: 'success',
                    title: 'İçe aktarım tamamlandı',
                    message: `${mergedDays} günlük ilerleme ve ${addedSongs} yeni şarkı eklendi.`,
                  });
                } catch (err) {
                  notify({
                    type: 'error',
                    title: 'Geçersiz veri',
                    message: err instanceof Error ? err.message : 'JSON biçimini kontrol edin.',
                  });
                }
              }}
            >
              <Upload className="w-4 h-4" /> JSON İçe Aktar
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
            <p className="font-bold text-slate-800 dark:text-slate-100">1. Bilgisayardan Otomatik Okuma</p>
            <p>
              <code>Baslat.bat</code> dosyası her açılışta <code>Gitar Okulum</code> klasöründeki ilerlemenizi ve Guitar Pro şarkılarınızı otomatik tarar. İsterseniz terminalde <code>npm.cmd run sync:gitar</code> çalıştırıp <strong>Eşitle</strong> butonuna basabilirsiniz.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-bold text-slate-800 dark:text-slate-100">2. Manuel JSON Yapıştır (localStorage.gdone veya snapshot)</p>
            <textarea
              className="input-field font-mono text-[11px] min-h-[110px]"
              placeholder='{"2026-12-27":[0,1,2]}'
              value={goPasteText}
              onChange={(e) => setGoPasteText(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Mevcut kayıt: <strong>{Object.keys(goState?.gdone || {}).length} gün</strong> · <strong>{(goState?.songs || []).length} şarkı</strong></span>
            <button
              type="button"
              className="btn-secondary text-xs py-1.5"
              onClick={() => {
                const json = JSON.stringify(
                  { source: 'kisisel-asistan', exportedAt: nowIso(), gdone: goState?.gdone || {}, songs: goState?.songs || [] },
                  null,
                  2
                );
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'gitar-okulum-ilerleme.json';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                notify({ type: 'success', title: 'gitar-okulum-ilerleme.json indirildi' });
              }}
            >
              <Download className="w-3.5 h-3.5" /> Dışa Aktar (.json)
            </button>
          </div>
        </div>
      </Modal>

      {/* Guitar Session Modal */}
      <Modal
        open={Boolean(guitarSessionModal)}
        onClose={() => setGuitarSessionModal(null)}
        title="Gitar Çalışma Seansı"
        footer={
          guitarSessionModal && (
            <div className="flex justify-between w-full">
              <button className="btn-danger" onClick={() => { deleteGuitarSession(guitarSessionModal.id); setGuitarSessionModal(null); }}>
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setGuitarSessionModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-amber-500 hover:bg-amber-600"
                  onClick={() => {
                    upsertGuitarSession(guitarSessionModal);
                    setGuitarSessionModal(null);
                    notify({ type: 'success', title: 'Gitar seansı kaydedildi' });
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {guitarSessionModal && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tarih</label>
                <input type="date" className="input-field" value={guitarSessionModal.date} onChange={(e) => setGuitarSessionModal({ ...guitarSessionModal, date: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Süre (dk)</label>
                <input type="number" className="input-field" min={1} value={guitarSessionModal.durationMinutes} onChange={(e) => setGuitarSessionModal({ ...guitarSessionModal, durationMinutes: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">BPM</label>
                <input type="number" className="input-field" value={guitarSessionModal.bpm || ''} onChange={(e) => setGuitarSessionModal({ ...guitarSessionModal, bpm: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Odak Alanı</label>
                <select className="input-field" value={guitarSessionModal.focus} onChange={(e) => setGuitarSessionModal({ ...guitarSessionModal, focus: e.target.value as GuitarSession['focus'] })}>
                  {['Teknik', 'Akor & Ritim', 'Gam & Teori', 'Repertuvar', 'Doğaçlama', 'Kulak Eğitimi'].map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Parça / Egzersiz</label>
                <input className="input-field" value={guitarSessionModal.pieceName || ''} onChange={(e) => setGuitarSessionModal({ ...guitarSessionModal, pieceName: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notlar</label>
              <textarea className="input-field min-h-[76px]" value={guitarSessionModal.notes} onChange={(e) => setGuitarSessionModal({ ...guitarSessionModal, notes: e.target.value })} />
            </div>
            <FileAttachments
              attachmentIds={guitarSessionModal.attachmentIds}
              onChangeIds={(ids) => setGuitarSessionModal({ ...guitarSessionModal, attachmentIds: ids })}
              categoryId="gitar"
              linkedType="guitar-session"
              linkedId={guitarSessionModal.id}
              compact
            />
          </div>
        )}
      </Modal>

      {/* Guitar Piece Modal */}
      <Modal
        open={Boolean(guitarPieceModal)}
        onClose={() => setGuitarPieceModal(null)}
        title="Repertuvar Parçası"
        footer={
          guitarPieceModal && (
            <div className="flex justify-between w-full">
              <button className="btn-danger" onClick={() => { deleteGuitarPiece(guitarPieceModal.id); setGuitarPieceModal(null); }}>
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setGuitarPieceModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-amber-500 hover:bg-amber-600"
                  onClick={() => {
                    if (!guitarPieceModal.title.trim()) return;
                    upsertGuitarPiece(guitarPieceModal);
                    setGuitarPieceModal(null);
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {guitarPieceModal && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Parça Adı *</label>
                <input className="input-field" value={guitarPieceModal.title} onChange={(e) => setGuitarPieceModal({ ...guitarPieceModal, title: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Sanatçı / Besteci</label>
                <input className="input-field" value={guitarPieceModal.artist} onChange={(e) => setGuitarPieceModal({ ...guitarPieceModal, artist: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Zorluk</label>
                <select className="input-field" value={guitarPieceModal.difficulty} onChange={(e) => setGuitarPieceModal({ ...guitarPieceModal, difficulty: e.target.value as GuitarPiece['difficulty'] })}>
                  <option value="Başlangıç">Başlangıç</option>
                  <option value="Orta">Orta</option>
                  <option value="İleri">İleri</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Güncel BPM</label>
                <input type="number" className="input-field" value={guitarPieceModal.currentBpm || ''} onChange={(e) => setGuitarPieceModal({ ...guitarPieceModal, currentBpm: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Hedef BPM</label>
                <input type="number" className="input-field" value={guitarPieceModal.targetBpm || ''} onChange={(e) => setGuitarPieceModal({ ...guitarPieceModal, targetBpm: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Hakimiyet (%{guitarPieceModal.mastery})</label>
              <input type="range" min={0} max={100} step={5} value={guitarPieceModal.mastery} onChange={(e) => setGuitarPieceModal({ ...guitarPieceModal, mastery: Number(e.target.value) })} className="w-full accent-amber-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notlar / Akort</label>
              <textarea className="input-field min-h-[70px]" value={guitarPieceModal.notes} onChange={(e) => setGuitarPieceModal({ ...guitarPieceModal, notes: e.target.value })} />
            </div>
            <FileAttachments
              attachmentIds={guitarPieceModal.attachmentIds}
              onChangeIds={(ids) => setGuitarPieceModal({ ...guitarPieceModal, attachmentIds: ids })}
              categoryId="gitar"
              linkedType="guitar-piece"
              linkedId={guitarPieceModal.id}
              compact
            />
          </div>
        )}
      </Modal>

      {/* Book Modal */}
      <Modal
        open={Boolean(bookModal)}
        onClose={() => setBookModal(null)}
        title="Kitap Detayları & Alıntılar"
        size="lg"
        footer={
          bookModal && (
            <div className="flex justify-between w-full">
              <button className="btn-danger" onClick={() => { deleteBook(bookModal.id); setBookModal(null); }}>
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setBookModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-pink-600 hover:bg-pink-500"
                  onClick={() => {
                    if (!bookModal.title.trim()) return;
                    upsertBook(bookModal);
                    setBookModal(null);
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {bookModal && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Kitap Adı *</label>
                <input className="input-field" value={bookModal.title} onChange={(e) => setBookModal({ ...bookModal, title: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Yazar</label>
                <input className="input-field" value={bookModal.author} onChange={(e) => setBookModal({ ...bookModal, author: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Durum</label>
                <select className="input-field" value={bookModal.status} onChange={(e) => setBookModal({ ...bookModal, status: e.target.value as Book['status'] })}>
                  <option value="okunacak">Okunacak</option>
                  <option value="okuyorum">Okuyorum</option>
                  <option value="bitti">Bitti</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Mevcut Sayfa</label>
                <input type="number" className="input-field" min={0} value={bookModal.currentPage} onChange={(e) => setBookModal({ ...bookModal, currentPage: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Toplam Sayfa</label>
                <input type="number" className="input-field" min={1} value={bookModal.totalPages} onChange={(e) => setBookModal({ ...bookModal, totalPages: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kapak Rengi</label>
                <input type="color" className="w-full h-10 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-700" value={bookModal.coverColor} onChange={(e) => setBookModal({ ...bookModal, coverColor: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Puan (1–5)</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setBookModal({ ...bookModal, rating: n })}
                    className={`p-1.5 rounded-lg cursor-pointer ${(bookModal.rating || 0) >= n ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}`}
                  >
                    <Star className="w-5 h-5 fill-current" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notlar / Değerlendirme</label>
              <textarea className="input-field min-h-[72px]" value={bookModal.notes} onChange={(e) => setBookModal({ ...bookModal, notes: e.target.value })} />
            </div>
            {/* Quotes */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">Alıntılar</label>
              <div className="flex gap-2">
                <input className="input-field py-2 w-20 shrink-0" placeholder="Sf." value={newQuotePage} onChange={(e) => setNewQuotePage(e.target.value)} />
                <input className="input-field py-2 flex-1" placeholder="Alıntı metni..." value={newQuoteText} onChange={(e) => setNewQuoteText(e.target.value)} />
                <button
                  type="button"
                  className="btn-secondary shrink-0"
                  onClick={() => {
                    if (!newQuoteText.trim()) return;
                    setBookModal({
                      ...bookModal,
                      quotes: [...bookModal.quotes, { id: createId('q'), page: newQuotePage, text: newQuoteText.trim(), createdAt: nowIso() }],
                    });
                    setNewQuoteText('');
                    setNewQuotePage('');
                  }}
                >
                  Ekle
                </button>
              </div>
              {bookModal.quotes.map((q) => (
                <div key={q.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-start gap-2 text-xs">
                  <Quote className="w-3.5 h-3.5 text-pink-500 shrink-0 mt-0.5" />
                  <p className="flex-1 italic">{q.text}{q.page ? ` (sf. ${q.page})` : ''}</p>
                  <button onClick={() => setBookModal({ ...bookModal, quotes: bookModal.quotes.filter((x) => x.id !== q.id) })} className="text-slate-400 hover:text-rose-500 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <FileAttachments
              attachmentIds={bookModal.attachmentIds}
              onChangeIds={(ids) => setBookModal({ ...bookModal, attachmentIds: ids })}
              categoryId="kitap"
              linkedType="book"
              linkedId={bookModal.id}
              compact
            />
          </div>
        )}
      </Modal>

      {/* Workout Modal */}
      <Modal
        open={Boolean(workoutModal)}
        onClose={() => setWorkoutModal(null)}
        title="Spor Antrenmanı"
        footer={
          workoutModal && (
            <div className="flex justify-between w-full">
              <button className="btn-danger" onClick={() => { deleteWorkout(workoutModal.id); setWorkoutModal(null); }}>
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setWorkoutModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-rose-500 hover:bg-rose-600"
                  onClick={() => {
                    if (!workoutModal.title.trim()) return;
                    upsertWorkout(workoutModal);
                    setWorkoutModal(null);
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {workoutModal && (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Antrenman Başlığı *</label>
              <input className="input-field" placeholder="Örn: Push günü / 5K koşu" value={workoutModal.title} onChange={(e) => setWorkoutModal({ ...workoutModal, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tarih</label>
                <input type="date" className="input-field" value={workoutModal.date} onChange={(e) => setWorkoutModal({ ...workoutModal, date: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tür</label>
                <select className="input-field" value={workoutModal.type} onChange={(e) => setWorkoutModal({ ...workoutModal, type: e.target.value as Workout['type'] })}>
                  {['Ağırlık', 'Koşu', 'Kardiyo', 'Yüzme', 'Yoga / Esneme', 'Bisiklet', 'Yürüyüş', 'Diğer'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Süre (dk)</label>
                <input type="number" className="input-field" value={workoutModal.durationMinutes} onChange={(e) => setWorkoutModal({ ...workoutModal, durationMinutes: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Yoğunluk</label>
                <select className="input-field" value={workoutModal.intensity} onChange={(e) => setWorkoutModal({ ...workoutModal, intensity: e.target.value as Workout['intensity'] })}>
                  <option value="Hafif">Hafif</option>
                  <option value="Orta">Orta</option>
                  <option value="Yüksek">Yüksek</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Set / Mesafe / Performans Özeti</label>
              <input className="input-field" placeholder="Örn: 5.2 km · 28 dk veya Bench 4x8" value={workoutModal.metrics || ''} onChange={(e) => setWorkoutModal({ ...workoutModal, metrics: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notlar</label>
              <textarea className="input-field min-h-[70px]" value={workoutModal.notes} onChange={(e) => setWorkoutModal({ ...workoutModal, notes: e.target.value })} />
            </div>
            <FileAttachments
              attachmentIds={workoutModal.attachmentIds}
              onChangeIds={(ids) => setWorkoutModal({ ...workoutModal, attachmentIds: ids })}
              categoryId="spor"
              linkedType="workout"
              linkedId={workoutModal.id}
              compact
            />
          </div>
        )}
      </Modal>

      {/* Growth Modal */}
      <Modal
        open={Boolean(growthModal)}
        onClose={() => setGrowthModal(null)}
        title="Kişisel Gelişim Kaydı"
        footer={
          growthModal && (
            <div className="flex justify-between w-full">
              <button className="btn-danger" onClick={() => { deleteGrowthEntry(growthModal.id); setGrowthModal(null); }}>
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setGrowthModal(null)}>İptal</button>
                <button
                  className="btn-primary bg-emerald-600 hover:bg-emerald-500"
                  onClick={() => {
                    if (!growthModal.title.trim()) return;
                    upsertGrowthEntry(growthModal);
                    setGrowthModal(null);
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {growthModal && (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Başlık *</label>
              <input className="input-field" value={growthModal.title} onChange={(e) => setGrowthModal({ ...growthModal, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tarih</label>
                <input type="date" className="input-field" value={growthModal.date} onChange={(e) => setGrowthModal({ ...growthModal, date: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tür</label>
                <select className="input-field" value={growthModal.kind} onChange={(e) => setGrowthModal({ ...growthModal, kind: e.target.value as GrowthEntry['kind'] })}>
                  {['Kurs / Eğitim', 'Alışkanlık', 'Günlük Yansıma', 'Hedef'].map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Süre (dk)</label>
                <input type="number" className="input-field" value={growthModal.durationMinutes || ''} onChange={(e) => setGrowthModal({ ...growthModal, durationMinutes: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">İlerleme (%{growthModal.progress ?? 0})</label>
              <input type="range" min={0} max={100} step={5} value={growthModal.progress ?? 0} onChange={(e) => setGrowthModal({ ...growthModal, progress: Number(e.target.value) })} className="w-full accent-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Yansıma / Not</label>
              <textarea className="input-field min-h-[86px]" value={growthModal.notes} onChange={(e) => setGrowthModal({ ...growthModal, notes: e.target.value })} />
            </div>
            <FileAttachments
              attachmentIds={growthModal.attachmentIds}
              onChangeIds={(ids) => setGrowthModal({ ...growthModal, attachmentIds: ids })}
              categoryId="kisisel-gelisim"
              linkedType="growth"
              linkedId={growthModal.id}
              compact
            />
          </div>
        )}
      </Modal>
    </div>
  );
};
