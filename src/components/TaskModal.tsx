import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckSquare, Square, Bell, Repeat, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Priority, Recurrence, SubTask, Task, TaskStatus } from '../types';
import { createId, nowIso, toLocalDateTimeInput, todayStr } from '../utils/id';
import { Modal } from './Modal';
import { FileAttachments } from './FileAttachments';

export const TaskModal: React.FC = () => {
  const { data, taskModalOpen, editingTask, presetTaskMeta, closeTaskModal, upsertTask, deleteTask, notify } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('is');
  const [priority, setPriority] = useState<Priority>('orta');
  const [status, setStatus] = useState<TaskStatus>('yapilacak');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [recurrence, setRecurrence] = useState<Recurrence>('yok');
  const [reminderLocal, setReminderLocal] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [subtasks, setSubtasks] = useState<SubTask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [taskId, setTaskId] = useState('');

  useEffect(() => {
    if (!taskModalOpen) return;
    if (editingTask) {
      setTaskId(editingTask.id);
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setCategoryId(editingTask.categoryId);
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setDueDate(editingTask.dueDate || '');
      setDueTime(editingTask.dueTime || '');
      setEstimatedMinutes(editingTask.estimatedMinutes ? String(editingTask.estimatedMinutes) : '');
      setRecurrence(editingTask.recurrence);
      setReminderLocal(toLocalDateTimeInput(editingTask.reminderAt));
      setTagsInput(editingTask.tags.join(', '));
      setSubtasks(editingTask.subtasks);
      setAttachmentIds(editingTask.attachmentIds);
    } else {
      setTaskId(createId('task'));
      setTitle('');
      setDescription('');
      setCategoryId(presetTaskMeta.categoryId || data.categories[0]?.id || 'is');
      setPriority('orta');
      setStatus('yapilacak');
      setDueDate(presetTaskMeta.dueDate || todayStr());
      setDueTime('');
      setEstimatedMinutes('30');
      setRecurrence('yok');
      setReminderLocal('');
      setTagsInput('');
      setSubtasks([]);
      setAttachmentIds([]);
    }
    setNewSubtask('');
  }, [taskModalOpen, editingTask, presetTaskMeta, data.categories]);

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { id: createId('st'), title: trimmed, done: false }]);
    setNewSubtask('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify({ type: 'warning', title: 'Görev başlığı gerekli' });
      return;
    }
    const ts = nowIso();
    const task: Task = {
      id: taskId,
      title: title.trim(),
      description: description.trim(),
      categoryId,
      priority,
      status,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : undefined,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      subtasks,
      recurrence,
      reminderAt: reminderLocal ? new Date(reminderLocal).toISOString() : undefined,
      attachmentIds,
      createdAt: editingTask?.createdAt || ts,
      updatedAt: ts,
      completedAt: status === 'tamamlandi' ? editingTask?.completedAt || ts : undefined,
    };
    upsertTask(task);
    notify({ type: 'success', title: editingTask ? 'Görev güncellendi' : 'Görev oluşturuldu' });
    closeTaskModal();
  };

  return (
    <Modal
      open={taskModalOpen}
      onClose={closeTaskModal}
      title={editingTask ? 'Görevi Düzenle' : 'Yeni Görev Oluştur'}
      subtitle="Alt görevler, tekrar, hatırlatıcı ve dosya ekleri ekleyebilirsiniz."
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full gap-2">
          <div>
            {editingTask && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  deleteTask(editingTask.id);
                  notify({ type: 'info', title: 'Görev silindi' });
                  closeTaskModal();
                }}
              >
                <Trash2 className="w-4 h-4" />
                Sil
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-secondary" onClick={closeTaskModal}>
              İptal
            </button>
            <button type="submit" form="task-form" className="btn-primary">
              {editingTask ? 'Kaydet' : 'Görevi Oluştur'}
            </button>
          </div>
        </div>
      }
    >
      <form id="task-form" onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Görev Başlığı *
          </label>
          <input
            type="text"
            className="input-field font-medium"
            placeholder="Örn: Literatür bölümünü danışmana gönder"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Alan / Kategori
            </label>
            <select
              className="input-field"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Öncelik
            </label>
            <select
              className="input-field"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <option value="dusuk">Düşük</option>
              <option value="orta">Orta</option>
              <option value="yuksek">Yüksek</option>
              <option value="kritik">Kritik</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Durum
            </label>
            <select
              className="input-field"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              <option value="yapilacak">Yapılacak</option>
              <option value="devam">Devam Ediyor</option>
              <option value="beklemede">Beklemede</option>
              <option value="tamamlandi">Tamamlandı</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Bitiş Tarihi
            </label>
            <input
              type="date"
              className="input-field"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Saat
            </label>
            <input
              type="time"
              className="input-field"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Tahmini Süre (dk)
            </label>
            <input
              type="number"
              min={5}
              step={5}
              className="input-field"
              placeholder="30"
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(e.target.value)}
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              <Repeat className="w-3.5 h-3.5" /> Tekrar
            </label>
            <select
              className="input-field"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as Recurrence)}
            >
              <option value="yok">Yok</option>
              <option value="gunluk">Günlük</option>
              <option value="haftalik">Haftalık</option>
              <option value="aylik">Aylık</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              <Bell className="w-3.5 h-3.5" /> Hatırlatıcı Zamanı
            </label>
            <input
              type="datetime-local"
              className="input-field"
              value={reminderLocal}
              onChange={(e) => setReminderLocal(e.target.value)}
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              <Tag className="w-3.5 h-3.5" /> Etiketler (virgülle)
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="rapor, önemli, tez"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Açıklama / Notlar
          </label>
          <textarea
            className="input-field min-h-[82px] resize-y"
            placeholder="Görev detayları, bağlantılar veya adımlar..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Subtasks */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Alt Görevler ({subtasks.filter((s) => s.done).length}/{subtasks.length})
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              className="input-field py-2"
              placeholder="Alt görev ekle ve Enter'a bas..."
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
            />
            <button type="button" className="btn-secondary shrink-0" onClick={handleAddSubtask}>
              <Plus className="w-4 h-4" /> Ekle
            </button>
          </div>
          {subtasks.length > 0 && (
            <div className="space-y-1.5">
              {subtasks.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) =>
                        prev.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x))
                      )
                    }
                    className="text-indigo-500 cursor-pointer"
                  >
                    {st.done ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                  </button>
                  <span
                    className={`flex-1 text-sm ${
                      st.done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {st.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                    className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* File Attachments */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Ek Dosyalar
          </label>
          <FileAttachments
            attachmentIds={attachmentIds}
            onChangeIds={setAttachmentIds}
            categoryId={categoryId}
            linkedType="task"
            linkedId={taskId}
            compact
          />
        </div>
      </form>
    </Modal>
  );
};
