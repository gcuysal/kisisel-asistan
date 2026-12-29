export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayStr(): string {
  const d = new Date();
  return formatDateInput(d);
}

export function addDaysStr(baseDate: string, days: number): string {
  const [y, m, d] = baseDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatDateInput(dt);
}

export function formatDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateTr(dateStr?: string, opts?: Intl.DateTimeFormatOptions): string {
  if (!dateStr) return '—';
  const normalized = dateStr.length === 10 ? `${dateStr}T12:00:00` : dateStr;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('tr-TR', opts || { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTimeTr(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeDayTr(dateStr?: string): string {
  if (!dateStr) return '';
  const today = todayStr();
  if (dateStr === today) return 'Bugün';
  if (dateStr === addDaysStr(today, 1)) return 'Yarın';
  if (dateStr === addDaysStr(today, -1)) return 'Dün';
  const diff = daysBetween(today, dateStr);
  if (diff < 0 && diff >= -7) return `${Math.abs(diff)} gün gecikti`;
  if (diff > 0 && diff <= 7) return `${diff} gün kaldı`;
  return formatDateTr(dateStr, { day: 'numeric', month: 'short' });
}

export function daysBetween(startDate: string, endDate: string): number {
  const s = new Date(`${startDate.slice(0, 10)}T00:00:00`).getTime();
  const e = new Date(`${endDate.slice(0, 10)}T00:00:00`).getTime();
  return Math.round((e - s) / 86400000);
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

export function formatMinutes(mins: number): string {
  if (!mins) return '0 dk';
  if (mins < 60) return `${mins} dk`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} sa` : `${h} sa ${m} dk`;
}

export function getStartOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day; // Monday start (TR)
  dt.setDate(dt.getDate() + diff);
  return formatDateInput(dt);
}

export function toLocalDateTimeInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${h}:${min}`;
}

export function nextOccurrence(iso: string, repeat: 'yok' | 'gunluk' | 'haftalik' | 'aylik'): string | null {
  if (repeat === 'yok') return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  if (repeat === 'gunluk') d.setDate(d.getDate() + 1);
  else if (repeat === 'haftalik') d.setDate(d.getDate() + 7);
  else if (repeat === 'aylik') d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

export function computeStreak(dateStrings: string[]): number {
  const set = new Set(dateStrings.map((d) => d.slice(0, 10)));
  if (set.size === 0) return 0;
  let cursor = todayStr();
  if (!set.has(cursor)) {
    cursor = addDaysStr(cursor, -1);
    if (!set.has(cursor)) return 0;
  }
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDaysStr(cursor, -1);
  }
  return streak;
}

export function isDateInCurrentWeek(dateStr: string): boolean {
  const start = getStartOfWeek(todayStr());
  const end = addDaysStr(start, 6);
  const d = dateStr.slice(0, 10);
  return d >= start && d <= end;
}
