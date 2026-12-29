import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Timer, Music, Save, Minus, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from './Modal';
import { playMetronomeClick, playTimerDone } from '../utils/audio';
import { createId, nowIso, todayStr } from '../utils/id';

export const FocusTimerModal: React.FC = () => {
  const { timerOpen, setTimerOpen, upsertGuitarSession, upsertWorkout, upsertGrowthEntry, notify } = useApp();
  const [tab, setTab] = useState<'timer' | 'metronome'>('timer');

  // Timer state
  const [targetMins, setTargetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [logTarget, setLogTarget] = useState<'gitar' | 'spor' | 'kisisel-gelisim'>('gitar');

  // Metronome state
  const [bpm, setBpm] = useState(90);
  const [metroRunning, setMetroRunning] = useState(false);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [currentBeat, setCurrentBeat] = useState(0);
  const beatRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playTimerDone();
          notify({ type: 'success', title: 'Süre doldu!', message: `${targetMins} dakikalık odak seansınız tamamlandı.` });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, targetMins, notify]);

  useEffect(() => {
    if (!metroRunning) {
      setCurrentBeat(0);
      beatRef.current = 0;
      return;
    }
    const intervalMs = Math.max(200, Math.round(60000 / bpm));
    const tick = () => {
      const b = beatRef.current % beatsPerBar;
      playMetronomeClick(b === 0);
      setCurrentBeat(b + 1);
      beatRef.current += 1;
    };
    tick();
    const id = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(id);
  }, [metroRunning, bpm, beatsPerBar]);

  const elapsedMins = Math.max(1, Math.round((targetMins * 60 - secondsLeft) / 60));
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const pct = targetMins > 0 ? ((targetMins * 60 - secondsLeft) / (targetMins * 60)) * 100 : 0;

  const setPreset = (mins: number) => {
    setRunning(false);
    setTargetMins(mins);
    setSecondsLeft(mins * 60);
  };

  const handleSaveSession = () => {
    const mins = secondsLeft === targetMins * 60 ? targetMins : elapsedMins;
    const ts = nowIso();
    if (logTarget === 'gitar') {
      upsertGuitarSession({
        id: createId('gs'),
        date: todayStr(),
        durationMinutes: mins,
        focus: 'Teknik',
        bpm,
        pieceName: 'Zamanlayıcı Çalışma Seansı',
        notes: 'Odak zamanlayıcısı üzerinden kaydedildi.',
        attachmentIds: [],
        updatedAt: ts,
      });
    } else if (logTarget === 'spor') {
      upsertWorkout({
        id: createId('wo'),
        date: todayStr(),
        type: 'Diğer',
        title: 'Zamanlayıcı Antrenman',
        durationMinutes: mins,
        intensity: 'Orta',
        notes: 'Odak zamanlayıcısı üzerinden kaydedildi.',
        attachmentIds: [],
        updatedAt: ts,
      });
    } else {
      upsertGrowthEntry({
        id: createId('gr'),
        date: todayStr(),
        kind: 'Alışkanlık',
        title: 'Derin Odaklanma Seansı',
        durationMinutes: mins,
        notes: 'Odak zamanlayıcısı üzerinden kaydedildi.',
        attachmentIds: [],
        updatedAt: ts,
      });
    }
    notify({ type: 'success', title: `${mins} dk seans kaydedildi` });
    setPreset(targetMins);
  };

  return (
    <Modal
      open={timerOpen}
      onClose={() => {
        setMetroRunning(false);
        setTimerOpen(false);
      }}
      title="Odak Zamanlayıcı & Metronom"
      subtitle="Çalışma veya gitar pratiğinizi ölçün ve doğrudan günlüğünüze kaydedin."
      size="sm"
    >
      <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-5">
        <button
          onClick={() => setTab('timer')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
            tab === 'timer'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-sm'
              : 'text-slate-500'
          }`}
        >
          <Timer className="w-3.5 h-3.5" /> Pomodoro / Sayaç
        </button>
        <button
          onClick={() => setTab('metronome')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
            tab === 'metronome'
              ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-300 shadow-sm'
              : 'text-slate-500'
          }`}
        >
          <Music className="w-3.5 h-3.5" /> Gitar Metronom
        </button>
      </div>

      {tab === 'timer' ? (
        <div className="flex flex-col items-center gap-5">
          <div className="flex gap-2">
            {[15, 25, 45, 60].map((m) => (
              <button
                key={m}
                onClick={() => setPreset(m)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  targetMins === m
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {m} dk
              </button>
            ))}
          </div>

          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg width="176" height="176" className="-rotate-90">
              <circle cx="88" cy="88" r="78" fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-100 dark:text-slate-800" />
              <circle
                cx="88"
                cy="88"
                r="78"
                fill="none"
                stroke="#4f46e5"
                strokeWidth="10"
                strokeDasharray={2 * Math.PI * 78}
                strokeDashoffset={2 * Math.PI * 78 * (1 - pct / 100)}
                strokeLinecap="round"
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute text-center">
              <div className="text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight">
                {mm}:{ss}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{running ? 'Odaklanılıyor...' : 'Hazır'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => setPreset(targetMins)} className="btn-secondary p-3 rounded-full" title="Sıfırla">
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setRunning((r) => !r)}
              className="btn-primary px-7 py-3 rounded-full text-base"
            >
              {running ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              {running ? 'Duraklat' : 'Başlat'}
            </button>
          </div>

          <div className="w-full pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <select
              className="input-field py-2 text-xs"
              value={logTarget}
              onChange={(e) => setLogTarget(e.target.value as 'gitar' | 'spor' | 'kisisel-gelisim')}
            >
              <option value="gitar">Gitar Çalışma olarak kaydet</option>
              <option value="spor">Spor Antrenmanı olarak kaydet</option>
              <option value="kisisel-gelisim">Kişisel Gelişim olarak kaydet</option>
            </select>
            <button onClick={handleSaveSession} className="btn-secondary shrink-0 py-2 text-xs">
              <Save className="w-3.5 h-3.5" /> Kaydet
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5">
          <div className="text-center">
            <div className="text-6xl font-extrabold font-mono text-amber-500 tabular-nums">{bpm}</div>
            <p className="text-xs font-semibold tracking-widest uppercase text-slate-400 mt-1">BPM</p>
          </div>

          <div className="flex items-center gap-3 w-full">
            <button onClick={() => setBpm((b) => Math.max(40, b - 5))} className="btn-secondary p-2 rounded-full">
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={40}
              max={220}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="flex-1 accent-amber-500"
            />
            <button onClick={() => setBpm((b) => Math.min(220, b + 5))} className="btn-secondary p-2 rounded-full">
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {Array.from({ length: beatsPerBar }).map((_, idx) => {
              const active = currentBeat === idx + 1;
              return (
                <div
                  key={idx}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    active
                      ? idx === 0
                        ? 'bg-amber-500 text-white scale-110 shadow-lg shadow-amber-500/40'
                        : 'bg-indigo-500 text-white scale-105'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {[3, 4, 6].map((sig) => (
              <button
                key={sig}
                onClick={() => setBeatsPerBar(sig)}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  beatsPerBar === sig
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {sig}/4
              </button>
            ))}
          </div>

          <button
            onClick={() => setMetroRunning((r) => !r)}
            className={`px-8 py-3 rounded-full text-base font-semibold inline-flex items-center gap-2 text-white shadow-sm cursor-pointer transition ${
              metroRunning ? 'bg-rose-500 hover:bg-rose-600' : 'bg-amber-500 hover:bg-amber-600'
            }`}
          >
            {metroRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {metroRunning ? 'Durdur' : 'Başlat'}
          </button>
        </div>
      )}
    </Modal>
  );
};
