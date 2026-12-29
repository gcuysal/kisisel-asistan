import React, { useEffect, useRef, useState } from 'react';
import {
  Paperclip,
  Upload,
  FileText,
  Image as ImageIcon,
  Music,
  FileSpreadsheet,
  File as FileIcon,
  Download,
  Trash2,
  Eye,
  Cloud,
  HardDrive,
} from 'lucide-react';
import type { AttachmentMeta } from '../types';
import { useApp } from '../context/AppContext';
import { formatBytes } from '../utils/id';
import { Modal } from './Modal';

export function getFileIcon(mime: string, name: string) {
  const lower = name.toLowerCase();
  if (mime.startsWith('image/')) return ImageIcon;
  if (mime.startsWith('audio/') || lower.endsWith('.gp') || lower.endsWith('.gp5')) return Music;
  if (mime.includes('spreadsheet') || lower.endsWith('.xlsx') || lower.endsWith('.csv')) return FileSpreadsheet;
  if (mime.includes('pdf') || mime.includes('word') || mime.startsWith('text/') || lower.endsWith('.md')) {
    return FileText;
  }
  return FileIcon;
}

export const AttachmentPreviewModal: React.FC<{
  attachment: AttachmentMeta | null;
  onClose: () => void;
}> = ({ attachment, onClose }) => {
  const { getAttachmentBlob } = useApp();
  const [url, setUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!attachment) return;
    let objUrl: string | null = null;
    let cancelled = false;
    setLoading(true);
    setUrl(null);
    setTextContent(null);

    getAttachmentBlob(attachment)
      .then(async (blob) => {
        if (cancelled || !blob) return;
        const lower = attachment.name.toLowerCase();
        if (
          attachment.mimeType.startsWith('text/') ||
          lower.endsWith('.md') ||
          lower.endsWith('.txt') ||
          lower.endsWith('.json') ||
          lower.endsWith('.csv')
        ) {
          const txt = await blob.text();
          if (!cancelled) setTextContent(txt.slice(0, 60000));
        } else {
          objUrl = URL.createObjectURL(blob);
          if (!cancelled) setUrl(objUrl);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [attachment, getAttachmentBlob]);

  const handleDownload = async () => {
    if (!attachment) return;
    const blob = await getAttachmentBlob(attachment);
    if (!blob) return;
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = attachment.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(dlUrl);
  };

  return (
    <Modal
      open={Boolean(attachment)}
      onClose={onClose}
      title={attachment?.name || 'Dosya Önizleme'}
      subtitle={attachment ? `${formatBytes(attachment.size)} · ${attachment.mimeType}` : ''}
      size="xl"
      footer={
        <>
          <button className="btn-secondary" onClick={handleDownload}>
            <Download className="w-4 h-4" />
            İndir
          </button>
          <button className="btn-primary" onClick={onClose}>
            Kapat
          </button>
        </>
      }
    >
      {loading && (
        <div className="py-16 text-center text-sm text-slate-500">Dosya yükleniyor...</div>
      )}
      {!loading && attachment && attachment.mimeType.startsWith('image/') && url && (
        <div className="flex items-center justify-center bg-slate-100 dark:bg-slate-950 rounded-2xl p-3">
          <img src={url} alt={attachment.name} className="max-h-[62vh] rounded-xl object-contain" />
        </div>
      )}
      {!loading && attachment && attachment.mimeType === 'application/pdf' && url && (
        <iframe
          src={url}
          title={attachment.name}
          className="w-full h-[65vh] rounded-xl border border-slate-200 dark:border-slate-800"
        />
      )}
      {!loading && attachment && attachment.mimeType.startsWith('audio/') && url && (
        <div className="py-10 flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
            <Music className="w-8 h-8" />
          </div>
          <audio src={url} controls className="w-full max-w-md" />
        </div>
      )}
      {!loading && textContent !== null && (
        <pre className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words max-h-[60vh] overflow-auto">
          {textContent}
        </pre>
      )}
      {!loading && !url && textContent === null && (
        <div className="py-12 text-center space-y-2">
          <FileIcon className="w-12 h-12 mx-auto text-slate-400" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Bu dosya türü için doğrudan önizleme yok veya dosya yalnızca başka bir cihazda kayıtlı.
          </p>
          <p className="text-xs text-slate-400">“İndir” butonunu kullanarak dosyayı açabilirsiniz.</p>
        </div>
      )}
    </Modal>
  );
};

interface FileAttachmentsProps {
  attachmentIds: string[];
  onChangeIds: (nextIds: string[]) => void;
  categoryId?: string;
  linkedType: AttachmentMeta['linkedType'];
  linkedId?: string;
  compact?: boolean;
}

export const FileAttachments: React.FC<FileAttachmentsProps> = ({
  attachmentIds,
  onChangeIds,
  categoryId,
  linkedType,
  linkedId,
  compact = false,
}) => {
  const { data, addAttachments, deleteAttachment, getAttachmentBlob } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<AttachmentMeta | null>(null);

  const attached = attachmentIds
    .map((id) => data.attachments.find((a) => a.id === id))
    .filter((a): a is AttachmentMeta => Boolean(a));

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const added = await addAttachments(files, { categoryId, linkedType, linkedId });
    onChangeIds([...attachmentIds, ...added.map((a) => a.id)]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDownload = async (att: AttachmentMeta) => {
    const blob = await getAttachmentBlob(att);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-2.5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex items-center justify-center gap-2 rounded-xl border-2 border-dashed cursor-pointer transition ${
          compact ? 'px-3 py-2 text-xs' : 'px-4 py-3.5 text-sm'
        } ${
          dragging
            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600'
            : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-500 dark:text-slate-400'
        }`}
      >
        <Upload className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span>Dosya ekle veya sürükle-bırak (PDF, görsel, ses, belge)</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {attached.length > 0 && (
        <div className="space-y-1.5">
          {attached.map((att) => {
            const Icon = getFileIcon(att.mimeType, att.name);
            return (
              <div
                key={att.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                    {att.name}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <span>{formatBytes(att.size)}</span>
                    <span className="inline-flex items-center gap-0.5">
                      {att.syncedToDrive ? (
                        <>
                          <Cloud className="w-3 h-3 text-emerald-500" /> Drive’da
                        </>
                      ) : (
                        <>
                          <HardDrive className="w-3 h-3" /> Yerel
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreview(att)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                  title="Önizle"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(att)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                  title="İndir"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeIds(attachmentIds.filter((x) => x !== att.id));
                    deleteAttachment(att.id);
                  }}
                  className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-500 cursor-pointer"
                  title="Sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <AttachmentPreviewModal attachment={preview} onClose={() => setPreview(null)} />
    </div>
  );
};

export const AttachmentCountChip: React.FC<{ count: number }> = ({ count }) => {
  if (count <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
      <Paperclip className="w-3 h-3" />
      {count}
    </span>
  );
};
