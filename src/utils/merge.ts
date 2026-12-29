import type { AppData } from '../types';
import { mergeGitarOkulumState } from './gitarOkulum';

function mergeDeleted(
  a: Record<string, string> = {},
  b: Record<string, string> = {}
): Record<string, string> {
  const result: Record<string, string> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (!result[k] || v > result[k]) {
      result[k] = v;
    }
  }
  return result;
}

function mergeById<T extends { id: string; updatedAt: string }>(
  localList: T[] = [],
  remoteList: T[] = [],
  deletedIds: Record<string, string>
): T[] {
  const map = new Map<string, T>();
  for (const item of localList) {
    const delAt = deletedIds[item.id];
    if (delAt && delAt >= item.updatedAt) continue;
    map.set(item.id, item);
  }
  for (const item of remoteList) {
    const delAt = deletedIds[item.id];
    if (delAt && delAt >= item.updatedAt) continue;
    const existing = map.get(item.id);
    if (!existing || item.updatedAt > existing.updatedAt) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

/**
 * Timestamp-based smart merge with tombstone support so edits made
 * on phone and PC both survive when syncing through Google Drive.
 */
export function mergeAppData(local: AppData, remote: AppData): AppData {
  const deletedIds = mergeDeleted(local.deletedIds, remote.deletedIds);
  const localThesisNewer = (local.thesis?.updatedAt || '') >= (remote.thesis?.updatedAt || '');
  const baseThesis = localThesisNewer ? local.thesis : remote.thesis;

  const mergedAttachments = mergeById(local.attachments, remote.attachments, deletedIds).map(
    (att) => {
      const loc = local.attachments.find((x) => x.id === att.id);
      const rem = remote.attachments.find((x) => x.id === att.id);
      return {
        ...att,
        driveFileId: att.driveFileId || rem?.driveFileId || loc?.driveFileId,
        syncedToDrive: Boolean(att.syncedToDrive || rem?.syncedToDrive || loc?.syncedToDrive),
        localAvailable: loc?.localAvailable,
      };
    }
  );

  const now = new Date().toISOString();
  const maxUpdated = [local.updatedAt, remote.updatedAt, now].sort().pop() || now;

  return {
    schemaVersion: Math.max(local.schemaVersion || 1, remote.schemaVersion || 1),
    updatedAt: maxUpdated,
    categories: mergeById(local.categories, remote.categories, deletedIds),
    tasks: mergeById(local.tasks, remote.tasks, deletedIds),
    plannerEvents: mergeById(local.plannerEvents, remote.plannerEvents, deletedIds),
    reminders: mergeById(local.reminders, remote.reminders, deletedIds),
    thesis: {
      title: baseThesis.title,
      subtitle: baseThesis.subtitle,
      advisor: baseThesis.advisor,
      department: baseThesis.department,
      targetDate: baseThesis.targetDate,
      abstractNote: baseThesis.abstractNote,
      updatedAt: baseThesis.updatedAt,
      milestones: mergeById(local.thesis.milestones, remote.thesis.milestones, deletedIds),
      references: mergeById(local.thesis.references, remote.thesis.references, deletedIds),
      meetings: mergeById(local.thesis.meetings, remote.thesis.meetings, deletedIds),
    },
    books: mergeById(local.books, remote.books, deletedIds),
    guitarSessions: mergeById(local.guitarSessions, remote.guitarSessions, deletedIds),
    guitarPieces: mergeById(local.guitarPieces, remote.guitarPieces, deletedIds),
    gitarOkulum: mergeGitarOkulumState(local.gitarOkulum, remote.gitarOkulum),
    workouts: mergeById(local.workouts, remote.workouts, deletedIds),
    growthEntries: mergeById(local.growthEntries, remote.growthEntries, deletedIds),
    notes: mergeById(local.notes, remote.notes, deletedIds),
    attachments: mergedAttachments,
    deletedIds,
  };
}
