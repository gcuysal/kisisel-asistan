import type { AppData } from '../types';

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toIcsDate(dateStr: string, timeStr?: string): string {
  const cleanDate = dateStr.replace(/-/g, '');
  if (!timeStr) return cleanDate;
  const [h, m] = timeStr.split(':');
  return `${cleanDate}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

function isoToIcsUtc(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function generateIcsCalendar(data: AppData): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kisisel Asistan//Planlayici//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Kişisel Asistan Planlayıcı',
  ];

  const catMap = new Map(data.categories.map((c) => [c.id, c.name]));
  const dtStamp = isoToIcsUtc(new Date().toISOString());

  // Planner events
  for (const ev of data.plannerEvents) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@kisisel-asistan`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${toIcsDate(ev.date, ev.startTime)}`);
    lines.push(`DTEND:${toIcsDate(ev.date, ev.endTime)}`);
    lines.push(`SUMMARY:${escapeIcs(`[${catMap.get(ev.categoryId) || 'Plan'}] ${ev.title}`)}`);
    if (ev.notes) lines.push(`DESCRIPTION:${escapeIcs(ev.notes)}`);
    if (typeof ev.reminderMinutesBefore === 'number' && ev.reminderMinutesBefore >= 0) {
      lines.push('BEGIN:VALARM');
      lines.push(`TRIGGER:-PT${ev.reminderMinutesBefore}M`);
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcs(ev.title)}`);
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  }

  // Tasks with due dates
  for (const t of data.tasks) {
    if (!t.dueDate || t.status === 'tamamlandi') continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${t.id}@kisisel-asistan`);
    lines.push(`DTSTAMP:${dtStamp}`);
    if (t.dueTime) {
      lines.push(`DTSTART:${toIcsDate(t.dueDate, t.dueTime)}`);
      const [h, m] = t.dueTime.split(':').map(Number);
      const endMins = h * 60 + m + (t.estimatedMinutes || 30);
      const eh = String(Math.floor(endMins / 60) % 24).padStart(2, '0');
      const em = String(endMins % 60).padStart(2, '0');
      lines.push(`DTEND:${toIcsDate(t.dueDate, `${eh}:${em}`)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${toIcsDate(t.dueDate)}`);
    }
    lines.push(`SUMMARY:${escapeIcs(`[Görev · ${catMap.get(t.categoryId) || ''}] ${t.title}`)}`);
    if (t.description) lines.push(`DESCRIPTION:${escapeIcs(t.description)}`);
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-PT30M');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcs(t.title)}`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  // Thesis milestones
  for (const m of data.thesis.milestones) {
    if (!m.dueDate || m.status === 'tamamlandi') continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${m.id}@kisisel-asistan`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${toIcsDate(m.dueDate)}`);
    lines.push(`SUMMARY:${escapeIcs(`[Tez] ${m.chapter}: ${m.title}`)}`);
    if (m.notes) lines.push(`DESCRIPTION:${escapeIcs(m.notes)}`);
    lines.push('END:VEVENT');
  }

  // Standalone active reminders
  for (const r of data.reminders) {
    if (r.done) continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${r.id}@kisisel-asistan`);
    lines.push(`DTSTAMP:${dtStamp}`);
    const startUtc = isoToIcsUtc(r.snoozedUntil || r.triggerAt);
    lines.push(`DTSTART:${startUtc}`);
    lines.push(`DTEND:${startUtc}`);
    lines.push(`SUMMARY:${escapeIcs(`[Hatırlatıcı] ${r.title}`)}`);
    if (r.message) lines.push(`DESCRIPTION:${escapeIcs(r.message)}`);
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:PT0M');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcs(r.title)}`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcs(data: AppData, filename = 'kisisel-asistan-takvim.ics'): void {
  const ics = generateIcsCalendar(data);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
