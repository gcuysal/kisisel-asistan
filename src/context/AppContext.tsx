import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppData,
  AttachmentMeta,
  Book,
  Category,
  ConflictState,
  GrowthEntry,
  GuitarPiece,
  GuitarSession,
  Note,
  PlannerEvent,
  Reminder,
  SyncSettings,
  SyncStatus,
  Task,
  ThesisData,
  ThesisMeeting,
  ThesisMilestone,
  ThesisReference,
  ToastMessage,
  TrackerTab,
  ViewId,
  Workout,
} from '../types';
import { createDefaultSyncSettings, createEmptyData, createSeedData, DEFAULT_GOOGLE_CLIENT_ID } from '../data/seed';
import {
  clearAllFiles,
  deleteFileBlob,
  getFileBlob,
  listStoredFileIds,
  loadAppData,
  loadSyncSettings,
  saveAppData,
  saveFileBlob,
  saveSyncSettings,
} from '../storage/db';
import {
  clearToken,
  downloadAttachmentFromDrive,
  downloadRemoteData,
  ensureAppFolders,
  fetchUserProfile,
  findRemoteDataFile,
  getActiveToken,
  requestDriveAccessToken,
  uploadAppData,
  uploadAttachmentToDrive,
} from '../storage/googleDrive';
import { createId, nextOccurrence, nowIso } from '../utils/id';
import { mergeAppData } from '../utils/merge';
import { playReminderChime } from '../utils/audio';
import {
  createEmptyGitarOkulumState,
  getGitarOkulumDailyExercises,
  mergeGitarOkulumState,
} from '../utils/gitarOkulum';

interface AppContextValue {
  ready: boolean;
  data: AppData;
  settings: SyncSettings;
  activeView: ViewId;
  setActiveView: (v: ViewId) => void;
  activeTrackerTab: TrackerTab;
  setActiveTrackerTab: (t: TrackerTab) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  syncStatus: SyncStatus;
  syncError: string | null;
  conflict: ConflictState | null;
  isDriveConnected: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
  // Modal shortcuts
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  editingTask: Task | null;
  taskModalOpen: boolean;
  openNewTask: (presetCategoryId?: string, presetDate?: string) => void;
  openEditTask: (task: Task) => void;
  closeTaskModal: () => void;
  presetTaskMeta: { categoryId?: string; dueDate?: string };
  // Timer
  timerOpen: boolean;
  setTimerOpen: (open: boolean) => void;
  // Category
  getCategory: (id?: string) => Category | undefined;
  upsertCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
  // Tasks
  upsertTask: (task: Task) => void;
  toggleTaskDone: (id: string) => void;
  deleteTask: (id: string) => void;
  // Planner Events
  upsertEvent: (ev: PlannerEvent) => void;
  deleteEvent: (id: string) => void;
  // Reminders
  upsertReminder: (rem: Reminder) => void;
  toggleReminderDone: (id: string) => void;
  snoozeReminder: (id: string, minutes: number) => void;
  deleteReminder: (id: string) => void;
  // Thesis
  updateThesisMeta: (partial: Partial<Omit<ThesisData, 'milestones' | 'references' | 'meetings'>>) => void;
  upsertMilestone: (m: ThesisMilestone) => void;
  deleteMilestone: (id: string) => void;
  upsertReference: (r: ThesisReference) => void;
  deleteReference: (id: string) => void;
  upsertMeeting: (m: ThesisMeeting) => void;
  deleteMeeting: (id: string) => void;
  // Trackers
  upsertBook: (b: Book) => void;
  deleteBook: (id: string) => void;
  upsertGuitarSession: (s: GuitarSession) => void;
  deleteGuitarSession: (id: string) => void;
  upsertGuitarPiece: (p: GuitarPiece) => void;
  deleteGuitarPiece: (id: string) => void;
  toggleGitarOkulumExercise: (dateKey: string, slotIndex: number) => void;
  setGitarOkulumAutoLog: (enabled: boolean) => void;
  importGitarOkulumState: (payload: {
    gdone?: Record<string, number[]>;
    songs?: string[];
    addSongsToRepertoire?: boolean;
  }) => { addedSongs: number; mergedDays: number };
  syncGitarOkulumFromSnapshot: (silent?: boolean) => Promise<void>;
  gitarOkulumLive: boolean;
  upsertWorkout: (w: Workout) => void;
  deleteWorkout: (id: string) => void;
  upsertGrowthEntry: (g: GrowthEntry) => void;
  deleteGrowthEntry: (id: string) => void;
  // Notes
  upsertNote: (n: Note) => void;
  deleteNote: (id: string) => void;
  // Attachments
  addAttachments: (
    files: File[],
    meta: { categoryId?: string; linkedType?: AttachmentMeta['linkedType']; linkedId?: string }
  ) => Promise<AttachmentMeta[]>;
  deleteAttachment: (id: string) => Promise<void>;
  getAttachmentBlob: (att: AttachmentMeta) => Promise<Blob | null>;
  // Settings & Sync
  updateSettings: (partial: Partial<SyncSettings>) => void;
  connectGoogleDrive: () => Promise<void>;
  disconnectGoogleDrive: () => void;
  syncWithGoogleDrive: (interactive?: boolean) => Promise<void>;
  resolveConflict: (mode: 'merge' | 'remote' | 'local') => Promise<void>;
  replaceAllData: (newData: AppData) => void;
  resetToSeed: () => Promise<void>;
  clearAllData: () => Promise<void>;
  requestNotificationPermission: () => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData>(() => createEmptyData());
  const [settings, setSettings] = useState<SyncSettings>(() => createDefaultSyncSettings());
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [activeTrackerTab, setActiveTrackerTab] = useState<TrackerTab>('gitar');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(navigator.onLine ? 'idle' : 'offline');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [tokenReady, setTokenReady] = useState(false);
  const [gitarOkulumLive, setGitarOkulumLive] = useState(false);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [presetTaskMeta, setPresetTaskMeta] = useState<{ categoryId?: string; dueDate?: string }>({});
  const [timerOpen, setTimerOpen] = useState(false);

  const dataRef = useRef(data);
  const settingsRef = useRef(settings);
  const autoSyncTimer = useRef<number | null>(null);
  const isDirtyRef = useRef(false);
  const syncingRef = useRef(false);

