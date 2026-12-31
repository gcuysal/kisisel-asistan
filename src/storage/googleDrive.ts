import type { AppData, AttachmentMeta } from '../types';

const DRIVE_FOLDER_NAME = 'Kişisel Asistan';
const ATTACHMENTS_FOLDER_NAME = 'Dosyalar';
const DATA_FILE_NAME = 'planner-data.json';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file openid email profile';

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken: (override?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: TokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => TokenClient;
          revoke: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

let cachedToken: string | null = null;
let tokenExpiresAt = 0;
let gisLoadPromise: Promise<void> | null = null;

export function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Google Identity Services yüklenemedi.')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Google giriş servisi yüklenemedi. İnternet bağlantınızı kontrol edin.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export function getActiveToken(): string | null {
  if (cachedToken && Date.now() < tokenExpiresAt - 30_000) return cachedToken;
  return null;
}

export function clearToken(): void {
  if (cachedToken && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(cachedToken);
    } catch {
      // ignore revoke errors
    }
  }
  cachedToken = null;
  tokenExpiresAt = 0;
}

export async function requestDriveAccessToken(
  clientId: string,
  interactive = true,
  hasConnectedBefore = false
): Promise<string> {
  if (!clientId.trim()) {
    throw new Error('Önce Google Cloud OAuth Client ID bilginizi girin.');
  }
  const existing = getActiveToken();
  if (existing) return existing;

  await loadGisScript();

  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Google yetkilendirmesi reddedildi.'));
          return;
        }
        cachedToken = resp.access_token;
        tokenExpiresAt = Date.now() + (resp.expires_in || 3500) * 1000;
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google oturum penceresi kapatıldı veya engellendi.'));
      },
    });
    // On interactive click, let GIS pick the cleanest prompt (or consent on first connect)
    if (interactive) {
      client.requestAccessToken(hasConnectedBefore ? {} : { prompt: 'consent' });
    } else {
      client.requestAccessToken({ prompt: '' });
    }
  });
}

export async function fetchUserProfile(token: string): Promise<{ email?: string; name?: string }> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return {};
  const data = (await res.json()) as { email?: string; name?: string };
  return { email: data.email, name: data.name };
}

async function driveFetch(token: string, url: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    cachedToken = null;
    tokenExpiresAt = 0;
    throw new Error('Google Drive oturum süresi doldu. Lütfen yeniden bağlanın.');
  }
  return res;
}

export interface DriveFolders {
  rootFolderId: string;
  attachmentsFolderId: string;
}

async function findFolder(token: string, name: string, parentId?: string): Promise<string | null> {
  const parentFilter = parentId ? ` and '${parentId}' in parents` : ` and 'root' in parents`;
  const q = `name='${name.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false${parentFilter}`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=10`;
  const res = await driveFetch(token, url);
  if (!res.ok) throw new Error('Google Drive klasörleri okunamadı.');
  const json = (await res.json()) as { files?: { id: string; name: string }[] };
  return json.files?.[0]?.id || null;
}

async function createFolder(token: string, name: string, parentId?: string): Promise<string> {
  const metadata: Record<string, unknown> = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) metadata.parents = [parentId];
  const res = await driveFetch(token, 'https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata),
  });
  if (!res.ok) throw new Error(`"${name}" klasörü oluşturulamadı.`);
  const json = (await res.json()) as { id: string };
  return json.id;
}

export async function ensureAppFolders(token: string): Promise<DriveFolders> {
  let rootFolderId = await findFolder(token, DRIVE_FOLDER_NAME);
  if (!rootFolderId) {
    rootFolderId = await createFolder(token, DRIVE_FOLDER_NAME);
  }
  let attachmentsFolderId = await findFolder(token, ATTACHMENTS_FOLDER_NAME, rootFolderId);
  if (!attachmentsFolderId) {
    attachmentsFolderId = await createFolder(token, ATTACHMENTS_FOLDER_NAME, rootFolderId);
  }
  return { rootFolderId, attachmentsFolderId };
}

export async function findRemoteDataFile(
  token: string,
  rootFolderId: string
): Promise<{ id: string; modifiedTime: string } | null> {
  const q = `name='${DATA_FILE_NAME}' and '${rootFolderId}' in parents and trashed=false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=5`;
  const res = await driveFetch(token, url);
  if (!res.ok) throw new Error('Drive veri dosyası aranamadı.');
  const json = (await res.json()) as { files?: { id: string; modifiedTime: string }[] };
  return json.files?.[0] || null;
}

export async function downloadRemoteData(token: string, fileId: string): Promise<AppData> {
  const res = await driveFetch(token, `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`);
  if (!res.ok) throw new Error('Google Drive verisi indirilemedi.');
  return (await res.json()) as AppData;
}

function buildMultipartBody(metadata: Record<string, unknown>, blob: Blob, boundary: string): Blob {
  const metaPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`;
  const fileHeader = `--${boundary}\r\nContent-Type: ${blob.type || 'application/octet-stream'}\r\n\r\n`;
  const footer = `\r\n--${boundary}--`;
  return new Blob([metaPart, fileHeader, blob, footer], {
    type: `multipart/related; boundary=${boundary}`,
  });
}

export async function uploadAppData(
  token: string,
  rootFolderId: string,
  data: AppData,
  existingFileId?: string
): Promise<{ id: string; modifiedTime: string }> {
  const boundary = `-------kisisel_asistan_${Date.now()}`;
  const jsonBlob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const metadata: Record<string, unknown> = existingFileId
    ? { name: DATA_FILE_NAME, mimeType: 'application/json' }
    : { name: DATA_FILE_NAME, mimeType: 'application/json', parents: [rootFolderId] };

  const body = buildMultipartBody(metadata, jsonBlob, boundary);
  const url = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart&fields=id,modifiedTime`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;

  const res = await driveFetch(token, url, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Drive'a kaydedilemedi (${res.status}). ${errText.slice(0, 120)}`);
  }
  return (await res.json()) as { id: string; modifiedTime: string };
}

export async function uploadAttachmentToDrive(
  token: string,
  attachmentsFolderId: string,
  meta: AttachmentMeta,
  blob: Blob
): Promise<string> {
  const safeName = `${meta.id}__${meta.name.replace(/[^\w.\-ğüşöçıİĞÜŞÖÇ ]+/g, '_')}`;
  const boundary = `-------ka_file_${Date.now()}`;
  const metadata: Record<string, unknown> = meta.driveFileId
    ? { name: safeName }
    : { name: safeName, parents: [attachmentsFolderId] };

  const body = buildMultipartBody(metadata, blob, boundary);
  const url = meta.driveFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${meta.driveFileId}?uploadType=multipart&fields=id`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id`;

  const res = await driveFetch(token, url, {
    method: meta.driveFileId ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  if (!res.ok) {
    throw new Error(`"${meta.name}" Drive'a yüklenemedi.`);
  }
  const json = (await res.json()) as { id: string };
  return json.id;
}

export async function downloadAttachmentFromDrive(
  token: string,
  driveFileId: string
): Promise<Blob> {
  const res = await driveFetch(
    token,
    `https://www.googleapis.com/drive/v3/files/${driveFileId}?alt=media`
  );
  if (!res.ok) throw new Error('Ek dosya Google Drive üzerinden indirilemedi.');
  return res.blob();
}

export async function deleteDriveFile(token: string, driveFileId: string): Promise<void> {
  await driveFetch(token, `https://www.googleapis.com/drive/v3/files/${driveFileId}`, {
    method: 'DELETE',
  }).catch(() => undefined);
}
