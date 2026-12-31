import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  RefreshCw,
  LogOut,
  Download,
  Upload,
  FolderSync,
  Plus,
  Trash2,
  Copy,
  Check,
  ShieldCheck,
  HardDrive,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadBackupJson, parseAndRestoreBackupFile, saveBackupToDriveFolder } from '../storage/backup';
import { estimateStorageUsage } from '../storage/db';
import { AVAILABLE_ICON_KEYS, CategoryIcon, ICON_LABELS_TR } from '../components/CategoryBadge';
import { createId, formatBytes, formatDateTimeTr, nowIso } from '../utils/id';

export const SettingsView: React.FC = () => {
  const {
    data,
    settings,
    syncStatus,
    syncError,
    isDriveConnected,
    updateSettings,
    connectGoogleDrive,
    disconnectGoogleDrive,
    syncWithGoogleDrive,
    upsertCategory,
    deleteCategory,
    replaceAllData,
    resetToSeed,
    clearAllData,
    notify,
  } = useApp();

  const [clientIdDraft, setClientIdDraft] = useState(settings.googleClientId);
  const [copiedOrigin, setCopiedOrigin] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ usage: number; quota: number } | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#0ea5e9');
  const [newCatIcon, setNewCatIcon] = useState('Target');
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setClientIdDraft(settings.googleClientId);
  }, [settings.googleClientId]);

  useEffect(() => {
    estimateStorageUsage().then(setStorageInfo);
  }, [data.attachments.length]);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const copyOrigin = async () => {
    await navigator.clipboard.writeText(currentOrigin).catch(() => undefined);
    setCopiedOrigin(true);
    setTimeout(() => setCopiedOrigin(false), 2000);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { data: restored, restoredFiles } = await parseAndRestoreBackupFile(file);
      replaceAllData(restored);
      notify({
        type: 'success',
        title: 'Yedek geri yüklendi',
        message: `${restored.tasks.length} görev ve ${restoredFiles} dosya aktarıldı.`,
      });
    } catch (err) {
      notify({
        type: 'error',
        title: 'İçe aktarma başarısız',
        message: err instanceof Error ? err.message : 'Geçersiz dosya.',
      });
    }
    e.target.value = '';
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    upsertCategory({
      id: createId('cat'),
      name: newCatName.trim(),
      color: newCatColor,
      icon: newCatIcon,
      weeklyGoalMinutes: 120,
      updatedAt: nowIso(),
    });
    setNewCatName('');
    notify({ type: 'success', title: 'Kategori eklendi' });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Google Drive & Ayarlar
        </h2>
        <p className="text-sm text-slate-500">
          Farklı cihazlarda aynı veriye erişmek için Google Drive eşitlemesini veya yedek dosyalarını kullanın.
        </p>
      </div>

      {/* Google Drive Direct Sync */}
      <div className="surface-card p-5 sm:p-6 space-y-5 border-indigo-200/70 dark:border-indigo-900/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Cloud className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Doğrudan Google Drive Senkronizasyonu (OAuth)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {settings.connectedEmail
                  ? `Bağlı hesap: ${settings.connectedEmail}`
                  : 'Drive’da “Kişisel Asistan” klasörü oluşturur, tüm kayıt ve dosyaları şahsi hesabınızda tutar.'}
              </p>
            </div>
          </div>
          <span
            className={`self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold ${
              isDriveConnected
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {isDriveConnected ? 'Bağlı' : 'Bağlı Değil'}
          </span>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Google Cloud OAuth 2.0 Client ID
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              className="input-field font-mono text-xs"
              placeholder="1234567890-abcdefg.apps.googleusercontent.com"
              value={clientIdDraft}
              onChange={(e) => setClientIdDraft(e.target.value)}
            />
            <button
              onClick={() => {
                updateSettings({ googleClientId: clientIdDraft.trim() });
                notify({ type: 'success', title: 'Client ID kaydedildi' });
              }}
              className="btn-secondary shrink-0 text-xs"
            >
              Kaydet
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isDriveConnected ? (
            <button
              onClick={() => {
                updateSettings({ googleClientId: clientIdDraft.trim() });
                window.setTimeout(() => connectGoogleDrive(), 80);
              }}
              disabled={!clientIdDraft.trim() || syncStatus === 'syncing'}
              className="btn-primary"
            >
              <Cloud className="w-4 h-4" />
              {syncStatus === 'syncing' ? 'Bağlanıyor...' : 'Google Drive ile Bağlan'}
            </button>
          ) : (
            <>
              <button
                onClick={() => syncWithGoogleDrive(true)}
                disabled={syncStatus === 'syncing'}
                className="btn-primary"
              >
                <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                Şimdi Senkronize Et
              </button>
              <button onClick={disconnectGoogleDrive} className="btn-secondary text-xs">
                <LogOut className="w-3.5 h-3.5" /> Bağlantıyı Kes
              </button>
            </>
          )}
          {settings.lastSyncAt && (
            <span className="text-xs text-slate-500">
              Son eşitleme: <strong>{formatDateTimeTr(settings.lastSyncAt)}</strong>
            </span>
          )}
        </div>

        {settings.lastSyncAt && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            İpucu: Yeni bir cihazda veya sayfayı yeniledikten sonra üst bardaki <strong>Drive Eşitle</strong> butonuna bir kez basın; ardından açık kaldığı sürece değişiklikler otomatik olarak çift yönlü eşitlenir (30 sn’de bir ve sekmeye dönünce kontrol edilir).
          </p>
        )}

        {syncError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300">
            {syncError}
          </div>
        )}

        <div className="flex flex-wrap gap-5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoSync}
              onChange={(e) => updateSettings({ autoSync: e.target.checked })}
              className="rounded accent-indigo-600"
            />
            Değişikliklerde otomatik eşitle
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.syncAttachments}
              onChange={(e) => updateSettings({ syncAttachments: e.target.checked })}
              className="rounded accent-indigo-600"
            />
            Ek dosyaları (PDF, görsel, ses) Drive’a yükle
          </label>
        </div>

        {/* Setup Guide */}
        <details className="rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-300" open>
          <summary className="font-bold text-slate-800 dark:text-slate-100 cursor-pointer flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-500" />
            Ücretsiz Google Drive Bağlantısı Kurulum Rehberi (Güncel Menü Adları)
          </summary>
          <ol className="mt-3 space-y-2 list-decimal list-inside leading-relaxed">
            <li>
              <strong>console.cloud.google.com</strong> adresine girip üstten yeni bir proje oluşturun (<em>kredi kartı / faturalandırma gerekmez</em>).
            </li>
            <li>
              Sol menü: <strong>APIs &amp; Services → Library</strong> → <strong>Google Drive API</strong> aratıp <strong>Enable</strong> deyin.
            </li>
            <li>
              Sol menü: <strong>Google Auth Platform → Overview → Get Started</strong> (eski adı: <em>OAuth consent screen</em>): Uygulama adı <code>Kişisel Asistan</code>, Audience olarak <strong>External</strong> seçin ve tamamlayın.
            </li>
            <li>
              <strong>Google Auth Platform → Audience → Test users → + Add users</strong> kısmına kendi Gmail adresinizi ekleyin. <em>(Bunu yapmazsanız “Erişim engellendi / 403” hatası verir.)</em>
            </li>
            <li>
              <strong>Google Auth Platform → Clients → + Create Client</strong> → Application type: <strong>Web application</strong>.
            </li>
            <li>
              <strong>Authorized JavaScript origins</strong> altına (<code>URI 1</code>, <code>URI 2</code>...) aşağıdaki adresi ve varsa yayınladığınız <code>https://...</code> adresini ekleyin (sonunda <code>/</code> olmadan!):
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                <code className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px]">
                  {currentOrigin}
                </code>
                <button
                  type="button"
                  onClick={copyOrigin}
                  className="btn-secondary py-1 px-2 text-[11px]"
                >
                  {copiedOrigin ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copiedOrigin ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Not: <strong>Authorized redirect URIs</strong> alanını boş bırakabilirsiniz; bu uygulama popup yöntemi kullanır.
              </p>
            </li>
            <li>
              Oluşan <strong>Client ID</strong> (<code>...apps.googleusercontent.com</code>) değerini yukarı yapıştırıp <strong>Kaydet</strong>, ardından <strong>Google Drive ile Bağlan</strong>’a basın. <em>(“Google bu uygulamayı doğrulamadı” uyarısında: <strong>Gelişmiş → Kişisel Asistan (güvenli değil)</strong> seçip devam edin — uygulama sizin kendi projenizdedir.)</em>
            </li>
          </ol>
        </details>
      </div>

      {/* Zero-Setup Backup / Local Drive Folder */}
      <div className="surface-card p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
            <FolderSync className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Kurulumsuz Yedekleme & Drive Klasörü Senkronizasyonu
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              API kurmak istemiyorsanız tüm verinizi ve ek dosyalarınızı tek JSON dosyası olarak Google Drive / OneDrive klasörünüze kaydedin ve diğer cihazda içe aktarın.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={async () => {
              await saveBackupToDriveFolder(data, true);
              notify({ type: 'success', title: 'Tam yedek kaydedildi (dosyalar dahil)' });
            }}
            className="btn-primary bg-emerald-600 hover:bg-emerald-500 text-xs"
          >
            <Download className="w-4 h-4" /> Drive Klasörüne Kaydet (Dosyalar Dahil)
          </button>
          <button
            onClick={() => downloadBackupJson(data, false)}
            className="btn-secondary text-xs"
          >
            <Download className="w-4 h-4" /> Sadece Veri İndir (.json)
          </button>
          <button
            onClick={() => importRef.current?.click()}
            className="btn-secondary text-xs"
          >
            <Upload className="w-4 h-4" /> Yedekten Geri Yükle
          </button>
          <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        </div>

        {storageInfo && (
          <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
            <HardDrive className="w-3.5 h-3.5" />
            <span>
              Bu cihazdaki yerel depolama kullanımı: <strong>{formatBytes(storageInfo.usage)}</strong> /{' '}
              {formatBytes(storageInfo.quota)}
            </span>
          </div>
        )}
      </div>

      {/* Profile & Preferences */}
      <div className="surface-card p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Görünüm & Kişiselleştirme</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Adınız (Karşılama ekranı)</label>
            <input
              className="input-field"
              value={settings.userDisplayName}
              onChange={(e) => updateSettings({ userDisplayName: e.target.value })}
              placeholder="Adınız"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Tema</label>
            <select
              className="input-field"
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as 'light' | 'dark' | 'system' })}
            >
              <option value="system">Sistem Varsayılanı</option>
              <option value="light">Açık Tema</option>
              <option value="dark">Koyu Tema</option>
            </select>
          </div>
        </div>
      </div>

      {/* Categories Management */}
      <div className="surface-card p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Görev Alanları / Kategoriler</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {data.categories.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60"
            >
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: c.color }}
              >
                <CategoryIcon icon={c.icon} className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold flex-1 truncate">{c.name}</span>
              {!c.isSystem && (
                <button
                  onClick={() => deleteCategory(c.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCategory} className="flex flex-wrap gap-2 pt-2">
          <input
            className="input-field flex-1 min-w-[160px]"
            placeholder="Yeni kategori adı (örn: Finans, Yabancı Dil)"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
          />
          <select
            className="input-field w-32"
            value={newCatIcon}
            onChange={(e) => setNewCatIcon(e.target.value)}
          >
            {AVAILABLE_ICON_KEYS.map((k) => (
              <option key={k} value={k}>{ICON_LABELS_TR[k] || k}</option>
            ))}
          </select>
          <input
            type="color"
            value={newCatColor}
            onChange={(e) => setNewCatColor(e.target.value)}
            className="w-11 h-10 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
          <button type="submit" className="btn-primary text-xs">
            <Plus className="w-4 h-4" /> Ekle
          </button>
        </form>
      </div>

      {/* Reset / Danger Zone */}
      <div className="surface-card p-5 space-y-3 border-rose-200/70 dark:border-rose-900/50">
        <h3 className="text-sm font-bold text-rose-600 dark:text-rose-400">Veri Yönetimi</h3>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => {
              if (window.confirm('Örnek başlangıç verileri yüklensin mi? Mevcut verileriniz sıfırlanacak.')) {
                resetToSeed();
              }
            }}
            className="btn-secondary text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Örnek Verileri Yeniden Yükle
          </button>
          <button
            onClick={() => {
              if (window.confirm('Tüm görev, not, tez ve ek dosyalar temizlensin mi? Önce yedek almanız önerilir.')) {
                clearAllData();
              }
            }}
            className="btn-danger text-xs"
          >
            <Trash2 className="w-3.5 h-3.5" /> Tüm Verileri Temizle (Boş Başla)
          </button>
        </div>
      </div>
    </div>
  );
};