  dataRef.current = data;
  settingsRef.current = settings;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-4), { ...toast, id }]);
    if (toast.type !== 'reminder') {
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    }
  }, []);

  // Load persisted data from IndexedDB on boot
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [savedData, savedSettings, storedIds] = await Promise.all([
          loadAppData(),
          loadSyncSettings(),
          listStoredFileIds(),
        ]);
        if (cancelled) return;
        const storedSet = new Set(storedIds);
        const initialData = savedData || createSeedData();
        initialData.attachments = (initialData.attachments || []).map((a) => ({
          ...a,
          localAvailable: storedSet.has(a.id),
        }));
        setData(initialData);
        if (!savedData) {
          await saveAppData(initialData);
        }
        if (savedSettings) {
          setSettings({
            ...createDefaultSyncSettings(),
            ...savedSettings,
            googleClientId: savedSettings.googleClientId?.trim() || DEFAULT_GOOGLE_CLIENT_ID,
          });
        }
      } catch (err) {
        console.error('Veri yükleme hatası:', err);
        setData(createSeedData());
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Theme class management
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    if (settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [settings.theme]);

  // Online/offline listeners
  useEffect(() => {
    const onOnline = () => setSyncStatus((s) => (s === 'offline' ? 'idle' : s));
    const onOffline = () => setSyncStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist data to IndexedDB whenever it changes
  useEffect(() => {
    if (!ready) return;
    saveAppData(data).catch((e) => console.error('Kayıt hatası:', e));
  }, [data, ready]);

  // Persist settings to IndexedDB
  useEffect(() => {
    if (!ready) return;
    saveSyncSettings(settings).catch((e) => console.error('Ayar kayıt hatası:', e));
  }, [settings, ready]);

  const mutateData = useCallback((updater: (prev: AppData) => AppData) => {
    isDirtyRef.current = true;
    setData((prev) => {
      const next = updater(prev);
      return { ...next, updatedAt: nowIso() };
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<SyncSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const performUpload = useCallback(
    async (token: string, rootFolderId: string, attachmentsFolderId: string, payload: AppData, dataFileId?: string) => {
      let nextAttachments = payload.attachments;
      if (settingsRef.current.syncAttachments) {
        const updatedList = [...payload.attachments];
        let changed = false;
        for (let i = 0; i < updatedList.length; i++) {
          const att = updatedList[i];
          if (!att.syncedToDrive) {
            const blob = await getFileBlob(att.id);
            if (blob) {
              const driveFileId = await uploadAttachmentToDrive(token, attachmentsFolderId, att, blob);
              updatedList[i] = {
                ...att,
                driveFileId,
                syncedToDrive: true,
                updatedAt: nowIso(),
              };
              changed = true;
            }
          }
        }
        if (changed) nextAttachments = updatedList;
      }

      const finalPayload: AppData = { ...payload, attachments: nextAttachments, updatedAt: nowIso() };
      const uploaded = await uploadAppData(token, rootFolderId, finalPayload, dataFileId);
      setData(finalPayload);
      isDirtyRef.current = false;
      setSettings((prev) => ({
        ...prev,
        driveFolderId: rootFolderId,
        driveAttachmentsFolderId: attachmentsFolderId,
        driveDataFileId: uploaded.id,
        lastSyncAt: uploaded.modifiedTime || nowIso(),
      }));
      setSyncStatus('synced');
      setSyncError(null);
    },
    []
  );

  const syncWithGoogleDrive = useCallback(
    async (interactive = false) => {
      if (syncingRef.current) return;
      if (!navigator.onLine) {
        setSyncStatus('offline');
        if (interactive) notify({ type: 'warning', title: 'Çevrimdışı', message: 'İnternet bağlantısı yok.' });
        return;
      }
      const clientId = settingsRef.current.googleClientId.trim();
      if (!clientId) {
        if (interactive) {
          notify({ type: 'warning', title: 'Google Client ID eksik', message: 'Ayarlar bölümünden OAuth Client ID girin.' });
        }
        return;
      }

      syncingRef.current = true;
      setSyncStatus('syncing');
      setSyncError(null);

      try {
        const hasConnectedBefore = Boolean(settingsRef.current.connectedEmail);
        const token = await requestDriveAccessToken(clientId, interactive, hasConnectedBefore);
        setTokenReady(true);

        if (!settingsRef.current.connectedEmail) {
          const profile = await fetchUserProfile(token);
          if (profile.email) {
            setSettings((prev) => ({
              ...prev,
              connectedEmail: profile.email,
              connectedName: profile.name,
            }));
          }
        }

        const { rootFolderId, attachmentsFolderId } = await ensureAppFolders(token);
        const remoteMeta = await findRemoteDataFile(token, rootFolderId);

        if (!remoteMeta) {
          await performUpload(token, rootFolderId, attachmentsFolderId, dataRef.current);
          notify({ type: 'success', title: 'Google Drive senkronize edildi', message: 'İlk yedek oluşturuldu.' });
          return;
        }

        const remoteData = await downloadRemoteData(token, remoteMeta.id);
        const lastSync = settingsRef.current.lastSyncAt || '';
        const localIsUntouchedSeed = dataRef.current.updatedAt <= '2025-01-02T00:00:00.000Z';

        // If this device only has starter seed data and Drive already has real data, adopt Drive cleanly
        if (localIsUntouchedSeed && remoteData.updatedAt > dataRef.current.updatedAt) {
          setData(remoteData);
          isDirtyRef.current = false;
          setSettings((prev) => ({
            ...prev,
            driveFolderId: rootFolderId,
            driveAttachmentsFolderId: attachmentsFolderId,
            driveDataFileId: remoteMeta.id,
            lastSyncAt: remoteMeta.modifiedTime || nowIso(),
          }));
          setSyncStatus('synced');
          setSyncError(null);
          if (interactive) {
            notify({ type: 'success', title: 'Drive verileri indirildi', message: 'Bu cihaz Google Drive ile eşitlendi.' });
          }
          return;
        }

        // Always merge cleanly across devices using per-item updatedAt + deletedIds tombstones
        const merged = mergeAppData(dataRef.current, remoteData);
        const unsyncedAttachments = merged.attachments.some((a) => !a.syncedToDrive);
        const localHasNewerData =
          isDirtyRef.current ||
          unsyncedAttachments ||
          merged.tasks.length !== remoteData.tasks.length ||
          merged.notes.length !== remoteData.notes.length ||
          merged.plannerEvents.length !== remoteData.plannerEvents.length ||
          merged.reminders.length !== remoteData.reminders.length ||
          merged.books.length !== remoteData.books.length ||
          merged.guitarSessions.length !== remoteData.guitarSessions.length ||
          merged.guitarPieces.length !== remoteData.guitarPieces.length ||
          merged.workouts.length !== remoteData.workouts.length ||
          merged.growthEntries.length !== remoteData.growthEntries.length ||
          JSON.stringify(merged.gitarOkulum?.gdone || {}) !== JSON.stringify(remoteData.gitarOkulum?.gdone || {}) ||
          JSON.stringify(merged.gitarOkulum?.songs || []) !== JSON.stringify(remoteData.gitarOkulum?.songs || []) ||
          (lastSync ? dataRef.current.updatedAt > lastSync : dataRef.current.updatedAt > remoteData.updatedAt);

        if (localHasNewerData) {
          await performUpload(token, rootFolderId, attachmentsFolderId, merged, remoteMeta.id);
        } else {
          setData(merged);
          isDirtyRef.current = false;
          setSettings((prev) => ({
            ...prev,
            driveFolderId: rootFolderId,
            driveAttachmentsFolderId: attachmentsFolderId,
            driveDataFileId: remoteMeta.id,
            lastSyncAt: remoteMeta.modifiedTime || nowIso(),
          }));
          setSyncStatus('synced');
          setSyncError(null);
        }

        if (interactive) {
          notify({
            type: 'success',
            title: 'Senkronizasyon tamamlandı',
            message: localHasNewerData ? 'Veriler birleştirildi ve Drive güncellendi.' : 'Google Drive güncel verileri alındı.',
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Senkronizasyon sırasında hata oluştu.';
        setSyncStatus('error');
        setSyncError(msg);
        if (interactive) {
          notify({ type: 'error', title: 'Drive bağlantı hatası', message: msg });
        }
      } finally {
        syncingRef.current = false;
      }
    },
    [notify, performUpload]
  );

  const connectGoogleDrive = useCallback(async () => {
    await syncWithGoogleDrive(true);
  }, [syncWithGoogleDrive]);

  const disconnectGoogleDrive = useCallback(() => {
    clearToken();
    setTokenReady(false);
    setSettings((prev) => ({
      ...prev,
      connectedEmail: undefined,
      connectedName: undefined,
    }));
    setSyncStatus('idle');
    notify({ type: 'info', title: 'Drive bağlantısı kesildi', message: 'Yerel verileriniz cihazda korunuyor.' });
  }, [notify]);

  const resolveConflict = useCallback(
    async (mode: 'merge' | 'remote' | 'local') => {
      if (!conflict) return;
      const clientId = settingsRef.current.googleClientId.trim();
      setSyncStatus('syncing');
      try {
        const token = await requestDriveAccessToken(clientId, true);
        const { rootFolderId, attachmentsFolderId } = await ensureAppFolders(token);
        const remoteMeta = await findRemoteDataFile(token, rootFolderId);

        if (mode === 'remote') {
          setData(conflict.remoteData);
          isDirtyRef.current = false;
          setSettings((prev) => ({
            ...prev,
            driveFolderId: rootFolderId,
            driveAttachmentsFolderId: attachmentsFolderId,
            driveDataFileId: remoteMeta?.id,
            lastSyncAt: nowIso(),
          }));
          setSyncStatus('synced');
          notify({ type: 'success', title: 'Bulut sürümü alındı' });
        } else {
          const chosen = mode === 'merge' ? mergeAppData(conflict.localData, conflict.remoteData) : conflict.localData;
          await performUpload(token, rootFolderId, attachmentsFolderId, chosen, remoteMeta?.id);
          notify({
            type: 'success',
            title: mode === 'merge' ? 'Veriler birleştirildi ve eşitlendi' : 'Yerel sürüm Drive’a gönderildi',
          });
        }
        setConflict(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Çakışma çözülemedi.';
        setSyncStatus('error');
        setSyncError(msg);
        notify({ type: 'error', title: 'Hata', message: msg });
      }
    },
    [conflict, notify, performUpload]
  );

  // Debounced auto-sync when connected with an active token
  useEffect(() => {
    if (!ready || !settings.autoSync || !getActiveToken() || !isDirtyRef.current) return;
    if (autoSyncTimer.current) window.clearTimeout(autoSyncTimer.current);
    autoSyncTimer.current = window.setTimeout(() => {
      syncWithGoogleDrive(false).catch(() => undefined);
    }, 3500);
    return () => {
      if (autoSyncTimer.current) window.clearTimeout(autoSyncTimer.current);
    };
  }, [data, ready, settings.autoSync, syncWithGoogleDrive]);

  // Auto-pull latest Google Drive state on focus / tab return / every 30s when token is active
  useEffect(() => {
    if (!ready || !settings.autoSync) return;
    const pullIfActive = () => {
      if (document.visibilityState === 'visible' && getActiveToken() && !syncingRef.current) {
        syncWithGoogleDrive(false).catch(() => undefined);
      }
    };
    const interval = window.setInterval(pullIfActive, 30000);
    window.addEventListener('focus', pullIfActive);
    document.addEventListener('visibilitychange', pullIfActive);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', pullIfActive);
      document.removeEventListener('visibilitychange', pullIfActive);
    };
  }, [ready, settings.autoSync, syncWithGoogleDrive]);

  // Reminder polling engine (every 20s)
  useEffect(() => {
    if (!ready) return;
    const checkReminders = () => {
      const now = Date.now();
      const due = dataRef.current.reminders.filter((r) => {
        if (r.done) return false;
        const targetTime = new Date(r.snoozedUntil || r.triggerAt).getTime();
        if (Number.isNaN(targetTime) || targetTime > now) return false;
        if (r.firedAt && r.firedAt >= (r.snoozedUntil || r.triggerAt)) return false;
        return true;
      });
      if (due.length === 0) return;

      const firedTs = nowIso();
      setData((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          due.some((d) => d.id === r.id) ? { ...r, firedAt: firedTs } : r
        ),
      }));

      for (const r of due) {
        if (settingsRef.current.soundEnabled) playReminderChime();
        notify({
          type: 'reminder',
          title: r.title,
          message: r.message || 'Planlanan hatırlatıcı zamanı geldi.',
          reminderId: r.id,
        });
        if (settingsRef.current.notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(r.title, {
              body: r.message || 'Kişisel Asistan hatırlatıcısı',
              icon: './icon-192.png',
              tag: r.id,
            });
          } catch {
            // fallback handled by toast
          }
        }
      }
    };
    const timer = window.setInterval(checkReminders, 20000);
    const bootTimer = window.setTimeout(checkReminders, 2500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(bootTimer);
    };
  }, [ready, notify]);

  const requestNotificationPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      notify({ type: 'warning', title: 'Desteklenmiyor', message: 'Tarayıcınız bildirimleri desteklemiyor.' });
      return false;
    }
    const perm = await Notification.requestPermission();
    const granted = perm === 'granted';
    updateSettings({ notificationsEnabled: granted });
    if (granted) {
      notify({ type: 'success', title: 'Bildirimler açıldı', message: 'Hatırlatıcı zamanı geldiğinde uyarı alacaksınız.' });
    } else {
      notify({ type: 'warning', title: 'Bildirim izni verilmedi', message: 'Uygulama içi uyarılar çalışmaya devam eder.' });
    }
    return granted;
  }, [notify, updateSettings]);

  const getCategory = useCallback(
    (id?: string) => data.categories.find((c) => c.id === id),
    [data.categories]
  );

  // Generic upsert/delete helper creator
  const withDeleted = (prev: AppData, id: string) => ({
    ...prev.deletedIds,
    [id]: nowIso(),
  });

  // Categories
  const upsertCategory = useCallback((cat: Category) => {
    mutateData((prev) => {
      const exists = prev.categories.some((c) => c.id === cat.id);
      const updated = { ...cat, updatedAt: nowIso() };
      return {
        ...prev,
        categories: exists ? prev.categories.map((c) => (c.id === cat.id ? updated : c)) : [...prev.categories, updated],
      };
    });
  }, [mutateData]);

  const deleteCategory = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  // Tasks
  const upsertTask = useCallback((task: Task) => {
    mutateData((prev) => {
      const ts = nowIso();
      const updated = { ...task, updatedAt: ts };
      const exists = prev.tasks.some((t) => t.id === task.id);
      let reminders = prev.reminders;
      if (updated.reminderAt && updated.status !== 'tamamlandi') {
        const linkedRem = prev.reminders.find((r) => r.linkedType === 'task' && r.linkedId === updated.id);
        if (linkedRem) {
          reminders = prev.reminders.map((r) =>
            r.id === linkedRem.id
              ? { ...r, title: updated.title, triggerAt: updated.reminderAt!, categoryId: updated.categoryId, done: false, firedAt: undefined, snoozedUntil: undefined, updatedAt: ts }
              : r
          );
        } else {
          reminders = [
            ...prev.reminders,
            {
              id: createId('rem'),
              title: updated.title,
              message: 'Görev hatırlatıcısı',
              categoryId: updated.categoryId,
              triggerAt: updated.reminderAt,
              repeat: updated.recurrence,
              done: false,
              linkedType: 'task',
              linkedId: updated.id,
              updatedAt: ts,
            },
          ];
        }
      }
      return {
        ...prev,
        tasks: exists ? prev.tasks.map((t) => (t.id === task.id ? updated : t)) : [updated, ...prev.tasks],
        reminders,
      };
    });
  }, [mutateData]);

  const toggleTaskDone = useCallback((id: string) => {
    mutateData((prev) => {
      const ts = nowIso();
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nowDone = target.status !== 'tamamlandi';
      const updatedTask: Task = {
        ...target,
        status: nowDone ? 'tamamlandi' : 'yapilacak',
        completedAt: nowDone ? ts : undefined,
        updatedAt: ts,
      };
      const tasks = prev.tasks.map((t) => (t.id === id ? updatedTask : t));
      // If recurring task completed, auto-spawn next occurrence
      if (nowDone && target.recurrence !== 'yok' && target.dueDate) {
        const nextIso = nextOccurrence(`${target.dueDate}T12:00:00`, target.recurrence);
        if (nextIso) {
          tasks.unshift({
            ...target,
            id: createId('task'),
            status: 'yapilacak',
            dueDate: nextIso.slice(0, 10),
            completedAt: undefined,
            subtasks: target.subtasks.map((s) => ({ ...s, done: false })),
            createdAt: ts,
            updatedAt: ts,
          });
        }
      }
      return { ...prev, tasks };
    });
  }, [mutateData]);

  const deleteTask = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
      reminders: prev.reminders.filter((r) => !(r.linkedType === 'task' && r.linkedId === id)),
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  // Events
  const upsertEvent = useCallback((ev: PlannerEvent) => {
    mutateData((prev) => {
      const updated = { ...ev, updatedAt: nowIso() };
      const exists = prev.plannerEvents.some((e) => e.id === ev.id);
      return {
        ...prev,
        plannerEvents: exists ? prev.plannerEvents.map((e) => (e.id === ev.id ? updated : e)) : [...prev.plannerEvents, updated],
      };
    });
  }, [mutateData]);

  const deleteEvent = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      plannerEvents: prev.plannerEvents.filter((e) => e.id !== id),
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  // Reminders
  const upsertReminder = useCallback((rem: Reminder) => {
    mutateData((prev) => {
      const updated = { ...rem, updatedAt: nowIso() };
      const exists = prev.reminders.some((r) => r.id === rem.id);
      return {
        ...prev,
        reminders: exists ? prev.reminders.map((r) => (r.id === rem.id ? updated : r)) : [updated, ...prev.reminders],
      };
    });
  }, [mutateData]);

  const toggleReminderDone = useCallback((id: string) => {
    mutateData((prev) => {
      const ts = nowIso();
      const target = prev.reminders.find((r) => r.id === id);
      if (!target) return prev;
      const nowDone = !target.done;
      let reminders = prev.reminders.map((r) =>
        r.id === id ? { ...r, done: nowDone, snoozedUntil: undefined, updatedAt: ts } : r
      );
      if (nowDone && target.repeat !== 'yok') {
        const nextIso = nextOccurrence(target.triggerAt, target.repeat);
        if (nextIso) {
          reminders = [
            { ...target, id: createId('rem'), triggerAt: nextIso, done: false, firedAt: undefined, snoozedUntil: undefined, updatedAt: ts },
            ...reminders,
          ];
        }
      }
      return { ...prev, reminders };
    });
  }, [mutateData]);

  const snoozeReminder = useCallback((id: string, minutes: number) => {
    const snoozedUntil = new Date(Date.now() + minutes * 60_000).toISOString();
    mutateData((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, snoozedUntil, firedAt: undefined, done: false, updatedAt: nowIso() } : r
      ),
    }));
    notify({ type: 'info', title: 'Hatırlatıcı ertelendi', message: `${minutes >= 60 ? `${minutes / 60} saat` : `${minutes} dk`} sonra yeniden uyaracak.` });
  }, [mutateData, notify]);

  const deleteReminder = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  // Thesis
  const updateThesisMeta = useCallback((partial: Partial<Omit<ThesisData, 'milestones' | 'references' | 'meetings'>>) => {
    mutateData((prev) => ({
      ...prev,
      thesis: { ...prev.thesis, ...partial, updatedAt: nowIso() },
    }));
  }, [mutateData]);

  const upsertMilestone = useCallback((m: ThesisMilestone) => {
    mutateData((prev) => {
      const updated = { ...m, updatedAt: nowIso() };
      const exists = prev.thesis.milestones.some((x) => x.id === m.id);
      return {
        ...prev,
        thesis: {
          ...prev.thesis,
          milestones: exists
            ? prev.thesis.milestones.map((x) => (x.id === m.id ? updated : x))
            : [...prev.thesis.milestones, updated],
          updatedAt: nowIso(),
        },
      };
    });
  }, [mutateData]);

  const deleteMilestone = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      thesis: {
        ...prev.thesis,
        milestones: prev.thesis.milestones.filter((x) => x.id !== id),
        updatedAt: nowIso(),
      },
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  const upsertReference = useCallback((r: ThesisReference) => {
    mutateData((prev) => {
      const updated = { ...r, updatedAt: nowIso() };
      const exists = prev.thesis.references.some((x) => x.id === r.id);
      return {
        ...prev,
        thesis: {
          ...prev.thesis,
          references: exists
            ? prev.thesis.references.map((x) => (x.id === r.id ? updated : x))
            : [updated, ...prev.thesis.references],
          updatedAt: nowIso(),
        },
      };
    });
  }, [mutateData]);

  const deleteReference = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      thesis: {
        ...prev.thesis,
        references: prev.thesis.references.filter((x) => x.id !== id),
        updatedAt: nowIso(),
      },
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  const upsertMeeting = useCallback((m: ThesisMeeting) => {
    mutateData((prev) => {
      const updated = { ...m, updatedAt: nowIso() };
      const exists = prev.thesis.meetings.some((x) => x.id === m.id);
      return {
        ...prev,
        thesis: {
          ...prev.thesis,
          meetings: exists
            ? prev.thesis.meetings.map((x) => (x.id === m.id ? updated : x))
            : [updated, ...prev.thesis.meetings],
          updatedAt: nowIso(),
        },
      };
    });
  }, [mutateData]);

  const deleteMeeting = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      thesis: {
        ...prev.thesis,
        meetings: prev.thesis.meetings.filter((x) => x.id !== id),
        updatedAt: nowIso(),
      },
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  // Trackers
  const upsertBook = useCallback((b: Book) => {
    mutateData((prev) => {
      const updated = { ...b, updatedAt: nowIso() };
      const exists = prev.books.some((x) => x.id === b.id);
      return { ...prev, books: exists ? prev.books.map((x) => (x.id === b.id ? updated : x)) : [updated, ...prev.books] };
    });
  }, [mutateData]);
  const deleteBook = useCallback((id: string) => {
    mutateData((prev) => ({ ...prev, books: prev.books.filter((x) => x.id !== id), deletedIds: withDeleted(prev, id) }));
  }, [mutateData]);

  const upsertGuitarSession = useCallback((s: GuitarSession) => {
    mutateData((prev) => {
      const updated = { ...s, updatedAt: nowIso() };
      const exists = prev.guitarSessions.some((x) => x.id === s.id);
      return {
        ...prev,
        guitarSessions: exists ? prev.guitarSessions.map((x) => (x.id === s.id ? updated : x)) : [updated, ...prev.guitarSessions],
      };
    });
  }, [mutateData]);
  const deleteGuitarSession = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      guitarSessions: prev.guitarSessions.filter((x) => x.id !== id),
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  const upsertGuitarPiece = useCallback((p: GuitarPiece) => {
    mutateData((prev) => {
      const updated = { ...p, updatedAt: nowIso() };
      const exists = prev.guitarPieces.some((x) => x.id === p.id);
      return {
        ...prev,
        guitarPieces: exists ? prev.guitarPieces.map((x) => (x.id === p.id ? updated : x)) : [updated, ...prev.guitarPieces],
      };
    });
  }, [mutateData]);
  const deleteGuitarPiece = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      guitarPieces: prev.guitarPieces.filter((x) => x.id !== id),
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  // Gitar Okulum Integration
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const pushGitarOkulumLive = useCallback(
    async (payload: { patchDate?: string; patchList?: number[]; gdone?: Record<string, number[]> }) => {
      if (!isLocalHost) return;
      try {
        const ctrl = new AbortController();
        const tm = window.setTimeout(() => ctrl.abort(), 1500);
        const res = await fetch('http://127.0.0.1:47321/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        });
        window.clearTimeout(tm);
        if (res.ok) setGitarOkulumLive(true);
      } catch {
        setGitarOkulumLive(false);
      }
    },
    [isLocalHost]
  );

  const toggleGitarOkulumExercise = useCallback(
    (dateKey: string, slotIndex: number) => {
      const dateMs = new Date(`${dateKey}T12:00:00Z`).getTime();
      const exercises = getGitarOkulumDailyExercises(dateMs);
      const ex = exercises[slotIndex];
      if (!ex) return;

      let pushedList: number[] = [];
      let pushedGdone: Record<string, number[]> = {};
      mutateData((prev) => {
        const ts = nowIso();
        const goState = prev.gitarOkulum || createEmptyGitarOkulumState();
        const currentList = goState.gdone[dateKey] || [];
        const willBeDone = !currentList.includes(slotIndex);
        const nextList = willBeDone
          ? [...new Set([...currentList, slotIndex])].sort((a, b) => a - b)
          : currentList.filter((i) => i !== slotIndex);
        const nextGdone = { ...goState.gdone };
        if (nextList.length > 0) nextGdone[dateKey] = nextList;
        else delete nextGdone[dateKey];
        pushedList = nextList;
        pushedGdone = nextGdone;

        // Auto-sync into GuitarSession list so charts, weekly goal & streaks update automatically
        const autoSessionId = `gs_go_${dateKey}_${slotIndex}`;
        let nextSessions = prev.guitarSessions;
        const autoLog = goState.autoLogSessions !== false;
        if (autoLog) {
          if (willBeDone) {
            const existingIdx = nextSessions.findIndex((s) => s.id === autoSessionId);
            const newSession: GuitarSession = {
              id: autoSessionId,
              date: dateKey,
              durationMinutes: ex.durationMinutes,
              focus: ex.focus,
              bpm: ex.defaultBpm,
              pieceName: `Gitar Okulum · ${ex.title}`,
              notes: ex.description,
              attachmentIds: [],
              updatedAt: ts,
            };
            nextSessions =
              existingIdx >= 0
                ? nextSessions.map((s) => (s.id === autoSessionId ? newSession : s))
                : [newSession, ...nextSessions];
          } else {
            nextSessions = nextSessions.filter((s) => s.id !== autoSessionId);
          }
        }

        return {
          ...prev,
          guitarSessions: nextSessions,
          gitarOkulum: {
            ...goState,
            gdone: nextGdone,
            updatedAt: ts,
          },
        };
      });
      // Push live to open Gitar Okulum desktop app (if running)
      window.setTimeout(() => {
        pushGitarOkulumLive({ patchDate: dateKey, patchList: pushedList, gdone: pushedGdone }).catch(() => undefined);
      }, 20);
    },
    [mutateData, pushGitarOkulumLive]
  );

  const setGitarOkulumAutoLog = useCallback(
    (enabled: boolean) => {
      mutateData((prev) => {
        const goState = prev.gitarOkulum || createEmptyGitarOkulumState();
        return {
          ...prev,
          gitarOkulum: { ...goState, autoLogSessions: enabled, updatedAt: nowIso() },
        };
      });
    },
    [mutateData]
  );

  const importGitarOkulumState = useCallback(
    (payload: {
      gdone?: Record<string, number[]>;
      songs?: string[];
      addSongsToRepertoire?: boolean;
    }) => {
      const ts = nowIso();
      let addedSongs = 0;
      const mergedDays = Object.keys(payload.gdone || {}).length;
      mutateData((prev) => {
        const merged = mergeGitarOkulumState(prev.gitarOkulum, {
          gdone: payload.gdone || {},
          songs: payload.songs || [],
          lastImportedAt: ts,
          updatedAt: ts,
        });
        let nextPieces = prev.guitarPieces;
        if (payload.addSongsToRepertoire !== false && (payload.songs?.length || 0) > 0) {
          const existingTitles = new Set(prev.guitarPieces.map((p) => p.title.trim().toLowerCase()));
          const newPieces: GuitarPiece[] = [];
          for (const rawSong of payload.songs || []) {
            const cleaned = rawSong.trim();
            if (!cleaned) continue;
            const dashIdx = cleaned.indexOf(' - ');
            const artist = dashIdx > 0 ? cleaned.slice(0, dashIdx).trim() : '';
            const title = dashIdx > 0 ? cleaned.slice(dashIdx + 3).trim() : cleaned;
            const matchKey = title.toLowerCase();
            const fullKey = cleaned.toLowerCase();
            if (existingTitles.has(matchKey) || existingTitles.has(fullKey)) continue;
            existingTitles.add(matchKey);
            addedSongs += 1;
            newPieces.push({
              id: createId('gp'),
              title: cleaned,
              artist,
              difficulty: 'Orta',
              mastery: 20,
              tuning: 'Standart (EADGBE)',
              notes: 'Gitar Okulum uygulamasından aktarıldı.',
              attachmentIds: [],
              updatedAt: ts,
            });
          }
          if (newPieces.length > 0) {
            nextPieces = [...newPieces, ...prev.guitarPieces];
          }
        }
        return {
          ...prev,
          guitarPieces: nextPieces,
          gitarOkulum: merged,
        };
      });
      return { addedSongs, mergedDays };
    },
    [mutateData]
  );

  const syncGitarOkulumFromSnapshot = useCallback(
    async (silent = false) => {
      // 1) Try live 2-way API exposed by Gitar Okulum desktop app when running locally
      if (isLocalHost) {
        try {
          const ctrl = new AbortController();
          const tm = window.setTimeout(() => ctrl.abort(), 1400);
          const liveRes = await fetch(`http://127.0.0.1:47321/api/sync?t=${Date.now()}`, {
            cache: 'no-store',
            signal: ctrl.signal,
          });
          window.clearTimeout(tm);
          if (liveRes.ok) {
            setGitarOkulumLive(true);
            const rem = (await liveRes.json()) as {
              updatedAt?: string;
              gdone?: Record<string, number[]>;
              gdoneMeta?: Record<string, string>;
              songs?: string[];
            };
            const ts = nowIso();
            let addedSongs = 0;
            const remGdone = rem.gdone || {};
            const remMeta = rem.gdoneMeta || {};

            mutateData((prev) => {
              const curGo = prev.gitarOkulum || createEmptyGitarOkulumState();
              const nextGdone: Record<string, number[]> = { ...curGo.gdone };
              let changed = false;

              for (const [d, arr] of Object.entries(remGdone)) {
                const a = JSON.stringify((curGo.gdone[d] || []).slice().sort());
                const b = JSON.stringify((arr || []).slice().sort());
                if (a !== b) {
                  nextGdone[d] = arr;
                  changed = true;
                }
              }
              for (const d of Object.keys(remMeta)) {
                if (!(d in remGdone) && d in nextGdone) {
                  delete nextGdone[d];
                  changed = true;
                }
              }

              const nextSongs = Array.from(new Set([...(rem.songs || [])])).filter(Boolean);
              const songsChanged = JSON.stringify(nextSongs) !== JSON.stringify(curGo.songs);
              if (!changed && !songsChanged && curGo.lastImportedAt) {
                return prev;
              }

              // Mirror completed/unchecked exercises into auto-logged sessions
              let nextSessions = prev.guitarSessions;
              if (curGo.autoLogSessions !== false) {
                for (const d of new Set([...Object.keys(curGo.gdone), ...Object.keys(nextGdone)])) {
                  const dateMs = new Date(`${d}T12:00:00Z`).getTime();
                  const daily = getGitarOkulumDailyExercises(dateMs);
                  const doneList = nextGdone[d] || [];
                  daily.forEach((ex, slotIdx) => {
                    const autoId = `gs_go_${d}_${slotIdx}`;
                    const has = nextSessions.some((s) => s.id === autoId);
                    if (doneList.includes(slotIdx) && !has) {
                      nextSessions = [
                        {
                          id: autoId,
                          date: d,
                          durationMinutes: ex.durationMinutes,
                          focus: ex.focus,
                          bpm: ex.defaultBpm,
                          pieceName: `Gitar Okulum · ${ex.title}`,
                          notes: ex.description,
                          attachmentIds: [],
                          updatedAt: ts,
                        },
                        ...nextSessions,
                      ];
                    } else if (!doneList.includes(slotIdx) && has) {
                      nextSessions = nextSessions.filter((s) => s.id !== autoId);
                    }
                  });
                }
              }

              let nextPieces = prev.guitarPieces;
              if (nextSongs.length > 0) {
                const existingTitles = new Set(prev.guitarPieces.map((p) => p.title.trim().toLowerCase()));
                const toAdd: GuitarPiece[] = [];
                for (const rawSong of nextSongs) {
                  const dashIdx = rawSong.indexOf(' - ');
                  const artist = dashIdx > 0 ? rawSong.slice(0, dashIdx).trim() : '';
                  const title = dashIdx > 0 ? rawSong.slice(dashIdx + 3).trim() : rawSong;
                  if (existingTitles.has(rawSong.toLowerCase()) || existingTitles.has(title.toLowerCase())) continue;
                  existingTitles.add(rawSong.toLowerCase());
                  addedSongs += 1;
                  toAdd.push({
                    id: createId('gp'),
                    title: rawSong,
                    artist,
                    difficulty: 'Orta',
                    mastery: 20,
                    tuning: 'Standart (EADGBE)',
                    notes: 'Gitar Okulum uygulamasından canlı eşitlendi.',
                    attachmentIds: [],
                    updatedAt: ts,
                  });
                }
                if (toAdd.length > 0) nextPieces = [...toAdd, ...prev.guitarPieces];
              }

              return {
                ...prev,
                guitarSessions: nextSessions,
                guitarPieces: nextPieces,
                gitarOkulum: {
                  ...curGo,
                  gdone: nextGdone,
                  songs: nextSongs,
                  lastImportedAt: ts,
                  updatedAt: rem.updatedAt || ts,
                },
              };
            });

            if (!silent) {
              // Also push local-only days back to Gitar Okulum
              const localGdone = dataRef.current.gitarOkulum?.gdone || {};
              if (Object.keys(localGdone).length > 0) {
                await pushGitarOkulumLive({ gdone: localGdone });
              }
              notify({
                type: 'success',
                title: 'Gitar Okulum canlı eşitlendi',
                message: `${(rem.songs || []).length} şarkı (${addedSongs} yeni repertuvara eklendi) · ${Object.keys(remGdone).length} gün.`,
              });
            }
            return;
          }
        } catch {
          setGitarOkulumLive(false);
        }
      }

      // 2) Fallback: read static snapshot JSON (works even when Gitar Okulum is closed or on iPhone)
      try {
        const res = await fetch(`./gitar-okulum-snapshot.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) {
          if (!silent) {
            notify({
              type: 'warning',
              title: 'Snapshot bulunamadı',
              message: 'Gitar Okulum uygulamasını açın veya "npm.cmd run sync:gitar" çalıştırın.',
            });
          }
          return;
        }
        const json = (await res.json()) as { gdone?: Record<string, number[]>; songs?: string[] };
        const { addedSongs, mergedDays } = importGitarOkulumState({
          gdone: json.gdone || {},
          songs: json.songs || [],
          addSongsToRepertoire: true,
        });
        if (!silent) {
          notify({
            type: 'success',
            title: 'Gitar Okulum yedeği yüklendi',
            message: `${(json.songs || []).length} şarkı (${addedSongs} yeni repertuvara eklendi) · ${mergedDays} gün.`,
          });
        }
      } catch {
        if (!silent) {
          notify({ type: 'error', title: 'Gitar Okulum dosyası okunamadı' });
        }
      }
    },
    [importGitarOkulumState, isLocalHost, mutateData, notify, pushGitarOkulumLive]
  );

  // Silent live poll when running locally (checks Gitar Okulum on boot, focus, and every 10s)
  useEffect(() => {
    if (!ready) return;
    if (!dataRef.current.gitarOkulum?.lastImportedAt || isLocalHost) {
      syncGitarOkulumFromSnapshot(true).catch(() => undefined);
    }
    if (!isLocalHost) return;
    const onFocus = () => syncGitarOkulumFromSnapshot(true).catch(() => undefined);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncGitarOkulumFromSnapshot(true).catch(() => undefined);
      }
    }, 10000);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [ready, isLocalHost, syncGitarOkulumFromSnapshot]);

  const upsertWorkout = useCallback((w: Workout) => {
    mutateData((prev) => {
      const updated = { ...w, updatedAt: nowIso() };
      const exists = prev.workouts.some((x) => x.id === w.id);
      return {
        ...prev,
        workouts: exists ? prev.workouts.map((x) => (x.id === w.id ? updated : x)) : [updated, ...prev.workouts],
      };
    });
  }, [mutateData]);
  const deleteWorkout = useCallback((id: string) => {
    mutateData((prev) => ({ ...prev, workouts: prev.workouts.filter((x) => x.id !== id), deletedIds: withDeleted(prev, id) }));
  }, [mutateData]);

  const upsertGrowthEntry = useCallback((g: GrowthEntry) => {
    mutateData((prev) => {
      const updated = { ...g, updatedAt: nowIso() };
      const exists = prev.growthEntries.some((x) => x.id === g.id);
      return {
        ...prev,
        growthEntries: exists ? prev.growthEntries.map((x) => (x.id === g.id ? updated : x)) : [updated, ...prev.growthEntries],
      };
    });
  }, [mutateData]);
  const deleteGrowthEntry = useCallback((id: string) => {
    mutateData((prev) => ({
      ...prev,
      growthEntries: prev.growthEntries.filter((x) => x.id !== id),
      deletedIds: withDeleted(prev, id),
    }));
  }, [mutateData]);

  // Notes
  const upsertNote = useCallback((n: Note) => {
    mutateData((prev) => {
      const updated = { ...n, updatedAt: nowIso() };
      const exists = prev.notes.some((x) => x.id === n.id);
      return { ...prev, notes: exists ? prev.notes.map((x) => (x.id === n.id ? updated : x)) : [updated, ...prev.notes] };
    });
  }, [mutateData]);
  const deleteNote = useCallback((id: string) => {
    mutateData((prev) => ({ ...prev, notes: prev.notes.filter((x) => x.id !== id), deletedIds: withDeleted(prev, id) }));
  }, [mutateData]);

  // Attachments
  const addAttachments = useCallback(
    async (
      files: File[],
      meta: { categoryId?: string; linkedType?: AttachmentMeta['linkedType']; linkedId?: string }
    ): Promise<AttachmentMeta[]> => {
      const added: AttachmentMeta[] = [];
      const ts = nowIso();
      for (const file of files) {
        const id = createId('file');
        await saveFileBlob(id, file);
        added.push({
          id,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          size: file.size,
          categoryId: meta.categoryId,
          linkedType: meta.linkedType || 'vault',
          linkedId: meta.linkedId,
          createdAt: ts,
          updatedAt: ts,
          localAvailable: true,
          syncedToDrive: false,
        });
      }
      mutateData((prev) => ({ ...prev, attachments: [...added, ...prev.attachments] }));
      notify({
        type: 'success',
        title: `${added.length} dosya eklendi`,
        message: 'Cihazınıza kaydedildi; Drive bağlıysa eşitlenecek.',
      });
      return added;
    },
    [mutateData, notify]
  );

  const deleteAttachment = useCallback(
    async (id: string) => {
      await deleteFileBlob(id).catch(() => undefined);
      mutateData((prev) => ({
        ...prev,
        attachments: prev.attachments.filter((a) => a.id !== id),
        tasks: prev.tasks.map((t) => ({ ...t, attachmentIds: t.attachmentIds.filter((x) => x !== id) })),
        plannerEvents: prev.plannerEvents.map((e) => ({ ...e, attachmentIds: e.attachmentIds.filter((x) => x !== id) })),
        notes: prev.notes.map((n) => ({ ...n, attachmentIds: n.attachmentIds.filter((x) => x !== id) })),
        books: prev.books.map((b) => ({ ...b, attachmentIds: b.attachmentIds.filter((x) => x !== id) })),
        guitarSessions: prev.guitarSessions.map((g) => ({ ...g, attachmentIds: g.attachmentIds.filter((x) => x !== id) })),
        guitarPieces: prev.guitarPieces.map((g) => ({ ...g, attachmentIds: g.attachmentIds.filter((x) => x !== id) })),
        workouts: prev.workouts.map((w) => ({ ...w, attachmentIds: w.attachmentIds.filter((x) => x !== id) })),
        growthEntries: prev.growthEntries.map((g) => ({ ...g, attachmentIds: g.attachmentIds.filter((x) => x !== id) })),
        thesis: {
          ...prev.thesis,
          milestones: prev.thesis.milestones.map((m) => ({ ...m, attachmentIds: m.attachmentIds.filter((x) => x !== id) })),
          references: prev.thesis.references.map((r) => ({ ...r, attachmentIds: r.attachmentIds.filter((x) => x !== id) })),
          meetings: prev.thesis.meetings.map((m) => ({ ...m, attachmentIds: m.attachmentIds.filter((x) => x !== id) })),
        },
        deletedIds: withDeleted(prev, id),
      }));
    },
    [mutateData]
  );

  const getAttachmentBlob = useCallback(
    async (att: AttachmentMeta): Promise<Blob | null> => {
      const local = await getFileBlob(att.id);
      if (local) return local;
      if (att.driveFileId && settingsRef.current.googleClientId) {
        try {
          const token = await requestDriveAccessToken(settingsRef.current.googleClientId, true);
          const remoteBlob = await downloadAttachmentFromDrive(token, att.driveFileId);
          await saveFileBlob(att.id, remoteBlob);
          mutateData((prev) => ({
            ...prev,
            attachments: prev.attachments.map((a) => (a.id === att.id ? { ...a, localAvailable: true } : a)),
          }));
          return remoteBlob;
        } catch (err) {
          notify({
            type: 'error',
            title: 'Dosya indirilemedi',
            message: err instanceof Error ? err.message : 'Google Drive bağlantısını kontrol edin.',
          });
        }
      }
      return null;
    },
    [mutateData, notify]
  );

  const replaceAllData = useCallback((newData: AppData) => {
    isDirtyRef.current = true;
    setData({ ...newData, updatedAt: nowIso() });
  }, []);

  const resetToSeed = useCallback(async () => {
    await clearAllFiles();
    const seed = createSeedData();
    isDirtyRef.current = true;
    setData(seed);
    notify({ type: 'success', title: 'Örnek veriler yüklendi' });
  }, [notify]);

  const clearAllData = useCallback(async () => {
    await clearAllFiles();
    const empty = createEmptyData();
    isDirtyRef.current = true;
    setData(empty);
    notify({ type: 'info', title: 'Tüm veriler temizlendi', message: 'Kategorileriniz korundu.' });
  }, [notify]);

  // Task Modal helpers
  const openNewTask = useCallback((presetCategoryId?: string, presetDate?: string) => {
    setEditingTask(null);
    setPresetTaskMeta({ categoryId: presetCategoryId, dueDate: presetDate });
    setTaskModalOpen(true);
  }, []);

  const openEditTask = useCallback((task: Task) => {
    setEditingTask(task);
    setPresetTaskMeta({});
    setTaskModalOpen(true);
  }, []);

  const closeTaskModal = useCallback(() => {
    setTaskModalOpen(false);
    setEditingTask(null);
    setPresetTaskMeta({});
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      data,
      settings,
      activeView,
      setActiveView,
      activeTrackerTab,
      setActiveTrackerTab,
      searchQuery,
      setSearchQuery,
      syncStatus,
      syncError,
      conflict,
      isDriveConnected: tokenReady || Boolean(settings.connectedEmail),
      toasts,
      dismissToast,
      notify,
      quickAddOpen,
      setQuickAddOpen,
      editingTask,
      taskModalOpen,
      openNewTask,
      openEditTask,
      closeTaskModal,
      presetTaskMeta,
      timerOpen,
      setTimerOpen,
      getCategory,
      upsertCategory,
      deleteCategory,
      upsertTask,
      toggleTaskDone,
      deleteTask,
      upsertEvent,
      deleteEvent,
      upsertReminder,
      toggleReminderDone,
      snoozeReminder,
      deleteReminder,
      updateThesisMeta,
      upsertMilestone,
      deleteMilestone,
      upsertReference,
      deleteReference,
      upsertMeeting,
      deleteMeeting,
      upsertBook,
      deleteBook,
      upsertGuitarSession,
      deleteGuitarSession,
      upsertGuitarPiece,
      deleteGuitarPiece,
      toggleGitarOkulumExercise,
      setGitarOkulumAutoLog,
      importGitarOkulumState,
      syncGitarOkulumFromSnapshot,
      gitarOkulumLive,
      upsertWorkout,
      deleteWorkout,
      upsertGrowthEntry,
      deleteGrowthEntry,
      upsertNote,
      deleteNote,
      addAttachments,
      deleteAttachment,
      getAttachmentBlob,
      updateSettings,
      connectGoogleDrive,
      disconnectGoogleDrive,
      syncWithGoogleDrive,
      resolveConflict,
      replaceAllData,
      resetToSeed,
      clearAllData,
      requestNotificationPermission,
    }),
    [
      ready,
      data,
      settings,
      activeView,
      activeTrackerTab,
      searchQuery,
      syncStatus,
      syncError,
      conflict,
      tokenReady,
      toasts,
      dismissToast,
      notify,
      quickAddOpen,
      editingTask,
      taskModalOpen,
      openNewTask,
      openEditTask,
      closeTaskModal,
      presetTaskMeta,
      timerOpen,
      getCategory,
      upsertCategory,
      deleteCategory,
      upsertTask,
      toggleTaskDone,
      deleteTask,
      upsertEvent,
      deleteEvent,
      upsertReminder,
      toggleReminderDone,
      snoozeReminder,
      deleteReminder,
      updateThesisMeta,
      upsertMilestone,
      deleteMilestone,
      upsertReference,
      deleteReference,
      upsertMeeting,
      deleteMeeting,
      upsertBook,
      deleteBook,
      upsertGuitarSession,
      deleteGuitarSession,
      upsertGuitarPiece,
      deleteGuitarPiece,
      toggleGitarOkulumExercise,
      setGitarOkulumAutoLog,
      importGitarOkulumState,
      syncGitarOkulumFromSnapshot,
      gitarOkulumLive,
      upsertWorkout,
      deleteWorkout,
      upsertGrowthEntry,
      deleteGrowthEntry,
      upsertNote,
      deleteNote,
      addAttachments,
      deleteAttachment,
      getAttachmentBlob,
      updateSettings,
      connectGoogleDrive,
      disconnectGoogleDrive,
      syncWithGoogleDrive,
      resolveConflict,
      replaceAllData,
      resetToSeed,
      clearAllData,
      requestNotificationPermission,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
