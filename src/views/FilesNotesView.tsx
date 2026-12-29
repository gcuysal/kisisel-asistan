import React, { useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  StickyNote,
  Plus,
  Upload,
  Eye,
  Download,
  Trash2,
  Pin,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AttachmentMeta, Note } from '../types';
import { createId, formatBytes, formatDateTr, nowIso } from '../utils/id';
import { AttachmentCountChip, AttachmentPreviewModal, FileAttachments, getFileIcon } from '../components/FileAttachments';
import { CategoryBadge } from '../components/CategoryBadge';
import { Modal } from '../components/Modal';

function renderBoldPreview(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-semibold text-slate-800 dark:text-slate-100">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const FilesNotesView: React.FC = () => {
  const {
    data,
    searchQuery,
    getCategory,
    addAttachments,
    deleteAttachment,
    getAttachmentBlob,
    upsertNote,
    deleteNote,
    notify,
  } = useApp();

  const [tab, setTab] = useState<'files' | 'notes'>('notes');
  const [filterCat, setFilterCat] = useState('all');
  const [preview, setPreview] = useState<AttachmentMeta | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Note modal
  const [noteModal, setNoteModal] = useState<Note | null>(null);
  const [noteTags, setNoteTags] = useState('');

  const q = searchQuery.trim().toLowerCase();

  const filteredFiles = useMemo(
    () =>
      data.attachments.filter((a) => {
        if (filterCat !== 'all' && a.categoryId !== filterCat) return false;
        if (q && !a.name.toLowerCase().includes(q)) return false;
        return true;
      }),
    [data.attachments, filterCat, q]
  );

  const filteredNotes = useMemo(
    () =>
      [...data.notes]
        .filter((n) => {
          if (filterCat !== 'all' && n.categoryId !== filterCat) return false;
          if (q && !`${n.title} ${n.content} ${n.tags.join(' ')}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        }),
    [data.notes, filterCat, q]
  );

  const totalSize = useMemo(
    () => data.attachments.reduce((sum, a) => sum + a.size, 0),
    [data.attachments]
  );

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    await addAttachments(Array.from(fileList), {
      categoryId: filterCat === 'all' ? 'kisisel-gelisim' : filterCat,
      linkedType: 'vault',
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Dosyalar & Not Kasası
          </h2>
          <p className="text-sm text-slate-500">
            {data.notes.length} not · {data.attachments.length} dosya ({formatBytes(totalSize)})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
            <button
              onClick={() => setTab('notes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'notes' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" /> Notlar
            </button>
            <button
              onClick={() => setTab('files')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'files' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" /> Tüm Dosyalar
            </button>
          </div>

          {tab === 'notes' ? (
            <button
              onClick={() => {
                setNoteModal({
                  id: createId('note'),
                  title: '',
                  content: '',
                  categoryId: filterCat === 'all' ? 'kisisel-gelisim' : filterCat,
                  pinned: false,
                  tags: [],
                  attachmentIds: [],
                  createdAt: nowIso(),
                  updatedAt: nowIso(),
                });
                setNoteTags('');
              }}
              className="btn-primary text-xs"
            >
              <Plus className="w-4 h-4" /> Yeni Not
            </button>
          ) : (
            <button onClick={() => fileInputRef.current?.click()} className="btn-primary text-xs">
              <Upload className="w-4 h-4" /> Dosya Yükle
            </button>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterCat('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
            filterCat === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Tümü
        </button>
        {data.categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilterCat(c.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
              filterCat === c.id
                ? 'text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            style={filterCat === c.id ? { backgroundColor: c.color } : undefined}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Notes Tab */}
      {tab === 'notes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredNotes.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                setNoteModal(n);
                setNoteTags(n.tags.join(', '));
              }}
              className="surface-card p-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition cursor-pointer flex flex-col gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{n.title}</h4>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    upsertNote({ ...n, pinned: !n.pinned });
                  }}
                  className={`p-1 rounded-lg cursor-pointer ${n.pinned ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'}`}
                  title="Sabitle"
                >
                  <Pin className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap line-clamp-5 leading-relaxed flex-1">
                {renderBoldPreview(n.content)}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <CategoryBadge category={getCategory(n.categoryId)} />
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <AttachmentCountChip count={n.attachmentIds.length} />
                  <span>{formatDateTr(n.updatedAt, { day: 'numeric', month: 'short' })}</span>
                </div>
              </div>
            </div>
          ))}
          {filteredNotes.length === 0 && (
            <div className="md:col-span-3 surface-card py-12 text-center text-sm text-slate-500">
              Henüz not eklenmedi.
            </div>
          )}
        </div>
      )}

      {/* Files Vault Tab */}
      {tab === 'files' && (
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleUpload(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`surface-card border-2 border-dashed p-8 text-center cursor-pointer transition ${
              dragging
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400'
            }`}
          >
            <Upload className="w-8 h-8 mx-auto text-indigo-500 mb-2" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Dosyaları buraya sürükleyin veya seçmek için tıklayın
            </p>
            <p className="text-xs text-slate-500 mt-1">
              PDF makaleler, gitar tabları/ses kayıtları, antrenman programları, görseller ve belgeler IndexedDB + Google Drive’da saklanır.
            </p>
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => handleUpload(e.target.files)} />
          </div>

          {filteredFiles.length === 0 ? (
            <div className="surface-card py-12 text-center text-sm text-slate-500">
              Bu kategoride henüz kayıtlı dosya yok.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredFiles.map((att) => {
                const Icon = getFileIcon(att.mimeType, att.name);
                return (
                  <div key={att.id} className="surface-card p-3.5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{att.name}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                        <span>{formatBytes(att.size)}</span>
                        <span>· {formatDateTr(att.createdAt, { day: 'numeric', month: 'short' })}</span>
                        <span className="inline-flex items-center gap-1">
                          {att.syncedToDrive ? (
                            <><Cloud className="w-3 h-3 text-emerald-500" /> Drive</>
                          ) : (
                            <><HardDrive className="w-3 h-3" /> Yerel</>
                          )}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => setPreview(att)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer" title="Önizle">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDownload(att)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer" title="İndir">
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          deleteAttachment(att.id);
                          notify({ type: 'info', title: 'Dosya silindi' });
                        }}
                        className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Note Modal */}
      <Modal
        open={Boolean(noteModal)}
        onClose={() => setNoteModal(null)}
        title="Not Düzenle"
        size="lg"
        footer={
          noteModal && (
            <div className="flex justify-between w-full">
              <button
                className="btn-danger"
                onClick={() => {
                  deleteNote(noteModal.id);
                  setNoteModal(null);
                }}
              >
                <Trash2 className="w-4 h-4" /> Sil
              </button>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setNoteModal(null)}>İptal</button>
                <button
                  className="btn-primary"
                  onClick={() => {
                    if (!noteModal.title.trim()) return;
                    upsertNote({
                      ...noteModal,
                      tags: noteTags.split(',').map((t) => t.trim()).filter(Boolean),
                    });
                    setNoteModal(null);
                    notify({ type: 'success', title: 'Not kaydedildi' });
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          )
        }
      >
        {noteModal && (
          <div className="space-y-3.5">
            <input
              className="input-field font-bold text-base"
              placeholder="Not başlığı..."
              value={noteModal.title}
              onChange={(e) => setNoteModal({ ...noteModal, title: e.target.value })}
              autoFocus
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select className="input-field" value={noteModal.categoryId} onChange={(e) => setNoteModal({ ...noteModal, categoryId: e.target.value })}>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input className="input-field" placeholder="Etiketler (virgülle)" value={noteTags} onChange={(e) => setNoteTags(e.target.value)} />
            </div>
            <textarea
              className="input-field min-h-[200px] leading-relaxed"
              placeholder="Notunuzu buraya yazın..."
              value={noteModal.content}
              onChange={(e) => setNoteModal({ ...noteModal, content: e.target.value })}
            />
            <FileAttachments
              attachmentIds={noteModal.attachmentIds}
              onChangeIds={(ids) => setNoteModal({ ...noteModal, attachmentIds: ids })}
              categoryId={noteModal.categoryId}
              linkedType="note"
              linkedId={noteModal.id}
              compact
            />
          </div>
        )}
      </Modal>

      <AttachmentPreviewModal attachment={preview} onClose={() => setPreview(null)} />
    </div>
  );
};
