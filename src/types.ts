export type ViewId =
  | 'dashboard'
  | 'tasks'
  | 'planner'
  | 'thesis'
  | 'trackers'
  | 'reminders'
  | 'files'
  | 'settings';

export type TrackerTab = 'gitar' | 'kitap' | 'spor' | 'kisisel-gelisim';

export type Priority = 'dusuk' | 'orta' | 'yuksek' | 'kritik';
export type TaskStatus = 'yapilacak' | 'devam' | 'beklemede' | 'tamamlandi';
export type Recurrence = 'yok' | 'gunluk' | 'haftalik' | 'aylik';

export interface Category {
  id: string;
  name: string;
  color: string; // hex
  icon: string; // lucide icon key
  weeklyGoalMinutes?: number;
  isSystem?: boolean;
  updatedAt: string;
}

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  priority: Priority;
  status: TaskStatus;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  estimatedMinutes?: number;
  tags: string[];
  subtasks: SubTask[];
  recurrence: Recurrence;
  reminderAt?: string; // ISO datetime
  attachmentIds: string[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface PlannerEvent {
  id: string;
  title: string;
  categoryId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  notes?: string;
  completed: boolean;
  taskId?: string;
  reminderMinutesBefore?: number;
  attachmentIds: string[];
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  message?: string;
  categoryId?: string;
  triggerAt: string; // ISO datetime
  repeat: Recurrence;
  done: boolean;
  snoozedUntil?: string;
  firedAt?: string;
  linkedType?: 'task' | 'event' | 'thesis' | 'book' | 'custom';
  linkedId?: string;
  updatedAt: string;
}

export interface ThesisMilestone {
  id: string;
  title: string;
  chapter: string;
  status: TaskStatus;
  progress: number; // 0-100
  dueDate?: string;
  notes: string;
  subtasks: SubTask[];
  attachmentIds: string[];
  updatedAt: string;
}

export interface ThesisReference {
  id: string;
  title: string;
  authors: string;
  year: string;
  source: string; // journal / book / conference
  doiOrUrl?: string;
  status: 'okunacak' | 'okunuyor' | 'not-alindi' | 'atif-yapildi';
  tags: string[];
  notes: string;
  attachmentIds: string[];
  updatedAt: string;
}

export interface ThesisMeeting {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  agenda: string;
  notes: string;
  actionItems: { id: string; text: string; done: boolean; convertedTaskId?: string }[];
  attachmentIds: string[];
  updatedAt: string;
}

export interface ThesisData {
  title: string;
  subtitle: string;
  advisor: string;
  department: string;
  targetDate: string; // YYYY-MM-DD
  abstractNote: string;
  milestones: ThesisMilestone[];
  references: ThesisReference[];
  meetings: ThesisMeeting[];
  updatedAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  totalPages: number;
  currentPage: number;
  status: 'okunacak' | 'okuyorum' | 'bitti';
  rating?: number; // 1-5
  startDate?: string;
  finishDate?: string;
  genre?: string;
  coverColor: string;
  notes: string;
  quotes: { id: string; page?: string; text: string; createdAt: string }[];
  attachmentIds: string[];
  updatedAt: string;
}

export interface GuitarSession {
  id: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  focus: 'Teknik' | 'Akor & Ritim' | 'Gam & Teori' | 'Repertuvar' | 'Doğaçlama' | 'Kulak Eğitimi';
  bpm?: number;
  pieceName?: string;
  notes: string;
  attachmentIds: string[];
  updatedAt: string;
}

export interface GuitarPiece {
  id: string;
  title: string;
  artist: string;
  difficulty: 'Başlangıç' | 'Orta' | 'İleri';
  mastery: number; // 0-100
  targetBpm?: number;
  currentBpm?: number;
  tuning?: string;
  notes: string;
  attachmentIds: string[];
  updatedAt: string;
}

export interface Workout {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'Ağırlık' | 'Koşu' | 'Kardiyo' | 'Yüzme' | 'Yoga / Esneme' | 'Bisiklet' | 'Yürüyüş' | 'Diğer';
  title: string;
  durationMinutes: number;
  intensity: 'Hafif' | 'Orta' | 'Yüksek';
  metrics?: string; // e.g. "5 km · 28 dk" or "3x10 squat"
  energyRating?: number; // 1-5
  notes: string;
  attachmentIds: string[];
  updatedAt: string;
}

export interface GrowthEntry {
  id: string;
  date: string; // YYYY-MM-DD
  kind: 'Kurs / Eğitim' | 'Alışkanlık' | 'Günlük Yansıma' | 'Hedef';
  title: string;
  durationMinutes?: number;
  progress?: number; // 0-100
  notes: string;
  attachmentIds: string[];
  updatedAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  categoryId: string;
  pinned: boolean;
  tags: string[];
  attachmentIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AttachmentMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  categoryId?: string;
  linkedType?: 'task' | 'event' | 'thesis-milestone' | 'thesis-ref' | 'thesis-meeting' | 'book' | 'guitar-session' | 'guitar-piece' | 'workout' | 'growth' | 'note' | 'vault';
  linkedId?: string;
  createdAt: string;
  updatedAt: string;
  driveFileId?: string;
  syncedToDrive?: boolean;
  localAvailable?: boolean;
}

export interface GitarOkulumState {
  gdone: Record<string, number[]>; // YYYY-MM-DD -> [0..2] exact match with Gitar Okulum localStorage.gdone
  songs: string[]; // song names from Gitar Okulum IndexedDB
  autoLogSessions?: boolean;
  lastImportedAt?: string;
  updatedAt: string;
}

export interface AppData {
  schemaVersion: number;
  updatedAt: string;
  categories: Category[];
  tasks: Task[];
  plannerEvents: PlannerEvent[];
  reminders: Reminder[];
  thesis: ThesisData;
  books: Book[];
  guitarSessions: GuitarSession[];
  guitarPieces: GuitarPiece[];
  gitarOkulum?: GitarOkulumState;
  workouts: Workout[];
  growthEntries: GrowthEntry[];
  notes: Note[];
  attachments: AttachmentMeta[];
  deletedIds: Record<string, string>; // entity id -> ISO deleted timestamp
}

export interface SyncSettings {
  googleClientId: string;
  autoSync: boolean;
  syncAttachments: boolean;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  theme: 'light' | 'dark' | 'system';
  lastSyncAt?: string;
  driveFolderId?: string;
  driveDataFileId?: string;
  driveAttachmentsFolderId?: string;
  connectedEmail?: string;
  connectedName?: string;
  userDisplayName: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error' | 'conflict';

export interface ConflictState {
  localData: AppData;
  remoteData: AppData;
  remoteModifiedTime?: string;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'reminder';
  title: string;
  message?: string;
  reminderId?: string;
}
