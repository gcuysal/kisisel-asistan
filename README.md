# Kişisel Asistan — Planlayıcı, Tez & Yaşam Takip Uygulaması

İş, **yüksek lisans tezi**, **gitar çalışma**, **kişisel gelişim**, **spor** ve **kitap okuma** gibi alanlarınızı tek yerden takip etmek; görevler oluşturmak, dosya eklemek, hatırlatıcı ve takvim planı yönetmek ve tüm verilerinizi **Google Drive** üzerinden farklı cihazlarda eşitlemek için tasarlanmış modern, çevrimdışı çalışabilen (PWA) web uygulaması.

## Öne Çıkan Özellikler

- **Genel Bakış (Dashboard):** Günlük öncelikli görevler, bugünün zaman blokları, tez ilerleme halkası ve kalan gün sayacı, aktif kitap, haftalık gitar/spor süreleri ve serileri (streak), son 7 gün grafiği ve yaklaşan hatırlatıcılar.
- **Görev Yönetimi:** Liste ve **Kanban** görünümleri, kategori/öncelik filtreleri, arama, sıralama, alt görevler, tekrar (günlük/haftalık/aylık), hatırlatıcılar ve sürükle-bırak **dosya ekleri**.
- **Yüksek Lisans Tezi Merkezi:**
  - Tez başlığı, danışman, enstitü ve hedef teslim geri sayımı
  - Bölüm/Aşama ilerleme çubukları, alt adımlar ve taslak PDF/DOCX ekleri
  - **Kaynakça & Makale Listesi** (okunacak/okunuyor/not alındı/atıf yapıldı, DOI bağlantısı, makale PDF ekleri)
  - **Danışman Toplantı Notları** (aksiyon maddelerini tek tıkla Yüksek Lisans görevine dönüştürme)
- **Alışkanlık & Aktivite Takibi:**
  - **Gitar Çalışma:** Seans kaydı, BPM, repertuvar hakimiyet yüzdesi, tab/ses dosyası ekleri ve dahili **Web Audio Gitar Metronomu**
  - **Kitap Okuma:** Kütüphane, hızlı `+10 / +25 sayfa` artırma, yıldız puanı, alıntılar ve notlar
  - **Spor:** Antrenman kayıtları, tür/yoğunluk/set-mesafe metrikleri, haftalık grafik ve seri takibi
  - **Kişisel Gelişim:** Kurs, alışkanlık, hedef ilerleme ve günlük yansıma kayıtları
- **Planlayıcı & Takvim:** Günlük, haftalık ve aylık görünüm; zaman blokları; tek tıkla **`.ics` takvim dışa aktarımı** (Google Takvim, Apple Takvim, Outlook).
- **Hatırlatıcılar & Zamanlayıcı:** Uygulama içi uyarı kartları, sesli bildirim, tarayıcı bildirimleri, erteleme (`+15 dk`, `+1 sa`, `Yarın`) ve Pomodoro sayacı.
- **Dosya & Not Kasası:** Tüm kayıtlı dosyalar IndexedDB üzerinde saklanır (yerelde büyük PDF/ses dosyaları sorunsuz tutulur) ve önizlenebilir (görsel, PDF, ses, metin/markdown).
- **Google Drive Senkronizasyonu (2 Yöntem):**
  1. **Doğrudan Google Drive API (OAuth 2.0):** Drive'ınızda otomatik `Kişisel Asistan` ve `Dosyalar` klasörü oluşturur, tüm kayıtları ve ek dosyaları eşitler, çakışmalarda **Akıllı Birleştirme** sunar. (Yalnızca `drive.file` en az yetki iznini kullanır.)
  2. **Kurulumsuz Yedek Dosyası:** API kurulumu olmadan tüm verileri ve ek dosyaları tek `.json` dosyası olarak Google Drive / OneDrive klasörünüze kaydedip diğer cihazda içe aktarabilirsiniz.

## Bilgisayarda Çalıştırma

### En kolay yol
Klasördeki **`Baslat.bat`** dosyasına çift tıklayın. Tarayıcınızda `http://localhost:5173` otomatik açılır.

### Terminal üzerinden
```bash
npm.cmd install
npm.cmd run dev
```

Üretim derlemesi almak için:
```bash
npm.cmd run build
```

## Farklı Cihazlardan (Telefon / Tablet / İş Bilgisayarı) Erişim

1. Projeyi ücretsiz olarak **Vercel**, **Netlify**, **Cloudflare Pages** veya **GitHub Pages** üzerine yükleyin (`npm run build` çıktısı olan `dist/` klasörü).
2. Yayınladığınız `https://...` adresini telefonunuzda (Chrome / Safari) açıp **"Ana Ekrana Ekle / Uygulamayı Yükle"** seçeneğini kullanın.
3. Uygulama içi **Drive & Ayarlar** ekranında Google Cloud OAuth Client ID bilginizi girip **Google Drive ile Bağlan**'a basın; hem bilgisayarda hem telefonda aynı Drive klasörü üzerinden verileriniz eşitlensin!

> **Not:** Güvenlik nedeniyle Google Cloud Console → *Authorized JavaScript origins* listesine hem `http://localhost:5173` hem de yayınladığınız `https://...` adresini eklemeyi unutmayın. Ayarlar ekranı mevcut adresi tek tıkla kopyalamanız için gösterir.

## Önemli Gizlilik & Depolama Notu

- Uygulama herhangi bir üçüncü parti sunucuya veri göndermez.
- Tüm veriler cihazınızın tarayıcısında (IndexedDB) ve dilerseniz yalnızca kendi Google Drive hesabınızda tutulur.
