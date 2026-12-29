import type { GuitarSession, GitarOkulumState } from '../types';

export interface GitarOkulumExercise {
  idx: number;
  title: string;
  description: string;
  durationLabel: string;
  durationMinutes: number;
  focus: GuitarSession['focus'];
  defaultBpm?: number;
}

/**
 * Exact mirror of Gitar Okulum's `EX` rotation catalog (`gitar-okulum/index.html`).
 * Keeping the same order and `dayN + i * 3` formula guarantees identical daily exercises
 * between Gitar Okulum (Windows desktop) and Kişisel Asistan (PC & iPhone 12).
 */
export const GITAR_OKULUM_EXERCISES: GitarOkulumExercise[] = [
  {
    idx: 0,
    title: 'Kromatik ısınma',
    description: '1-2-3-4 parmak düzeni, tüm teller, 60 BPM',
    durationLabel: '10 dk',
    durationMinutes: 10,
    focus: 'Teknik',
    defaultBpm: 60,
  },
  {
    idx: 1,
    title: 'Gam çalışması',
    description: 'Seçili tonun majör gamını 2 oktav, 70 BPM',
    durationLabel: '10 dk',
    durationMinutes: 10,
    focus: 'Gam & Teori',
    defaultBpm: 70,
  },
  {
    idx: 2,
    title: 'Akor geçişleri',
    description: 'Am–C–G–D arası geçiş, 1 dakika kesintisiz',
    durationLabel: '10 dk',
    durationMinutes: 10,
    focus: 'Akor & Ritim',
  },
  {
    idx: 3,
    title: 'Strumming',
    description: 'Aşağı-aşağı-yukarı-yukarı-aşağı-yukarı kalıbı',
    durationLabel: '10 dk',
    durationMinutes: 10,
    focus: 'Akor & Ritim',
  },
  {
    idx: 4,
    title: 'Pentatonik kutu',
    description: 'Am pentatonik 1. kutu, yukarı ve aşağı',
    durationLabel: '10 dk',
    durationMinutes: 10,
    focus: 'Gam & Teori',
  },
  {
    idx: 5,
    title: 'Barre akorlar',
    description: 'F ve Bm akorlarını temiz sesle tut, 10 tekrar',
    durationLabel: '10 dk',
    durationMinutes: 10,
    focus: 'Teknik',
  },
  {
    idx: 6,
    title: 'Kulak eğitimi',
    description: 'Bir akoru çal, derecesini tahmin et',
    durationLabel: '10 dk',
    durationMinutes: 10,
    focus: 'Kulak Eğitimi',
  },
  {
    idx: 7,
    title: 'Şarkı çalışma',
    description: 'Seçtiğin şarkıdan 4 ölçü, %75 hızda',
    durationLabel: '15 dk',
    durationMinutes: 15,
    focus: 'Repertuvar',
  },
];

export function getGitarOkulumTodayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getGitarOkulumDailyExercises(dateMs = Date.now()): GitarOkulumExercise[] {
  const n = Math.floor(dateMs / 864e5);
  return [0, 1, 2].map((i) => GITAR_OKULUM_EXERCISES[(n + i * 3) % GITAR_OKULUM_EXERCISES.length]);
}

export function computeGitarOkulumStreak(gdone: Record<string, number[]> = {}): number {
  let c = 0;
  const cursor = new Date();
  // Match Gitar Okulum's streak calculation, allowing today to be unstarted if yesterday had completions
  const todayKey = getGitarOkulumTodayKey(cursor);
  if (!(gdone[todayKey] || []).length) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((gdone[getGitarOkulumTodayKey(cursor)] || []).length > 0) {
    c += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return c;
}

export function mergeGitarOkulumState(
  a?: GitarOkulumState,
  b?: GitarOkulumState
): GitarOkulumState {
  const gdone: Record<string, number[]> = {};
  const allDates = new Set([
    ...Object.keys(a?.gdone || {}),
    ...Object.keys(b?.gdone || {}),
  ]);
  for (const d of allDates) {
    const merged = Array.from(new Set([...(a?.gdone?.[d] || []), ...(b?.gdone?.[d] || [])])).sort(
      (x, y) => x - y
    );
    if (merged.length > 0) gdone[d] = merged;
  }
  const songs = Array.from(new Set([...(a?.songs || []), ...(b?.songs || [])])).filter(Boolean);
  const updatedAt = [a?.updatedAt || '', b?.updatedAt || ''].sort().pop() || new Date().toISOString();
  const lastImportedAt = [a?.lastImportedAt || '', b?.lastImportedAt || ''].sort().pop() || undefined;
  return {
    gdone,
    songs,
    autoLogSessions: a?.autoLogSessions ?? b?.autoLogSessions ?? true,
    lastImportedAt,
    updatedAt,
  };
}

export interface GitarOkulumImportPayload {
  gdone: Record<string, number[]>;
  songs: string[];
}

export function parseGitarOkulumImport(raw: string): GitarOkulumImportPayload {
  const parsed = JSON.parse(raw) as unknown;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Geçersiz JSON formatı.');
  }
  const obj = parsed as Record<string, unknown>;
  const gdone: Record<string, number[]> = {};
  const songs: string[] = [];

  // Format 1: snapshot JSON { gdone: {...}, songs: [...] }
  if ('gdone' in obj && obj.gdone && typeof obj.gdone === 'object') {
    for (const [k, v] of Object.entries(obj.gdone as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v)) {
        gdone[k] = v.map(Number).filter((n) => n >= 0 && n <= 2);
      }
    }
    if (Array.isArray(obj.songs)) {
      for (const s of obj.songs) {
        if (typeof s === 'string' && s.trim()) songs.push(s.trim());
      }
    }
    return { gdone, songs };
  }

  // Format 2: direct localStorage.gdone map { "2026-12-27": [0, 1] }
  for (const [k, v] of Object.entries(obj)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v)) {
      gdone[k] = v.map(Number).filter((n) => n >= 0 && n <= 2);
    }
  }
  return { gdone, songs };
}

export function createEmptyGitarOkulumState(): GitarOkulumState {
  return {
    gdone: {},
    songs: [],
    autoLogSessions: true,
    updatedAt: new Date().toISOString(),
  };
}
