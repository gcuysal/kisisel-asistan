import type { AppData } from '../types';
import { getFileBlob, saveFileBlob } from './db';

interface BackupBundle {
  app: 'kisisel-asistan';
  exportedAt: string;
  includesFiles: boolean;
  data: AppData;
  files?: Record<string, { name: string; mimeType: string; base64: string }>;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

export async function createBackupBundle(data: AppData, includeFiles: boolean): Promise<BackupBundle> {
  const bundle: BackupBundle = {
    app: 'kisisel-asistan',
    exportedAt: new Date().toISOString(),
    includesFiles: includeFiles,
    data,
  };

  if (includeFiles && data.attachments.length > 0) {
    bundle.files = {};
    for (const att of data.attachments) {
      const blob = await getFileBlob(att.id);
      if (blob) {
        bundle.files[att.id] = {
          name: att.name,
          mimeType: att.mimeType,
          base64: await blobToBase64(blob),
        };
      }
    }
  }
  return bundle;
}

export async function downloadBackupJson(data: AppData, includeFiles = false): Promise<void> {
  const bundle = await createBackupBundle(data, includeFiles);
  const json = JSON.stringify(bundle, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const suffix = includeFiles ? 'tam-yedek' : 'veri-yedek';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kisisel-asistan-${suffix}-${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Uses File System Access API (Chrome/Edge desktop) so users with
 * Google Drive for Desktop or OneDrive can save directly into their synced folder.
 */
export async function saveBackupToDriveFolder(data: AppData, includeFiles = true): Promise<boolean> {
  const win = window as unknown as {
    showSaveFilePicker?: (opts: unknown) => Promise<{
      createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }>;
    }>;
  };
  if (!win.showSaveFilePicker) {
    await downloadBackupJson(data, includeFiles);
    return false;
  }
  const handle = await win.showSaveFilePicker({
    suggestedName: 'kisisel-asistan-yedek.json',
    types: [{ description: 'JSON Yedek Dosyası', accept: { 'application/json': ['.json'] } }],
  });
  const bundle = await createBackupBundle(data, includeFiles);
  const writable = await handle.createWritable();
  await writable.write(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
  await writable.close();
  return true;
}

export async function parseAndRestoreBackupFile(file: File): Promise<{ data: AppData; restoredFiles: number }> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<BackupBundle> & Partial<AppData>;

  let data: AppData;
  let restoredFiles = 0;

  if (parsed.app === 'kisisel-asistan' && parsed.data) {
    data = parsed.data;
    if (parsed.files) {
      for (const [id, entry] of Object.entries(parsed.files)) {
        const blob = base64ToBlob(entry.base64, entry.mimeType);
        await saveFileBlob(id, blob);
        restoredFiles += 1;
      }
    }
  } else if (parsed.categories && parsed.tasks) {
    data = parsed as AppData;
  } else {
    throw new Error('Geçersiz yedek dosyası formatı.');
  }

  return { data, restoredFiles };
}
