# Kelakon.edu — Personal SIS & Digital Wellbeing Workspace

**Kelakon.edu** adalah platform manajemen perkuliahan terpadu (*Personal Student Information System*) yang dirancang dengan pendekatan **Smart Lifestyle & Digital Wellbeing** untuk membantu mahasiswa mengelola ritme akademik secara sehat, terstruktur, dan terhindar dari kelelahan mental (*academic burnout*).

Aplikasi ini dibangun dengan arsitektur **Privacy-by-Design (Zero-Access Drive)**: seluruh berkas tugas, materi kuliah, dan catatan pribadi disimpan langsung di dalam **Google Drive pribadi masing-masing mahasiswa**, sementara sistem hanya mengelola metadata jadwal dan pengingat cerdas.

---

## Tautan Evaluasi & Akses Aplikasi

* **Portal Mahasiswa (Aplikasi Utama):** [https://kelakon-edu.netlify.app](https://kelakon-edu.netlify.app)
* **Konsol Pengelola (Kelakon HQ Admin):** [https://kelakon-edu.netlify.app/admin/](https://kelakon-edu.netlify.app/admin/)
* **Repositori Kode Sumber:** [https://github.com/kelakon-debug/kelakon-edu](https://github.com/kelakon-debug/kelakon-edu)

### Panduan Uji Coba Cepat untuk Juri (Tanpa Login)
Untuk mengevaluasi seluruh fitur aplikasi secara instan tanpa perlu melakukan registrasi akun Google maupun memberikan izin akses Drive/Calendar:
1. Buka halaman utama **[https://kelakon-edu.netlify.app](https://kelakon-edu.netlify.app)**.
2. Klik tombol hijau **Coba Akun Demo** pada bagian atas halaman depan.
3. Sistem akan otomatis memuat akun simulasi lengkap (*Nadia Putri Rahmawati*) berisi data mata kuliah, jadwal harian, radar tugas mendesak, *Academic Burnout Meter*, *Pomodoro Focus Timer*, dan *Asisten Belajar AI*.
4. Untuk menguji fitur keamanan **Kunci Layar (App Lock)** pada mode demo, klik ikon gembok di pojok kanan atas dashboard dan masukkan PIN bawaan: **`123456`**.

> **Catatan Evaluasi dengan Akun Google Pribadi:** Apabila penguji memilih masuk menggunakan akun Google pribadi, layar persetujuan Google OAuth mungkin menampilkan pemberitahuan status aplikasi tahap pengujian (*Testing*). Klik **Lanjutan (Advanced) → Buka kelakon-edu.netlify.app** satu kali di awal untuk melanjutkan.

---

## Latar Belakang & Keselarasan Tujuan Pembangunan Berkelanjutan (SDGs)

Mahasiswa sering menghadapi fragmentasi informasi akademik (jadwal kuliah, tenggat tugas, dokumen materi, dan kegiatan organisasi yang tersebar di berbagai platform) serta paparan notifikasi grup yang memicu *Fear of Missing Out* (FOMO) dan *burnout*.

**Kelakon.edu** menjawab permasalahan tersebut melalui dua pilar utama:
1. **SDG 3 — Good Health and Well-Being:** Pemantauan beban akademik secara real-time (*Academic Burnout Meter*), pengatur sesi belajar *Pomodoro 25/5*, *daily mood check-in*, serta mekanisme *Smart Daily Digest* dengan *Quiet Hours* agar mahasiswa bebas dari gangguan notifikasi di jam istirahat.
2. **SDG 4 — Quality Education:** Pemerataan akses ruang kerja akademik pribadi berbasis *cloud* gratis tanpa membebani institusi dengan biaya infrastruktur server besar, serta pendampingan belajar berbasis kecerdasan artifisial (*AI Study Companion*).

---

## Fitur Utama Aplikasi

### A. Portal Mahasiswa (`frontend/index.html`)

1. **Manajemen Mata Kuliah & Google Drive File Manager (Multi-Semester 1–8)**
   * Pembuatan folder khusus secara otomatis di Google Drive pribadi mahasiswa (`Kelakon Workspace / Semester X / Nama Mata Kuliah`) setiap kali mata kuliah baru ditambahkan.
   * Unggah file fisik (PDF, dokumen, presentasi hingga 50 MB), penyematan tautan Drive eksternal, serta pembuatan catatan **Google Docs** baru langsung dari halaman detail mata kuliah.
2. **Jadwal Kuliah Mingguan**
   * Pengelompokan jadwal perkuliahan per hari (**Senin – Sabtu**) lengkap dengan jam perkuliahan dan informasi ruangan.
3. **Kanban Manajemen Tugas**
   * Papan pelacakan tugas berbasis 3 status (*Belum Dikerjakan*, *Sedang Dikerjakan*, *Selesai*) dengan label hitung mundur otomatis (`H-3`, `Hari ini!`, `Terlewat`) yang terhubung langsung ke **Radar Tugas Mendesak** di Dashboard.
4. **Penunjang Kuliah & Kalender Akademik + Sinkronisasi Google Calendar**
   * Dokumentasi seminar, lomba, dan kegiatan organisasi lengkap dengan pratinjau pamflet/dokumen.
   * Fitur **Sinkron ke Kalender** untuk mengekspor tenggat tugas, agenda akademik, dan kegiatan penunjang langsung ke **Google Calendar** pribadi pengguna.
5. **Modul Digital Wellbeing & Anti-Burnout**
   * **Indikator Beban Akademik (Academic Burnout Meter):** Menghitung kepadatan jadwal kelas hari ini, tugas mendesak H-3, dan jumlah tugas aktif menjadi tiga tingkat status (*Seimbang*, *Padat Terkendali*, *Waspada Burnout*) disertai rekomendasi tindakan.
   * **Focus & Mindful Timer (Pomodoro 25/5):** Pengatur waktu fokus 25 menit dan jeda istirahat mata 5 menit (aturan 20-20-20) dengan sinyal audio lembut berbasis *Web Audio API*.
   * **Check-in Kondisi Harian:** Pencatatan kondisi mental harian (*Tenang*, *Fokus*, *Lelah*, *Padat*) dengan umpan balik adaptif.
   * **Smart Daily Digest WhatsApp & Quiet Hours:** Ringkasan jadwal kuliah dan prioritas tugas harian yang dikirim otomatis 1 kali sehari ke WhatsApp pribadi pengguna sesuai jam pilihan (`06:00` – `20:00 WIB`), dilengkapi pengaturan *Quiet Hours* (`21:00 - 06:00 WIB`) untuk menahan notifikasi pada jam tidur/istirahat.
6. **Asisten Belajar & Pemecah Tugas AI (Gemini AI)**
   * **Mode Pecah Tugas Berat:** Memecah instruksi tugas besar yang terasa membebani menjadi 4–5 langkah kerja kecil yang ringan beserta estimasi durasi pengerjaan.
   * **Mode Ringkas Catatan:** Menyusun poin-poin inti dari catatan materi kuliah yang panjang.
   * **Mode Soal Latihan:** Menghasilkan 3 soal latihan pemahaman beserta kunci jawaban singkat untuk evaluasi mandiri.
7. **Keamanan Sesi, App Lock PIN 6-Digit & Mode Gelap/Terang**
   * Penyimpanan sesi persisten di peramban sehingga pengguna tidak terputus saat memuat ulang halaman (`F5`).
   * Fitur **Kunci Aplikasi** dengan PIN 6 digit (dapat diubah secara mandiri kapan saja melalui menu **Profil Saya**).
   * Dukungan **Mode Terang (Light Mode)** dan **Mode Gelap (Dark Mode)** yang responsif di desktop maupun perangkat seluler.

---

### B. Konsol Pengelola — Kelakon HQ (`frontend/admin/`)

Panel administrasi terpisah yang hanya dapat diakses oleh akun Google dengan hak akses `ROLE = ADMIN`:

1. **Ringkasan Sistem:** Statistik pengguna terdaftar, rasio penyelesaian tugas global, tingkat adopsi *Smart Daily Digest*, distribusi jam pengiriman WhatsApp, serta rekap sebaran asal universitas.
2. **Data Pengguna & Reset PIN:** Pencarian dan penyaringan direktori mahasiswa, pengaturan status akun (`AKTIF`, `NONAKTIF`, `DITOLAK`), perubahan peran (`USER` / `ADMIN`), serta fitur **Reset PIN Kunci Layar** ke angka bawaan (`123456`) apabila pengguna lupa PIN.
3. **Pengumuman Global (Broadcast):** Pengelolaan banner informasi dan kampanye *Digital Wellbeing* yang tampil di beranda seluruh mahasiswa, dilengkapi draf pesan siap pakai 1-klik.
4. **Status API & Uji Kirim WhatsApp:** Pemantauan koneksi secara langsung ke basis data, layanan Gemini AI, status perangkat & sisa kuota pesan **Fonnte WhatsApp Gateway**, serta pengujian kirim pesan *Smart Daily Digest*.
5. **Info Kegiatan Mahasiswa:** Publikasi agenda seminar, kompetisi, atau beasiswa rekomendasi yang otomatis tampil di menu *Penunjang Kuliah* seluruh pengguna.

---

## Arsitektur Sistem & Teknologi

Sistem memisahkan lapisan antarmuka pengguna (*stateless frontend*) dengan lapisan logika otorisasi dan integrasi layanan eksternal (*serverless backend*):

```text
+-------------------------------------------------------------------+
|                     FRONTEND (Netlify Static Host)                |
|  - Portal Mahasiswa (frontend/index.html, js/app.js)              |
|  - Konsol Pengelola Kelakon HQ (frontend/admin/index.html)        |
|  - Google Identity Services (OAuth 2.0 Client-Side Token)         |
+---------------------------------+---------------------------------+
                                  | HTTPS POST (JSON + Bearer Access Token)
                                  v
+-------------------------------------------------------------------+
|               KELAKON GATEWAY (Google Apps Script)                |
|  - Verifikasi Token OAuth & Identitas Pengguna                    |
|  - Orkestrasi Google Drive & Google Calendar Pribadi Pengguna     |
|  - Mesin Asisten Belajar AI (Gemini API dengan Auto-Fallback)     |
|  - Mesin Smart Daily Digest & Quiet Hours (Fonnte WhatsApp API)   |
+---------------------------------+---------------------------------+
                                  | Internal Secret Key Auth
                                  v
+-------------------------------------------------------------------+
|               KELAKON DB API & GOOGLE SHEETS DATABASE             |
|  - Penyimpanan Metadata Terstruktur (7 Tabel Relasional)          |
|  - Operasi Batch Read & Atomic Cell Update                        |
+-------------------------------------------------------------------+
```

### Tumpukan Teknologi (*Tech Stack*)
* **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript (ES6+), Web Audio API
* **Autentikasi & Otorisasi:** Google Identity Services (GIS) — OAuth 2.0 (`userinfo.email`, `userinfo.profile`, `drive.file`, `calendar.events`)
* **Backend & Serverless Gateway:** Google Apps Script (`Kelakon Gateway` & `Kelakon DB API`)
* **Basis Data:** Google Sheets (Metadata Relasional) & Google Drive Pribadi Pengguna (Penyimpanan Berkas)
* **Kecerdasan Artifisial:** Google Gemini API (`gemini-2.5-flash` dengan cadangan otomatis `gemini-2.0-flash` dan `gemini-flash-latest`)
* **Notifikasi Otomatis:** Fonnte WhatsApp API & Google Apps Script Time-Driven Triggers
* **Hosting & CI/CD:** GitHub & Netlify

---

## Struktur Direktori Proyek

```text
kelakon-edu/
├── backend-gas/
│   ├── kelakon-db-api/          # Layanan akses data Google Sheets (CRUD & multi-sheet read)
│   └── kelakon-gateway/         # API Gateway utama, verifikasi OAuth, AI, WA Digest, & Admin API
├── frontend/
│   ├── admin/
│   │   ├── admin.js             # Logika otorisasi pengelola & manajemen data Kelakon HQ
│   │   └── index.html           # Antarmuka Konsol Pengelola Kelakon HQ
│   ├── assets/                  # Aset gambar dan ikon aplikasi
│   ├── css/
│   │   └── style.css            # Kustomisasi tema Mode Gelap/Terang & komponen tata letak
│   ├── js/
│   │   ├── app.js               # Logika utama SPA mahasiswa, OAuth SSO, Mode Demo, & Pomodoro
│   │   └── config.js            # Konfigurasi Client ID Google OAuth, Scopes, & Endpoint Gateway
│   └── index.html               # Halaman Depan (Landing Page) & Workspace Utama Mahasiswa
└── README.md                    # Dokumentasi proyek
```

---

## Skema Basis Data (Google Sheets)

Basis data terdiri dari 7 lembar kerja (*sheet*) utama yang saling terhubung melalui `ID_USER`:

| Nama Sheet | Kolom Utama | Fungsi |
| :--- | :--- | :--- |
| **`USERS`** | `ID_USER`, `NAMA`, `EMAIL`, `NO_WA`, `STATUS`, `FOLDER_ID`, `ROLE`, `PIN` | Menyimpan identitas akun SSO, hak akses (`USER`/`ADMIN`), ID folder root Drive pengguna, dan PIN kunci layar. |
| **`PROFIL_PENGGUNA`** | `ID_USER`, `NAMA`, `NO_WA`, `EMAIL_PRIBADI`, `ALAMAT`, `PRODI`, `FAKULTAS`, `UNIVERSITAS`, `DIGEST_AKTIF`, `JAM_DIGEST`, `QUIET_HOURS` | Menyimpan profil akademik mahasiswa serta preferensi jadwal *Smart Daily Digest* dan *Quiet Hours*. |
| **`MATA_KULIAH`** | `ID_USER`, `ID_MATKUL`, `NAMA_MATKUL`, `DOSEN`, `JADWAL`, `SKS`, `FOLDER_ID`, `CATATAN`, `RUANGAN`, `SEMESTER` | Daftar mata kuliah per semester beserta tautan folder Google Drive masing-masing. |
| **`TUGAS_MATERI`** | `ID_USER`, `ID_TUGAS`, `ID_MATKUL`, `NAMA_ITEM`, `KATEGORI`, `DEADLINE`, `STATUS`, `URL_FILE`, `SEMESTER` | Metadata tugas, materi, tenggat waktu, status Kanban, dan tautan berkas di Google Drive pengguna. |
| **`EVENT_SEMINAR`** | `ID_USER`, `ID_EVENT`, `NAMA_EVENT`, `KATEGORI`, `TANGGAL`, `WAKTU_TEMPAT`, `STATUS`, `URL_PAMFLET`, `LINK_DAFTAR`, `TANGGAL_SELESAI` | Daftar kegiatan penunjang kuliah pribadi maupun kegiatan kurasi global (`ID_USER = GLOBAL`). |
| **`KALENDER_AKADEMIK`** | `ID_USER`, `ID_KALENDER`, `SEMESTER`, `KEGIATAN`, `TEKS_TANGGAL`, `TIPE`, `TGL_MULAI`, `TGL_SELESAI` | Agenda penting kalender akademik per semester yang dapat disinkronkan ke Google Calendar. |
| **`BROADCAST`** | `JUDUL`, `PESAN`, `STATUS` | Konfigurasi banner pengumuman global pada dashboard mahasiswa. |

---

## Panduan Instalasi & Deployment Mandiri

### 1. Konfigurasi Google Cloud Console (OAuth 2.0)
1. Buat proyek baru di [Google Cloud Console](https://console.cloud.google.com/).
2. Aktifkan **Google Drive API** dan **Google Calendar API**.
3. Pada menu **APIs & Services → OAuth consent screen**, atur tipe pengguna ke *External* dan tambahkan scope `userinfo.email`, `userinfo.profile`, `https://www.googleapis.com/auth/drive.file`, serta `https://www.googleapis.com/auth/calendar.events`.
4. Buat kredensial **OAuth 2.0 Client ID (Web Application)** dan daftarkan domain frontend Anda (misalnya `https://kelakon-edu.netlify.app`) pada kolom **Authorized JavaScript origins**.

### 2. Konfigurasi Backend (`Kelakon DB API` & `Kelakon Gateway`)
1. Buat file Google Sheets baru dan siapkan ketujuh sheet sesuai skema tabel di atas.
2. Buka **Extensions → Apps Script**, salin kode dari `backend-gas/kelakon-db-api/`, lalu terbitkan (*Deploy → Web App*) dengan akses *Anyone*.
3. Buat proyek Google Apps Script terpisah untuk **Kelakon Gateway**, salin kode dari `backend-gas/kelakon-gateway/`, lalu tambahkan variabel berikut pada **Project Settings → Script Properties**:
   * `DB_API_URL`: URL deployment Web App dari `Kelakon DB API`
   * `DB_SECRET_KEY`: Kunci rahasia komunikasi antara Gateway dan DB API
   * `GEMINI_API_KEY`: Kunci API dari Google AI Studio
   * `FONNTE_TOKEN`: Token perangkat aktif dari dasbor Fonnte WhatsApp API
4. Terbitkan **Kelakon Gateway** sebagai *Web App* dengan akses *Anyone* dan salin URL deployment-nya.

### 3. Konfigurasi Frontend & Hosting (Netlify)
1. Buka file `frontend/js/config.js` dan sesuaikan nilai berikut:
   ```javascript
   const APP_CONFIG = {
     GOOGLE_CLIENT_ID: 'ISI_DENGAN_CLIENT_ID_OAUTH_ANDA.apps.googleusercontent.com',
     GATEWAY_API_URL: '[https://script.google.com/macros/s/ISI_DENGAN_URL_GATEWAY_ANDA/exec](https://script.google.com/macros/s/ISI_DENGAN_URL_GATEWAY_ANDA/exec)',
     SCOPES: 'openid email profile [https://www.googleapis.com/auth/drive.file](https://www.googleapis.com/auth/drive.file) [https://www.googleapis.com/auth/calendar.events](https://www.googleapis.com/auth/calendar.events)'
   };
   ```
2. Unggah seluruh repositori ke GitHub dan hubungkan ke Netlify dengan pengaturan **Publish directory:** `frontend`.

---

## Tim Pengembang

Dikembangkan oleh **Tim Kelakon.edu** — Program Studi Teknologi Pendidikan, Universitas Negeri Yogyakarta (2026).