// Alihkan seluruh dialog alert() bawaan browser menjadi notifikasi Toast aplikasi
window.alert = function(pesan) {
  const teks = String(pesan || '').trim();
  if (!teks) return;
  const isError = /gagal|error|salah|wajib|tidak|melebihi|kosong|terputus/i.test(teks);
  const tipe = isError ? 'error' : 'success';
  if (typeof tampilkanToast === 'function') {
    tampilkanToast(tipe, teks);
  }
};
let tokenClient;
let googleAccessToken = localStorage.getItem('klk_access_token') || null;
let isDemoMode = localStorage.getItem('klk_demo_mode') === 'true';
let modeAuthSso = 'login';
let pendingRegisterEmail = '';

// 1. Inisialisasi Google OAuth & Cek Sesi Saat Halaman Dimuat
window.addEventListener('DOMContentLoaded', () => {
  if (isDemoMode) {
    masukAkunDemo(true);
    return;
  }

  const exp = Number(localStorage.getItem('klk_token_exp') || 0);
  if (googleAccessToken && Date.now() < exp) {
    tampilkanKotakAuth_('loading');
    muatDataAwalAplikasi();
  } else {
    bersihkanSesiLokal_();
    kembaliKeLanding();
  }

  const cekGis = setInterval(() => {
    if (window.google && google.accounts && google.accounts.oauth2) {
      clearInterval(cekGis);
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: APP_CONFIG.GOOGLE_CLIENT_ID,
        scope: APP_CONFIG.SCOPES,
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            tampilkanPesanSso('error', 'Login Google dibatalkan atau gagal: ' + tokenResponse.error);
            return;
          }
          isDemoMode = false;
          localStorage.removeItem('klk_demo_mode');
          googleAccessToken = tokenResponse.access_token;
          localStorage.setItem('klk_access_token', googleAccessToken);
          localStorage.setItem('klk_token_exp', Date.now() + 55 * 60 * 1000);
          await muatDataAwalAplikasi();
        }
      });
    }
  }, 150);
});

function bersihkanSesiLokal_() {
  localStorage.removeItem('klk_access_token');
  localStorage.removeItem('klk_token_exp');
  localStorage.removeItem('klk_demo_mode');
  googleAccessToken = null;
  isDemoMode = false;
}

function tampilkanKotakAuth_(bagian) {
  const viewAuth = document.getElementById('view-auth');
  const landing = document.getElementById('landing-hero-section');
  const wrapper = document.getElementById('auth-card-wrapper');
  const loadingBox = document.getElementById('auth-loading');
  const msgBox = document.getElementById('auth-message-box');
  const formReg = document.getElementById('form-register-sso');
  const btnDaftarCepat = document.getElementById('btn-auth-daftar-cepat');

  if (viewAuth) {
    viewAuth.classList.remove('hidden-view', 'hidden');
    viewAuth.style.display = 'block';
  }
  if (landing) landing.classList.add('hidden');
  if (wrapper) wrapper.classList.remove('hidden');
  if (loadingBox) loadingBox.classList.toggle('hidden', bagian !== 'loading');
  if (msgBox) {
    msgBox.classList.toggle('hidden', bagian !== 'message');
    msgBox.classList.toggle('flex', bagian === 'message');
  }
  if (formReg) formReg.classList.toggle('hidden', bagian !== 'register');
  if (btnDaftarCepat) btnDaftarCepat.classList.add('hidden');
}

function kembaliKeLanding() {
  const viewAuth = document.getElementById('view-auth');
  const landing = document.getElementById('landing-hero-section');
  const wrapper = document.getElementById('auth-card-wrapper');
  if (viewAuth) {
    viewAuth.classList.remove('hidden-view', 'hidden');
    viewAuth.style.display = 'block';
  }
  if (landing) landing.classList.remove('hidden');
  if (wrapper) wrapper.classList.add('hidden');
}

function bukaWorkspaceUtama() {
  const viewAuth = document.getElementById('view-auth');
  if (viewAuth) {
    viewAuth.classList.add('hidden-view', 'hidden');
    viewAuth.style.setProperty('display', 'none', 'important');
  }
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname);
  }
  document.getElementById('view-lockscreen').classList.add('hidden-view');
  document.getElementById('app-sidebar').classList.remove('hidden-view');
  document.getElementById('app-main').classList.remove('hidden-view');
  switchView('dashboard');
}

// 2. Dipanggil saat tombol "Masuk" atau "Daftar Akun" diklik
function mulaiLoginGoogle(mode = 'login') {
  modeAuthSso = mode;
  tampilkanKotakAuth_('loading');
  if (!tokenClient) {
    const btnLogin = document.getElementById('btn-google-login');
    if (btnLogin) btnLogin.style.display = 'inline-block';
    tampilkanToast('info', 'Menyiapkan layanan Google, silakan klik Lanjutkan...');
    return;
  }
  tokenClient.requestAccessToken({ prompt: '' });
}

// 3. Keluar (Logout) Penuh dari Aplikasi
function logoutAplikasi() {
  bersihkanSesiLokal_();
  userAktif = null;
  currentUserId = null;
  document.getElementById('app-sidebar').classList.add('hidden-view');
  document.getElementById('app-main').classList.add('hidden-view');
  document.getElementById('view-lockscreen').classList.add('hidden-view');
  kembaliKeLanding();
  tampilkanToast('info', 'Anda telah keluar dari akun.');
}

// 4. Mode Simulasi Akun Demo (Tanpa Perlu Login Google)
function masukAkunDemo(silent = false) {
  isDemoMode = true;
  localStorage.setItem('klk_demo_mode', 'true');
  localStorage.removeItem('klk_access_token');

  userAktif = {
    id: 'USR-DEMO-2026',
    nama: 'Nadia Putri Rahmawati (Demo)',
    email: 'nadia.demo@kelakon.edu',
    folderId: 'DEMO-FOLDER',
    role: 'USER',
    pin: '123456'
  };
  currentUserId = userAktif.id;

  bukaWorkspaceUtama();
  setSapaanWaktu('Nadia (Mode Demo)');

  callGatewayAPI('getMatkulData', { semesterAktif, idUser: currentUserId }).then(r => renderMatkul(r.data || r));
  callGatewayAPI('getDashboardExtras', { semesterAktif, idUser: currentUserId }).then(r => renderDashboardExtras(r.data || r));
  muatUlangDataProfil();

  if (!silent) {
    tampilkanToast('success', 'Masuk sebagai Akun Demo! (PIN Kunci Layar Demo: 123456)');
  }
}

// 5. Data Simulasi Lengkap Khusus Akun Demo
let demoTasksState = [
  { id: 'TG-D1', matkul: 'Pengembangan Web Edukasi', nama: 'Finalisasi UI/UX Dark Mode & Accessibility', deadline: new Date(Date.now() + 86400000).toISOString(), status: 'In Progress', url: '' },
  { id: 'TG-D2', matkul: 'Desain Multimedia Interaktif', nama: 'Storyboard Media Pembelajaran Interaktif', deadline: new Date(Date.now() + 2 * 86400000).toISOString(), status: 'To-Do', url: '' },
  { id: 'TG-D3', matkul: 'Teknologi Pembelajaran', nama: 'Analisis Definisi AECT 1963 - 2023', deadline: new Date(Date.now() + 5 * 86400000).toISOString(), status: 'To-Do', url: '' },
  { id: 'TG-D4', matkul: 'Psikologi Pendidikan', nama: 'Observasi Motivasi Belajar Siswa', deadline: new Date(Date.now() - 3 * 86400000).toISOString(), status: 'Selesai', url: '' }
];

function tanganiDemoAPI(action, payload = {}) {
  const args = Array.isArray(payload.args) ? payload.args : [];
  const hariList = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const hariIni = hariList[new Date().getDay()];
  const hariKelas = hariIni === 'Minggu' ? 'Senin' : hariIni;

  switch (action) {
    case 'getMatkulData':
      return [
        ['USR-DEMO-2026', 'MK-01', 'Teknologi Pembelajaran', 'Prof. Dr. Ali Muhtadi, M.Pd.', `${hariKelas} 09:30 - 11:10`, '2', 'DEMO-F1', '', 'Ruang B.04 Gedung Pendidikan', semesterAktif],
        ['USR-DEMO-2026', 'MK-02', 'Pengembangan Web Edukasi', 'Dr. Deni Hardianto, M.Pd.', 'Rabu 13:00 - 14:40', '3', 'DEMO-F2', '', 'Lab Komputer 2', semesterAktif],
        ['USR-DEMO-2026', 'MK-03', 'Desain Multimedia Interaktif', 'Dr. Pujiriyanto, M.Pd.', 'Kamis 07:30 - 09:10', '3', 'DEMO-F3', '', 'Studio Multimedia', semesterAktif],
        ['USR-DEMO-2026', 'MK-04', 'Psikologi Pendidikan', 'Dr. Sulthon Abdul Aziz, M.Si.', 'Jumat 10:00 - 11:40', '2', 'DEMO-F4', '', 'Ruang A.12', semesterAktif]
      ];
    case 'getDashboardExtras':
      return {
        hariIni: hariIni,
        todaySchedule: [
          { id: 'MK-01', matkul: 'Teknologi Pembelajaran', waktu: `${hariKelas} 09:30 - 11:10`, ruangan: 'Ruang B.04 Gedung Pendidikan' }
        ],
        urgentTasks: [
          { nama: 'Finalisasi UI/UX Dark Mode & Accessibility', matkul: 'Pengembangan Web Edukasi', sisaHari: 1 },
          { nama: 'Storyboard Media Pembelajaran Interaktif', matkul: 'Desain Multimedia Interaktif', sisaHari: 2 }
        ],
        tugasAktif: demoTasksState.filter(t => t.status !== 'Selesai').length,
        tugasSelesai: demoTasksState.filter(t => t.status === 'Selesai').length,
        urgentEvents: [
          { nama: 'Webinar Nasional Digital Wellbeing Mahasiswa', kategori: 'Seminar', sisaHari: 3 }
        ]
      };
    case 'getTaskData':
      return demoTasksState;
    case 'updateTaskStatus':
      demoTasksState = demoTasksState.map(t => t.id === args[0] ? { ...t, status: args[1] } : t);
      return 'Status tugas diperbarui (Mode Demo)';
    case 'tambahTugasManual':
      demoTasksState.unshift({ id: 'TG-' + Date.now(), matkul: 'Mata Kuliah Demo', nama: args[1], deadline: args[2], status: 'To-Do', url: '' });
      return 'Tugas ditambahkan (Mode Demo)';
    case 'hapusTugas':
      demoTasksState = demoTasksState.filter(t => t.id !== args[0]);
      return 'Tugas dihapus (Mode Demo)';
    case 'getEventData':
      return [
        { id: 'EV-1', nama: 'Webinar Nasional Digital Wellbeing Mahasiswa', kategori: 'Seminar', tanggal: new Date(Date.now() + 3 * 86400000).toISOString(), tanggalSelesai: '', waktuTempat: '09:00 WIB, Zoom Meeting', status: 'Akan Datang', urlPamflet: '', linkDaftar: 'https://kelakon.edu' },
        { id: 'EV-2', nama: 'Kompetisi Inovasi Web Pembelajaran 2026', kategori: 'Lomba', tanggal: new Date().toISOString(), tanggalSelesai: '', waktuTempat: 'Daring Nasional', status: 'Berlangsung', urlPamflet: '', linkDaftar: 'https://kelakon.edu' }
      ];
    case 'getKalenderData':
      return [
        { id: 1, semester: semesterAktif, kegiatan: 'Masa Perkuliahan Aktif & Praktikum', tanggal: 'Sep - Des 2026', tipe: 'Biasa', tglMulai: '2026-09-01', tglSelesai: '2026-12-15' },
        { id: 2, semester: semesterAktif, kegiatan: 'Ujian Akhir Semester (UAS)', tanggal: '16 - 27 Des 2026', tipe: 'Penting', tglMulai: '2026-12-16', tglSelesai: '2026-12-27' }
      ];
    case 'getProfilData':
    case 'getProfilUserAktif':
      return {
        nama: 'Nadia Putri Rahmawati',
        namaLengkap: 'Nadia Putri Rahmawati',
        noWa: '081234567890',
        email: 'nadia.demo@kelakon.edu',
        emailPribadi: 'nadia.demo@kelakon.edu',
        alamat: 'Sleman, D.I. Yogyakarta',
        prodi: 'S1 Teknologi Pendidikan',
        fakultas: 'Fakultas Ilmu Pendidikan dan Psikologi',
        universitas: 'Universitas Negeri Yogyakarta',
        digestAktif: 'AKTIF',
        jamDigest: '07:00',
        quietHours: '21:00 - 06:00'
      };
    case 'cekKuotaDrive':
      return { batas: true, terpakai: '4.20', total: '15.00', persen: 28, teks: 'Terpakai 4.20 GB dari 15.00 GB (28%) — Simulasi Demo' };
    case 'tanyaAsistenAi':
      return {
        sukses: true,
        jawaban: `[Simulasi Asisten Belajar AI — Mode Demo]\n\nBerikut rincian langkah ringan untuk menyelesaikan materi/tugas "${args[1] || 'Umum'}":\n\n1. Pahami Inti Permasalahan (15 menit)\nBaca kembali tujuan utama tugas dan catat 3 kata kunci terpenting.\n\n2. Susun Kerangka Poin Utama (20 menit)\nBuat 3–4 sub-bagian singkat sebelum mulai menulis panjang agar pikiran tidak terbebani.\n\n3. Kerjakan 1 Bagian dengan Timer Fokus 25 Menit\nNyalakan Focus & Mindful Timer di Dashboard, selesaikan bagian pertama saja.\n\n4. Jeda Istirahat Mata 5 Menit & Evaluasi Ringkas\nRegangkan bahu sejenak, lalu lanjutkan ke bagian berikutnya secara bertahap.`
      };
    case 'getPengumumanGlobal':
      return { tampilkan: false };
    default:
      return { sukses: true, message: 'Simulasi berhasil dijalankan (Mode Demo).' };
  }
}

// 6. Jembatan Menghubungi Kelakon Gateway
async function callGatewayAPI(action, payload = {}) {
  if (isDemoMode) {
    return tanganiDemoAPI(action, payload);
  }

  if (!googleAccessToken) {
    throw new Error('Sesi login belum tersedia. Silakan masuk kembali.');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(APP_CONFIG.GATEWAY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      signal: controller.signal,
      body: JSON.stringify({
        action: action,
        accessToken: googleAccessToken,
        ...payload
      })
    });

    const result = await response.json();
    if (result.status === 'error') {
      throw new Error(result.message || result.pesan || 'Terjadi kesalahan pada server.');
    }
    return result;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Waktu tunggu server habis (25 detik). Silakan klik ulang.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

function buatGasRunner(onSuccess, onFailure) {
  return new Proxy({}, {
    get(_, prop) {
      if (prop === 'withSuccessHandler') return (fn) => buatGasRunner(fn, onFailure);
      if (prop === 'withFailureHandler') return (fn) => buatGasRunner(onSuccess, fn);
      return (...args) => {
        callGatewayAPI(String(prop), { args: args })
          .then(res => { if (onSuccess) onSuccess(res); })
          .catch(err => {
            if (onFailure) onFailure(err);
            else console.error('Gateway error (' + String(prop) + '):', err);
          });
      };
    }
  });
}
window.google = window.google || {};
window.google.script = { run: buatGasRunner(null, null) };

async function muatDataAwalAplikasi() {
  try {
    const hasilSso = await callGatewayAPI('inisialisasiAwal');
    if (typeof prosesHasilSso === 'function') {
      await prosesHasilSso(hasilSso);
    }
    await muatUlangDataProfil();
    await muatBannerPengumuman();
  } catch (err) {
    console.error('Gagal memuat data:', err);
    bersihkanSesiLokal_();
    tampilkanPesanSso('error', err.message + ' Silakan masuk kembali.');
    const btnLogin = document.getElementById('btn-google-login');
    if (btnLogin) btnLogin.style.display = 'inline-block';
  }
}

// ==========================================
// VARIABEL GLOBAL
// ==========================================
let semesterAktif = localStorage.getItem('kelakonSemester') || 'Semester 1';
let currentUserId = null;
let userAktif = null;

let currentFolderId = "";
let currentMatkulName = "";
let dataMatkulGlobal = [];
let tempHapusIdMatkul = "";
let tempHapusBtnElement = null;
let dataEventsGlobal = [];
let tempEventIdHapus = "";
let dataKalenderGlobal = [];
let tempKalenderIdHapus = "";

// ==========================================
// MODUL AUTENTIKASI (GOOGLE SSO)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  localStorage.removeItem('kelakon_token');
  localStorage.removeItem('kelakon_user');

  if (localStorage.getItem('kelakonTheme') === 'dark') {
    document.documentElement.classList.add('dark');
    document.getElementById('icon-moon').classList.add('hidden');
    document.getElementById('icon-sun').classList.remove('hidden');
  }

  const dropdownSem = document.getElementById('pilih-semester');
  if (dropdownSem) dropdownSem.value = semesterAktif;
});

async function prosesHasilSso(respon) {
  const dataSso = (respon && respon.data && typeof respon.data === 'object' && respon.data.status)
    ? respon.data
    : respon;

  if (dataSso.status === "AKTIF") {
    userAktif = dataSso.userData;
    currentUserId = userAktif.id;
    document.getElementById('profil-email').value = userAktif.email;

    // Langsung masuk ke workspace utama (PIN hanya dipakai jika tombol Kunci Layar ditekan)
    bukaWorkspaceUtama();
    setSapaanWaktu(userAktif.nama.split(" ")[0]);

    if (modeAuthSso === 'register') {
      tampilkanToast('info', 'Akun Google Anda sudah terdaftar. Langsung masuk ke workspace!');
      modeAuthSso = 'login';
    }

    try {
      const matkul = await callGatewayAPI('getMatkulData', {
        semester: semesterAktif,
        semesterAktif: semesterAktif,
        userId: currentUserId,
        idUser: currentUserId
      });
      renderMatkul(matkul.data || matkul);

      const extras = await callGatewayAPI('getDashboardExtras', {
        semester: semesterAktif,
        semesterAktif: semesterAktif,
        userId: currentUserId,
        idUser: currentUserId
      });
      renderDashboardExtras(extras.data || extras);

      const resProfil = await callGatewayAPI('getProfilData', {
        userId: currentUserId,
        idUser: currentUserId
      });
      const profil = resProfil.data || resProfil;
      const namaAktif = (profil && profil.nama) ? profil.nama : (dataSso.nama || userAktif.nama);

      setSapaanWaktu(namaAktif);
      document.getElementById('profil-nama').value = namaAktif || "";
      document.getElementById('profil-email').value = (profil && profil.emailPribadi) ? profil.emailPribadi : userAktif.email;

      if (profil) {
        document.getElementById('profil-wa').value = profil.noWa || "";
        document.getElementById('profil-alamat').value = profil.alamat || "";
        document.getElementById('profil-prodi').value = profil.prodi || "";
        document.getElementById('profil-fakultas').value = profil.fakultas || "";
        document.getElementById('profil-universitas').value = profil.universitas || "";
        if (document.getElementById('profil-digest-aktif')) {
          document.getElementById('profil-digest-aktif').value = profil.digestAktif || "AKTIF";
          document.getElementById('profil-jam-digest').value = profil.jamDigest || "07:00";
          document.getElementById('profil-quiet-hours').value = profil.quietHours || "21:00 - 06:00";
        }
      }
    } catch (err) {
      console.error('Gagal memuat data dashboard:', err);
    }

  } else if (dataSso.status === "UNREGISTERED") {
    pendingRegisterEmail = dataSso.email;
    if (modeAuthSso === 'register') {
      document.getElementById('reg-sso-email').value = dataSso.email;
      tampilkanKotakAuth_('register');
    } else {
      tampilkanPesanSso('info', `Akun Google <b>${dataSso.email}</b> belum terdaftar. Silakan buat akun baru terlebih dahulu.`);
      const btnDaftarCepat = document.getElementById('btn-auth-daftar-cepat');
      if (btnDaftarCepat) btnDaftarCepat.classList.remove('hidden');
    }
  } else if (dataSso.status === "PENDING") {
    tampilkanPesanSso('warning', dataSso.message || dataSso.pesan);
  } else {
    const pesanError = dataSso.message || dataSso.pesan || ('Respon server: ' + JSON.stringify(respon));
    tampilkanPesanSso('error', pesanError);
  }
}

function bukaFormDaftarDariPesan() {
  document.getElementById('reg-sso-email').value = pendingRegisterEmail;
  tampilkanKotakAuth_('register');
}

function tampilkanPesanSso(tipe, pesan) {
  tampilkanKotakAuth_('message');
  const icon = document.getElementById('auth-icon');
  const text = document.getElementById('auth-text');
  text.innerHTML = pesan;

  if (tipe === 'warning' || tipe === 'info') {
    icon.innerHTML = `<div class="w-16 h-16 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shadow-inner"><svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>`;
  } else {
    icon.innerHTML = `<div class="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center shadow-inner"><svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg></div>`;
  }
}

async function prosesRegisterSso(e) {
  e.preventDefault();
  const nama = document.getElementById('reg-sso-nama').value.trim();
  const wa = document.getElementById('reg-sso-wa').value.trim();
  const pin = document.getElementById('reg-sso-pin').value.trim();
  const btn = document.getElementById('btn-register-sso');

  btn.innerHTML = '<span>Mendaftarkan akun...</span>';
  btn.disabled = true;

  try {
    const res = await callGatewayAPI('daftarPenggunaSso', { args: [nama, wa, pin] });
    btn.innerHTML = '<span>Daftar & Masuk Sekarang</span>';
    btn.disabled = false;
    modeAuthSso = 'login';

    if (res && res.status === 'AKTIF') {
      tampilkanToast('success', 'Pendaftaran berhasil! Selamat datang di Kelakon.edu.');
      await prosesHasilSso(res);
    } else {
      tampilkanPesanSso('warning', res.message || res);
    }
  } catch (err) {
    btn.innerHTML = '<span>Daftar & Masuk Sekarang</span>';
    btn.disabled = false;
    alert('Terjadi kesalahan pendaftaran: ' + err.message);
  }
}
  
  // ==========================================
  // FITUR KOSMETIK: DARK MODE & SAPAAN WAKTU
  // ==========================================
  function setSapaanWaktu(namaPengguna = "Pengguna") {
    const jam = new Date().getHours();
    let sapaan = 'Malam';
    if (jam >= 4 && jam < 11) sapaan = 'Pagi';
    else if (jam >= 11 && jam < 15) sapaan = 'Siang';
    else if (jam >= 15 && jam < 18) sapaan = 'Sore';
    
    document.getElementById('teks-sapaan').textContent = `Selamat ${sapaan}, ${namaPengguna}! 👋`; 
  }

  function toggleDarkMode() {
    const htmlEl = document.documentElement;
    htmlEl.classList.toggle('dark');
    const isDark = htmlEl.classList.contains('dark');
    
    localStorage.setItem('kelakonTheme', isDark ? 'dark' : 'light');
    
    document.getElementById('icon-moon').classList.toggle('hidden', isDark);
    document.getElementById('icon-sun').classList.toggle('hidden', !isDark);
  }

  // ==========================================
  // PENGATUR NAVIGASI UTAMA
  // ==========================================
  function toggleMobileMenu() {
    const sidebar = document.getElementById('app-sidebar');
    const overlay = document.getElementById('mobile-menu-overlay');
    
    if (sidebar.classList.contains('-translate-x-full')) {
      sidebar.classList.remove('-translate-x-full');
      overlay.classList.remove('hidden');
      setTimeout(() => overlay.classList.remove('opacity-0'), 10);
    } else {
      sidebar.classList.add('-translate-x-full');
      overlay.classList.add('opacity-0');
      setTimeout(() => overlay.classList.add('hidden'), 300);
    }
  }

  function switchView(viewName) {
    const allViews = ['dashboard', 'matkul', 'detail', 'tasks', 'schedule', 'events', 'calendar', 'tutor', 'profil', 'support', 'admin', 'privacy']; 
    allViews.forEach(v => {
      let el = document.getElementById('view-' + v);
      if(el) el.classList.add('hidden-view');
    });
    
    if (window.innerWidth < 768) {
      const sidebar = document.getElementById('app-sidebar');
      const overlay = document.getElementById('mobile-menu-overlay');
      if (sidebar && !sidebar.classList.contains('-translate-x-full')) {
        sidebar.classList.add('-translate-x-full');
        if (overlay) {
           overlay.classList.add('opacity-0');
           setTimeout(() => overlay.classList.add('hidden'), 300);
        }
      }
    }

    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.remove('bg-blue-50', 'text-blue-700', 'font-semibold', 'bg-rose-50', 'text-rose-600', 'bg-purple-50', 'text-purple-700', 'dark:bg-blue-900/30', 'dark:text-blue-400', 'dark:bg-purple-900/30', 'dark:text-purple-400', 'dark:bg-rose-900/30', 'dark:text-rose-400');
      el.classList.add('text-slate-600', 'dark:text-slate-400', 'font-medium');
    });

    let selectedView = document.getElementById('view-' + viewName);
    if(selectedView) selectedView.classList.remove('hidden-view');

    let activeNav = document.getElementById('nav-' + viewName);
    if (activeNav) {
      activeNav.classList.remove('text-slate-600', 'dark:text-slate-400', 'font-medium');
      activeNav.classList.add('font-semibold');
      
      if(viewName === 'tutor') activeNav.classList.add('bg-purple-50', 'text-purple-700', 'dark:bg-purple-900/30', 'dark:text-purple-400');
      else if(viewName === 'support') activeNav.classList.add('bg-rose-50', 'text-rose-600', 'dark:bg-rose-900/30', 'dark:text-rose-400');
      else activeNav.classList.add('bg-blue-50', 'text-blue-700', 'dark:bg-blue-900/30', 'dark:text-blue-400');
    }

    if (viewName === 'tasks') refreshTasks(); 
    else if (viewName === 'schedule') {
      const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
      let hariIni = namaHari[new Date().getDay()];
      if(hariIni === "Minggu") hariIni = "Senin";
      renderJadwalHarian(hariIni);
    }
    else if (viewName === 'events') loadEvents(); 
    else if (viewName === 'calendar') loadKalender();
    else if (viewName === 'tutor') loadTutor(); 
    else if (viewName === 'admin') loadAdminData(); 
  }

  function showDetail(idMatkul, folderId, matkulName) {
    try {
      if(!folderId) {
        alert("Folder Drive untuk matkul ini belum diatur di Spreadsheet!");
        return;
      }
      currentFolderId = folderId;
      currentMatkulName = matkulName;
      
      document.getElementById('hidden-folder-id').value = folderId;
      document.getElementById('hidden-matkul-id').value = idMatkul;
      
      const allViews = ['dashboard', 'matkul', 'tasks', 'schedule', 'events', 'calendar', 'tutor', 'profil', 'support', 'admin']; 
      allViews.forEach(v => {
        let el = document.getElementById('view-' + v);
        if(el) el.classList.add('hidden-view');
      });

      document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.remove('bg-blue-50', 'text-blue-700', 'font-semibold');
        el.classList.add('text-slate-600', 'dark:text-slate-400');
      });

      const viewDetail = document.getElementById('view-detail');
      if (viewDetail) viewDetail.classList.remove('hidden-view');
      
      const titleEl = document.getElementById('detail-title');
      if (titleEl) titleEl.textContent = matkulName;
      
      const fileCont = document.getElementById('file-container');
      if (fileCont) fileCont.innerHTML = '<div class="text-sm text-slate-500 animate-pulse">Memindai isi folder Drive...</div>';

      setTimeout(() => {
        try {
          const mainApp = document.getElementById('app-main');
          if (mainApp) mainApp.scrollTo({ top: 0, behavior: 'smooth' });
        } catch(e) {
          window.scrollTo(0,0); 
        }
      }, 50);
      
      google.script.run
        .withSuccessHandler(renderFiles)
        .withFailureHandler(err => {
          if (fileCont) fileCont.innerHTML = `<div class="text-red-500 text-sm">Gagal memuat: ${err.message}</div>`;
        })
        .getFolderFiles(folderId);
        
    } catch (error) {
      console.error("Terjadi crash di frontend:", error);
      alert("Terjadi kesalahan sistem saat membuka detail matkul.");
    }
  }

  function renderMatkul(data) {
    dataMatkulGlobal = data;
    document.getElementById('status-koneksi').textContent = 'Pembaruan terakhir: ' + new Date().toLocaleTimeString('id-ID');
    const container = document.getElementById('matkul-container');
    let html = '';
    data.forEach(row => {
      if(row[1]) { 
        html += `
          <div onclick="showDetail('${row[1]}', '${row[6]}', '${row[2]}')" class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-400 transition group relative cursor-pointer">
            <div class="flex justify-between items-start mb-3">
              <span class="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-md">${row[1]}</span>
            </div>
            <h3 class="text-xl font-bold text-slate-800 mb-1 leading-tight group-hover:text-blue-700 transition">${row[2]}</h3>
            <p class="text-sm text-slate-500 mb-4 font-medium">${row[3] || '-'}</p>
            <div class="flex flex-col gap-2 text-xs font-semibold text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
              <div class="flex items-center justify-between">
                <div class="flex items-center">
                  <svg class="w-4 h-4 mr-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                  ${row[4] || '-'}
                </div>
                <div>${row[5] || '0'} SKS</div>
              </div>
              <div class="flex items-center text-blue-600 mt-1 pt-2 border-t border-slate-200/60">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path></svg>
                ${rapikanTeksRuangan_(row[8])}
              </div>
            </div>
          </div>
        `;
      }
    });
    container.innerHTML = html;
  }

  function renderFiles(files) {
    const container = document.getElementById('file-container');
    if (files.length === 0) {
      container.innerHTML = '<div class="p-6 bg-slate-50 border border-dashed border-slate-300 rounded-lg text-slate-500 text-sm text-center">Belum ada file materi atau catatan di mata kuliah ini.</div>';
      return;
    }
    let html = '';
    files.forEach(file => {
      let typeLabel = "FILE";
      let colorClass = "bg-slate-100 text-slate-600";
      if(file.type.includes("pdf")) { typeLabel = "PDF"; colorClass = "bg-red-50 text-red-600 border-red-200"; }
      else if(file.type.includes("document")) { typeLabel = "DOC"; colorClass = "bg-blue-50 text-blue-600 border-blue-200"; }
      else if(file.type.includes("presentation")) { typeLabel = "PPT"; colorClass = "bg-orange-50 text-orange-600 border-orange-200"; }

      html += `
        <a href="${file.url}" target="_blank" class="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition group">
          <div class="flex items-center">
            <span class="px-2 py-1 text-[10px] font-bold border rounded mr-4 ${colorClass}">${typeLabel}</span>
            <span class="text-sm font-semibold text-slate-700 group-hover:text-blue-700 transition">${file.name}</span>
          </div>
          <svg class="w-4 h-4 text-slate-400 group-hover:text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
        </a>
      `;
    });
    container.innerHTML = html;
  }

  function buatCatatanBaru() {
    document.getElementById('input-judul-catatan').value = '';
    document.getElementById('modal-catatan').classList.remove('hidden-view');
    setTimeout(() => document.getElementById('input-judul-catatan').focus(), 100);
  }

  function tutupModal() {
    document.getElementById('modal-catatan').classList.add('hidden-view');
  }

  function prosesBuatCatatan() {
    const docTitle = document.getElementById('input-judul-catatan').value.trim();
    if (!docTitle) { alert("Judul catatan tidak boleh kosong!"); return; }

    const btn = document.getElementById('btn-submit-catatan');
    btn.disabled = true;
    btn.innerHTML = 'Membuat...';
    
    google.script.run
      .withSuccessHandler(function(url) {
        tutupModal();
        btn.disabled = false;
        btn.innerHTML = 'Buat Dokumen';
        window.open(url, '_blank');
        document.getElementById('file-container').innerHTML = '<div class="text-sm text-slate-500 animate-pulse mt-4">Memperbarui daftar file...</div>';
        google.script.run.withSuccessHandler(renderFiles).getFolderFiles(currentFolderId);
      })
      .withFailureHandler(function(err) {
        alert("Gagal membuat catatan: " + err.message);
        tutupModal();
        btn.disabled = false;
        btn.innerHTML = 'Buat Dokumen';
      })
      .createNewDoc(currentFolderId, currentMatkulName + " - " + docTitle);
  }

  function prosesUpload(event) {
    event.preventDefault();

    const form = document.getElementById('form-upload');
    const fileInput = document.getElementById('input-file-tugas');
    const linkInput = document.getElementById('input-link-tugas');
    const file = fileInput.files[0];
    const link = linkInput.value.trim();
    const statusEl = document.getElementById('upload-status'); 

    if (!file && !link) {
       statusEl.textContent = "⚠️ Harap unggah file fisik ATAU masukkan Link Drive!";
       statusEl.className = "text-xs font-bold mt-3 text-red-600 block"; return; 
    }
    if (file && link !== "") {
       statusEl.textContent = "⚠️ Pilih salah satu! Jangan isi file dan link bersamaan.";
       statusEl.className = "text-xs font-bold mt-3 text-red-600 block"; return; 
    }
    if (file && file.size > 50 * 1024 * 1024) {
       statusEl.textContent = "⚠️ Ukuran file melebihi 50MB!";
       statusEl.className = "text-xs font-bold mt-3 text-red-600 block";
       fileInput.value = ""; return; 
    }

    const btn = document.getElementById('btn-upload');
    
    // PEMBUNGKUSAN DATA MURNI (Mencegah "Failed to fetch")
    const formObject = {
      folderId: document.getElementById('hidden-folder-id').value,
      idMatkul: document.getElementById('hidden-matkul-id').value,
      namaItem: form.namaItem.value,
      kategori: form.kategori.value,
      deadline: form.deadline.value,
      linkDrive: link,
      idUser: currentUserId,
      semesterAktif: semesterAktif
    };

    btn.disabled = true; btn.innerHTML = 'Mengunggah...';
    btn.classList.replace('bg-slate-800', 'bg-slate-400');
    statusEl.textContent = 'Memproses unggahan ke Google Drive...';
    statusEl.className = 'text-xs font-medium mt-3 text-blue-600 block animate-pulse';
    statusEl.classList.remove('hidden');
    
    // Jika ada file, kita harus membaca kontennya sebagai Base64 sebelum dikirim
    if (file) {
      const reader = new FileReader();
      reader.onload = function(e) {
        formObject.fileData = e.target.result; // Data base64
        formObject.fileName = file.name;
        formObject.fileMimeType = file.type;
        kirimDataUpload(formObject, btn, statusEl, form);
      };
      reader.readAsDataURL(file);
    } else {
      // Jika tidak ada file (hanya link), langsung kirim
      kirimDataUpload(formObject, btn, statusEl, form);
    }
  }

  // Fungsi helper untuk mengirim
  function kirimDataUpload(formObject, btn, statusEl, form) {
    google.script.run
      .withSuccessHandler(function(res) {
        btn.disabled = false; btn.innerHTML = 'Unggah File';
        btn.classList.replace('bg-slate-400', 'bg-slate-800');
        statusEl.textContent = '✓ ' + res;
        statusEl.className = 'text-xs font-bold mt-3 text-emerald-600 block';
        form.reset();
        document.getElementById('file-container').innerHTML = '<div class="text-sm text-slate-500 animate-pulse mt-4">Memperbarui daftar file...</div>';
        google.script.run.withSuccessHandler(renderFiles).getFolderFiles(currentFolderId);
      })
      .withFailureHandler(function(err) {
        btn.disabled = false; btn.innerHTML = 'Unggah File';
        btn.classList.replace('bg-slate-400', 'bg-slate-800');
        statusEl.textContent = '✗ Gagal: ' + err.message;
        statusEl.className = 'text-xs font-bold mt-3 text-red-600 block';
      })
      .uploadTaskFile(formObject); 
  }
  // ==========================================
  // FUNGSI MODAL TUGAS (TAMBAH, EDIT, HAPUS)
  // ==========================================
  
  function bukaModalTugas() {
    document.getElementById('judul-modal-tugas').textContent = "Tambah Tugas Baru";
    document.getElementById('form-tugas-id').value = "";
    document.getElementById('form-tugas-nama').value = "";
    document.getElementById('form-tugas-deadline').value = "";
    
    const selectEl = document.getElementById('form-tugas-matkul');
    selectEl.innerHTML = '<option value="">-- Umum / Tanpa Matkul --</option>';
    dataMatkulGlobal.forEach(row => {
      if(row[1]) selectEl.innerHTML += `<option value="${row[1]}">${row[1]} - ${row[2]}</option>`;
    });

    document.getElementById('modal-form-tugas').classList.remove('hidden-view');
  }

  function bukaModalEditTugas(idTugas, namaMatkul, namaTugas, deadline) {
    document.getElementById('judul-modal-tugas').textContent = "Edit Tugas";
    document.getElementById('form-tugas-id').value = idTugas;
    document.getElementById('form-tugas-nama').value = namaTugas;
    
    let tgl = "";
    if (deadline && deadline !== "Tanpa Tenggat") {
       tgl = deadline.split('T')[0];
    }
    document.getElementById('form-tugas-deadline').value = tgl;
    
    const selectEl = document.getElementById('form-tugas-matkul');
    selectEl.innerHTML = '<option value="">-- Umum / Tanpa Matkul --</option>';
    let matchedId = "";
    dataMatkulGlobal.forEach(row => {
      if(row[1]) {
         selectEl.innerHTML += `<option value="${row[1]}">${row[1]} - ${row[2]}</option>`;
         if (row[2] === namaMatkul) matchedId = row[1];
      }
    });
    selectEl.value = matchedId;

    document.getElementById('modal-form-tugas').classList.remove('hidden-view');
  }

  function konfirmasiHapusTugas(idTugas, namaTugas) {
    tempTugasIdHapus = idTugas;
    document.getElementById('teks-konfirmasi-hapus-tugas').innerHTML = `Yakin ingin menghapus tugas <b class="text-slate-700 dark:text-slate-200">${namaTugas}</b> secara permanen?`;
    document.getElementById('modal-konfirmasi-hapus-tugas').classList.remove('hidden-view');
  }

  function refreshTasks() {
    const loadingHtml = '<div class="text-center text-sm font-medium text-slate-400 py-6 animate-pulse">Memuat...</div>';
    document.getElementById('todo-container').innerHTML = loadingHtml;
    document.getElementById('progress-container').innerHTML = loadingHtml;
    document.getElementById('done-container').innerHTML = loadingHtml;
    
    google.script.run
      .withSuccessHandler(renderTasks)
      .withFailureHandler(err => alert("Gagal memuat tugas: " + err.message))
      .getTaskData(semesterAktif, currentUserId);
  }

  function getDeadlineBadge(deadlineStr) {
    if (!deadlineStr) return '';
    const today = new Date();
    today.setHours(0,0,0,0);
    const dl = new Date(deadlineStr);
    dl.setHours(0,0,0,0);
    const diffDays = Math.ceil((dl - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return `<span class="bg-red-100 text-red-700 px-2 py-0.5 rounded text-[10px] font-bold">Terlewat</span>`;
    if (diffDays === 0) return `<span class="bg-orange-100 text-orange-700 px-2 py-0.5 rounded text-[10px] font-bold">Hari ini!</span>`;
    if (diffDays <= 3) return `<span class="bg-amber-100 text-amber-700 px-2 py-0.5 rounded text-[10px] font-bold">H-${diffDays}</span>`;
    return `<span class="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold">H-${diffDays}</span>`;
  }

  function renderTasks(tasks) {
    let todoHtml = '', progHtml = '', doneHtml = '';
    let countTodo = 0, countProg = 0, countDone = 0;

    tasks.forEach(t => {
      const dateStr = t.deadline ? new Date(t.deadline).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'}) : 'Tanpa Tenggat';
      const badge = getDeadlineBadge(t.deadline);
      let actionBtn = '';
      if (t.status === 'To-Do') {
        actionBtn = `<button onclick="moveTask('${t.id}', 'In Progress', this)" class="w-full mt-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg transition shadow-sm border border-blue-100">Mulai Kerjakan ▶</button>`;
      } else if (t.status === 'In Progress') {
        actionBtn = `<button onclick="moveTask('${t.id}', 'Selesai', this)" class="w-full mt-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg transition shadow-sm border border-emerald-100">Tandai Selesai ✔</button>`;
      } 
      const card = `
        <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-600 transition duration-200 group relative">
          <div class="flex justify-between items-start mb-3">
            <span class="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded uppercase tracking-wider">${t.matkul}</span>
            <div class="flex items-center space-x-1">
              ${t.status !== 'Selesai' ? badge : ''}
              <button onclick="bukaModalEditTugas('${t.id}', '${t.matkul}', '${t.nama}', '${t.deadline}')" class="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 p-1 rounded transition" title="Edit Tugas">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
              </button>
              <button onclick="konfirmasiHapusTugas('${t.id}', '${t.nama}')" class="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-1 rounded transition" title="Hapus Tugas">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </button>
            </div>
          </div>
          <h4 class="font-bold text-slate-800 dark:text-slate-100 text-sm mb-2 leading-snug">${t.nama}</h4>
          <div class="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60">
            <div class="flex items-center text-xs text-slate-500 dark:text-slate-400 font-medium">
              <svg class="w-4 h-4 mr-1.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
              ${dateStr}
            </div>
            ${t.url ? `<a href="\${t.url}" target="_blank" title="Buka File" class="text-blue-500 hover:text-blue-700 bg-blue-50 dark:bg-blue-900/30 p-1.5 rounded-md transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg></a>` : ''}
          </div>
          ${actionBtn}
        </div>
      `;
      if (t.status === 'To-Do') { todoHtml += card; countTodo++; }
      else if (t.status === 'In Progress') { progHtml += card; countProg++; }
      else if (t.status === 'Selesai') { doneHtml += card; countDone++; }
    });

    const emptyState = '<div class="text-center text-sm font-medium text-slate-400 py-6 border border-dashed border-slate-300 rounded-xl bg-slate-50">Tidak ada tugas</div>';
    document.getElementById('todo-container').innerHTML = todoHtml || emptyState;
    document.getElementById('progress-container').innerHTML = progHtml || emptyState;
    document.getElementById('done-container').innerHTML = doneHtml || emptyState;
    document.getElementById('count-todo').textContent = countTodo;
    document.getElementById('count-progress').textContent = countProg;
    document.getElementById('count-done').textContent = countDone;
  }

  function moveTask(taskId, newStatus, btnElement) {
    btnElement.disabled = true;
    btnElement.innerText = "Memproses...";
    btnElement.classList.add('opacity-50', 'cursor-not-allowed');
    google.script.run
      .withSuccessHandler(function(res) { refreshTasks(); })
      .withFailureHandler(function(err) {
        alert("Gagal memindah tugas: " + err.message);
        btnElement.disabled = false;
        btnElement.innerText = "Coba Lagi";
        btnElement.classList.remove('opacity-50', 'cursor-not-allowed');
      })
      .updateTaskStatus(taskId, newStatus, currentUserId);
  }

  function loadDashboardExtras() {
    google.script.run
      .withSuccessHandler(renderDashboardExtras)
      .getDashboardExtras(semesterAktif, currentUserId);
  }

  function renderDashboardExtras(data) {
    document.getElementById('teks-hari-ini').textContent = data.hariIni;
    
    const jadwalContainer = document.getElementById('jadwal-hari-ini-container');
    if (data.todaySchedule.length === 0) {
      jadwalContainer.innerHTML = '<div class="text-sm font-medium text-slate-500 dark:text-slate-400 py-4 bg-slate-50 dark:bg-slate-700/30 rounded-xl text-center border border-dashed border-slate-200 dark:border-slate-700">Tidak ada jadwal mata kuliah hari ini. Waktunya nugas atau istirahat! ☕</div>';
    } else {
      let jadwalHtml = '';
      data.todaySchedule.forEach(j => {
        jadwalHtml += `
          <div class="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/30 border border-slate-100 dark:border-slate-700/50 rounded-xl hover:border-blue-200 dark:hover:border-blue-500/50 transition group">
            <div class="flex items-start gap-4">
              <div class="w-1.5 h-10 bg-blue-500 rounded-full mt-0.5"></div>
              <div>
                <h4 class="text-sm font-bold text-slate-800 dark:text-slate-200">${j.matkul}</h4>
                <div class="flex items-center gap-4 mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span class="flex items-center text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded"><svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>${j.waktu}</span>
                  <span class="flex items-center"><svg class="w-3.5 h-3.5 mr-1 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path></svg>${j.ruangan}</span>
                </div>
              </div>
            </div>
          </div>
        `;
      });
      jadwalContainer.innerHTML = jadwalHtml;
    }

    const radarContainer = document.getElementById('radar-tugas-container');
    if (data.urgentTasks.length === 0) {
      radarContainer.innerHTML = '<div class="text-sm font-medium text-slate-400 py-4 bg-slate-700/30 rounded-xl text-center border border-dashed border-slate-600/50">Aman! Tidak ada tugas mendesak. 🎉</div>';
    } else {
      let radarHtml = '';
      data.urgentTasks.forEach(t => {
        let badgeStyle = t.sisaHari < 0 ? "bg-red-500/20 text-red-200" : (t.sisaHari === 0 ? "bg-orange-500/20 text-orange-200" : "bg-white/10 text-slate-200");
        let textHari = t.sisaHari < 0 ? "Terlewat" : (t.sisaHari === 0 ? "Hari ini" : `H-${t.sisaHari}`);
        radarHtml += `
          <div class="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg border border-slate-600/50 hover:bg-slate-700 transition">
            <div class="truncate pr-3">
              <div class="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-0.5">${t.matkul}</div>
              <div class="text-sm font-semibold truncate text-slate-200">${t.nama}</div>
            </div>
            <span class="text-[10px] px-2 py-1 rounded font-bold whitespace-nowrap ${badgeStyle}">${textHari}</span>
          </div>
        `;
      });
      radarContainer.innerHTML = radarHtml;
    }

    document.getElementById('stat-tugas-aktif').textContent = data.tugasAktif;
    document.getElementById('stat-tugas-selesai').textContent = data.tugasSelesai;
    document.getElementById('stat-tugas-aktif').classList.remove('animate-pulse');
    document.getElementById('stat-tugas-selesai').classList.remove('animate-pulse');

    const eventContainer = document.getElementById('radar-event-container');
    if (data.urgentEvents && data.urgentEvents.length === 0) {
      eventContainer.innerHTML = '<div class="text-sm font-medium text-slate-400 py-4 bg-slate-50 dark:bg-slate-700/30 rounded-xl text-center border border-dashed border-slate-200 dark:border-slate-700">Tidak ada agenda terdekat.</div>';
    } else if (data.urgentEvents) {
      let eventHtml = '';
      data.urgentEvents.forEach(e => {
        let textHari = e.sisaHari === 0 ? "Hari ini!" : `H-${e.sisaHari}`;
        let badgeStyle = e.sisaHari === 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300";
        eventHtml += `
          <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/30 rounded-lg border border-slate-100 dark:border-slate-700/50 hover:border-emerald-200 dark:hover:border-emerald-500/50 transition">
            <div class="truncate pr-3">
              <div class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold mb-0.5">${e.kategori}</div>
              <div class="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">${e.nama}</div>
            </div>
            <span class="text-[10px] px-2 py-1 rounded font-bold whitespace-nowrap ${badgeStyle}">${textHari}</span>
          </div>
        `;
      });
      eventContainer.innerHTML = eventHtml;
    }
    updateAcademicBurnoutMeter(data);
  }

  function bukaModalJadwal(id, matkul, waktu, ruangan) {
    document.getElementById('edit-id-matkul').value = id;
    document.getElementById('teks-edit-matkul').textContent = matkul;
    document.getElementById('edit-waktu').value = waktu;
    document.getElementById('edit-ruangan').value = ruangan;
    document.getElementById('modal-edit-jadwal').classList.remove('hidden-view');
  }

  function tutupModalJadwal() {
    document.getElementById('modal-edit-jadwal').classList.add('hidden-view');
  }

  function prosesEditJadwal() {
    const id = document.getElementById('edit-id-matkul').value;
    const waktu = document.getElementById('edit-waktu').value;
    const ruangan = document.getElementById('edit-ruangan').value;
    const btn = document.getElementById('btn-submit-jadwal');

    btn.disabled = true;
    btn.innerText = "Menyimpan...";

    google.script.run
      .withSuccessHandler(function(res) {
        tutupModalJadwal();
        btn.disabled = false;
        btn.innerText = "Simpan Jadwal";
        document.getElementById('jadwal-hari-ini-container').innerHTML = '<div class="animate-pulse text-sm text-slate-400 font-medium">Memperbarui jadwal...</div>';
        loadDashboardExtras();
        google.script.run.withSuccessHandler(renderMatkul).getMatkulData(semesterAktif, currentUserId);
      })
      .withFailureHandler(function(err) {
        alert("Gagal mengupdate jadwal: " + err.message);
        btn.disabled = false;
        btn.innerText = "Simpan Jadwal";
      })
      .updateJadwalMatkul(id, waktu, ruangan, currentUserId);
  }

  function renderJadwalHarian(hariDipilih) {
    document.querySelectorAll('.tab-hari').forEach(tab => {
      tab.classList.remove('bg-blue-50', 'text-blue-700', 'border-b-2', 'border-blue-600', 'font-bold');
      tab.classList.add('text-slate-500', 'font-semibold');
    });
    
    const tabAktif = document.getElementById('tab-' + hariDipilih);
    if(tabAktif) {
      tabAktif.classList.remove('text-slate-500', 'font-semibold');
      tabAktif.classList.add('bg-blue-50', 'text-blue-700', 'border-b-2', 'border-blue-600', 'font-bold');
    }

    const container = document.getElementById('jadwal-full-container');
    let html = '';
    
    const ambilMenitMulai = (teksJadwal) => {
  const m = String(teksJadwal || '').match(/(\d{1,2})[:.](\d{2})/);
  return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : 9999;
};

const jadwalHariTerurut = dataMatkulGlobal
  .filter(row => row[1] && row[4] && row[4].toString().toLowerCase().includes(hariDipilih.toLowerCase()))
  .sort((a, b) => ambilMenitMulai(a[4]) - ambilMenitMulai(b[4]));

jadwalHariTerurut.forEach(row => {
  let idMatkul = row[1];
  let namaMatkul = row[2];
  let jadwal = row[4].toString();
  let ruangan = rapikanTeksRuangan_(row[8]);

  html += `
    <div class="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between group">
      <div>
        <div class="flex justify-between items-start mb-2">
          <span class="px-2 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-[10px] font-bold rounded uppercase tracking-wider">${idMatkul}</span>
          <div class="flex space-x-1">
            <button onclick="bukaModalJadwal('${idMatkul}', '${namaMatkul}', '${jadwal}', '${ruangan}')" class="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 p-1.5 rounded transition" title="Edit Jadwal">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
            </button>
            <button onclick="prosesHapusJadwal('${idMatkul}', '${namaMatkul}', this)" class="text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-red-100 dark:hover:bg-red-900/50 p-1.5 rounded transition" title="Hapus Jadwal">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </div>
        </div>
        <h3 class="text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight mb-4">${namaMatkul}</h3>
      </div>
      <div class="space-y-2 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
        <div class="flex items-center text-sm text-slate-600 dark:text-slate-400 font-medium">
          <svg class="w-4 h-4 mr-2 text-blue-500 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          ${jadwal}
        </div>
        <div class="flex items-center text-sm text-slate-600 dark:text-slate-400 font-medium">
          <svg class="w-4 h-4 mr-2 text-orange-500 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path></svg>
          ${ruangan}
        </div>
      </div>
    </div>
  `;
});

    if (html === '') {
      html = `<div class="col-span-1 md:col-span-2 text-center text-sm font-medium text-slate-400 py-12 bg-slate-50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">Tidak ada kelas di hari ${hariDipilih}.</div>`;
    }
    container.innerHTML = html;
  } 

  function bukaModalTambahJadwal() {
    const selectEl = document.getElementById('tambah-id-matkul');
    selectEl.innerHTML = '<option value="">-- Pilih Mata Kuliah --</option>';
    
    dataMatkulGlobal.forEach(row => {
      if(row[1]) { 
         selectEl.innerHTML += `<option value="${row[1]}">${row[1]} - ${row[2]}</option>`;
      }
    });
    
    document.getElementById('tambah-jadwal-hari').value = '';
    document.getElementById('tambah-jadwal-mulai').value = '';
    document.getElementById('tambah-jadwal-selesai').value = '';
    document.getElementById('tambah-ruangan').value = '';
    document.getElementById('modal-tambah-jadwal').classList.remove('hidden-view');
  }

  function prosesTambahJadwal() {
    const id = document.getElementById('tambah-id-matkul').value;
    const hari = document.getElementById('tambah-jadwal-hari').value;
    const jamMulai = document.getElementById('tambah-jadwal-mulai').value;
    const jamSelesai = document.getElementById('tambah-jadwal-selesai').value;
    const ruangan = document.getElementById('tambah-ruangan').value.trim();
    const btn = document.getElementById('btn-submit-tambah-jadwal');

    if(!id || !hari || !jamMulai) {
      alert("Mata Kuliah, Hari, dan Jam Mulai wajib diisi!");
      return;
    }

    let teksWaktu = hari + " " + jamMulai;
    if (jamSelesai) teksWaktu += " - " + jamSelesai;

    btn.disabled = true;
    btn.innerText = "Menyimpan...";

    google.script.run
      .withSuccessHandler(function(res) {
        document.getElementById('modal-tambah-jadwal').classList.add('hidden-view');
        btn.disabled = false;
        btn.innerText = "Simpan Jadwal";
        
        document.getElementById('jadwal-full-container').innerHTML = '<div class="col-span-full text-center py-12 animate-pulse text-sm text-slate-400">Memperbarui jadwal...</div>';
        loadDashboardExtras(); 
        google.script.run.withSuccessHandler(function(data) {
          renderMatkul(data);
          let hariAktifTab = "Senin";
          const activeTab = document.querySelector('.tab-hari.bg-blue-50, .tab-hari.dark\\:bg-blue-900\\/30');
          if (activeTab) hariAktifTab = activeTab.id.replace('tab-', '');
          renderJadwalHarian(hariAktifTab);
        }).getMatkulData(semesterAktif, currentUserId);
      })
      .withFailureHandler(function(err) {
        alert("Gagal menambah jadwal: " + err.message);
        btn.disabled = false;
        btn.innerText = "Simpan Jadwal";
      })
      .updateJadwalMatkul(id, teksWaktu, ruangan, currentUserId);
  }

  function prosesHapusJadwal(idMatkul, namaMatkul, btn) {
    tempHapusIdMatkul = idMatkul;
    tempHapusBtnElement = btn;
    document.getElementById('teks-konfirmasi-hapus').innerHTML = `Yakin ingin menghapus jadwal untuk mata kuliah <b class="text-slate-700 dark:text-slate-200">${namaMatkul}</b>?<br><br><span class="text-xs">(Data folder dan tugas tidak terhapus)</span>`;
    document.getElementById('modal-konfirmasi-hapus').classList.remove('hidden-view');
  }

  function tutupModalKonfirmasiHapus() {
    document.getElementById('modal-konfirmasi-hapus').classList.add('hidden-view');
    tempHapusIdMatkul = "";
    tempHapusBtnElement = null;
  }

  function eksekusiHapusJadwal() {
    const btnModal = document.getElementById('btn-eksekusi-hapus');
    btnModal.disabled = true;
    btnModal.innerHTML = '<span class="animate-pulse">Menghapus...</span>';
    
    if(tempHapusBtnElement) {
       tempHapusBtnElement.innerHTML = '<span class="animate-pulse">...</span>';
       tempHapusBtnElement.disabled = true;
    }

    google.script.run
      .withSuccessHandler(function(res) {
        tutupModalKonfirmasiHapus();
        btnModal.disabled = false;
        btnModal.innerHTML = 'Ya, Hapus';
        
        document.getElementById('jadwal-full-container').innerHTML = '<div class="col-span-full text-center py-12 animate-pulse text-sm text-slate-400">Memperbarui jadwal...</div>';
        loadDashboardExtras(); 
        google.script.run.withSuccessHandler(function(data) {
          renderMatkul(data);
          let hari = "Senin";
          const activeTab = document.querySelector('.tab-hari.bg-blue-50, .tab-hari.dark\\:bg-blue-900\\/30');
          if (activeTab) hari = activeTab.id.replace('tab-', '');
          renderJadwalHarian(hari);
        }).getMatkulData(semesterAktif, currentUserId);
      })
      .withFailureHandler(function(err) {
        alert("Gagal menghapus jadwal: " + err.message);
        tutupModalKonfirmasiHapus();
        btnModal.disabled = false;
        btnModal.innerHTML = 'Ya, Hapus';
      })
      .hapusJadwal(tempHapusIdMatkul, currentUserId);
  }

  function loadEvents() {
    const container = document.getElementById('event-container');
    container.innerHTML = '<div class="col-span-full text-center text-sm font-medium text-slate-400 py-12 bg-slate-50 border border-dashed border-slate-300 rounded-xl animate-pulse">Memuat data kegiatan...</div>';
    
    google.script.run
      .withSuccessHandler(renderEvents)
      .withFailureHandler(err => {
         container.innerHTML = `<div class="col-span-full text-center text-sm font-medium text-red-500 py-12 bg-red-50 border border-dashed border-red-200 rounded-xl">Gagal memuat: ${err.message}</div>`;
      })
      .getEventData(currentUserId);
  }

  function prosesUploadEvent(event) {
  event.preventDefault();
  const form = document.getElementById('form-event');
  const btn = document.getElementById('btn-submit-event');
  const statusEl = document.getElementById('event-upload-status');
  const file = form.filePamflet.files[0];

  const payloadEvent = {
    idUser: currentUserId,
    namaEvent: form.namaEvent.value,
    kategori: form.kategori.value,
    tanggal: form.tanggal.value,
    tanggalSelesai: form.tanggalSelesai.value,
    waktuTempat: form.waktuTempat.value,
    linkDaftar: form.linkDaftar.value
  };

  btn.disabled = true; btn.innerHTML = 'Menyimpan...';
  statusEl.classList.remove('hidden');
  statusEl.textContent = 'Memproses unggahan ke Drive pribadi Anda...';
  statusEl.className = 'text-xs font-medium text-blue-600 block animate-pulse';

  const kirim = () => {
    google.script.run
      .withSuccessHandler(function(res) {
        btn.disabled = false; btn.innerHTML = 'Simpan & Unggah';
        statusEl.textContent = '✓ ' + res;
        statusEl.className = 'text-xs font-medium text-green-600 block';
        form.reset(); loadEvents();
      })
      .withFailureHandler(function(err) {
        btn.disabled = false; btn.innerHTML = 'Simpan & Unggah';
        statusEl.textContent = '✗ Gagal: ' + err.message;
        statusEl.className = 'text-xs font-medium text-red-600 block';
      })
      .uploadEvent(payloadEvent);
  };

  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      payloadEvent.fileData = e.target.result;
      payloadEvent.fileName = file.name;
      payloadEvent.fileMimeType = file.type;
      kirim();
    };
    reader.readAsDataURL(file);
  } else {
    kirim();
  }
}

  function prosesSimpanTugas() {
    const idMatkul = document.getElementById('form-tugas-matkul').value;
    const namaTugas = document.getElementById('form-tugas-nama').value.trim();
    const deadline = document.getElementById('form-tugas-deadline').value;
    const btn = document.getElementById('btn-submit-tugas');
    const idTugas = document.getElementById('form-tugas-id').value; 

    if(!namaTugas) { alert("Nama tugas wajib diisi!"); return; }

    btn.disabled = true;
    btn.innerText = "Menyimpan...";

    if (idTugas === "") { 
      google.script.run
        .withSuccessHandler(function(res) {
          document.getElementById('modal-form-tugas').classList.add('hidden-view');
          btn.disabled = false;
          btn.innerText = "Simpan Tugas";
          refreshTasks();
        })
        .withFailureHandler(function(err) {
          alert("Gagal: " + err.message);
          btn.disabled = false;
          btn.innerText = "Simpan Tugas";
        })
        .tambahTugasManual(idMatkul, namaTugas, deadline, semesterAktif, currentUserId); 
    } else { 
      google.script.run
        .withSuccessHandler(function(res) {
          document.getElementById('modal-form-tugas').classList.add('hidden-view');
          btn.disabled = false;
          btn.innerText = "Simpan Tugas";
          refreshTasks();
        })
        .withFailureHandler(function(err) {
          alert("Gagal: " + err.message);
          btn.disabled = false;
          btn.innerText = "Simpan Tugas";
        })
        .editTugas(idTugas, idMatkul, namaTugas, deadline, currentUserId); 
    }
  }

  let tempTugasIdHapus = ""; 
  function eksekusiHapusTugas() {
    const btn = document.getElementById('btn-eksekusi-hapus-tugas');
    btn.disabled = true;
    btn.innerText = "Menghapus...";

    google.script.run
      .withSuccessHandler(function() {
        document.getElementById('modal-konfirmasi-hapus-tugas').classList.add('hidden-view');
        btn.disabled = false;
        btn.innerText = "Ya, Hapus";
        refreshTasks();
      })
      .withFailureHandler(function(err) {
        alert("Gagal: " + err.message);
        btn.disabled = false;
        btn.innerText = "Ya, Hapus";
      })
      .hapusTugas(tempTugasIdHapus, currentUserId); 
  }

  function renderEvents(events) {
    dataEventsGlobal = events;
    filterEvents('Semua');
  }

  function filterEvents(kategoriTab) {
    document.querySelectorAll('.tab-event').forEach(tab => {
      tab.classList.remove('bg-emerald-50', 'text-emerald-700', 'border-b-2', 'border-emerald-600', 'font-bold', 'dark:bg-emerald-900/30', 'dark:text-emerald-400');
      tab.classList.add('text-slate-500', 'font-semibold', 'dark:text-slate-400');
    });
    
    const tabAktif = document.getElementById('tab-event-' + kategoriTab);
    if (tabAktif) {
      tabAktif.classList.remove('text-slate-500', 'font-semibold', 'dark:text-slate-400');
      tabAktif.classList.add('bg-emerald-50', 'text-emerald-700', 'border-b-2', 'border-emerald-600', 'font-bold', 'dark:bg-emerald-900/30', 'dark:text-emerald-400');
    }

    let filteredData = dataEventsGlobal;
    if (kategoriTab !== 'Semua') {
      filteredData = dataEventsGlobal.filter(ev => ev.status === kategoriTab);
    }
    renderGaleri(filteredData);
  }

  function renderGaleri(eventsToRender) {
    const container = document.getElementById('event-container');
    if (eventsToRender.length === 0) {
      container.innerHTML = '<div class="col-span-full text-center text-sm font-medium text-slate-400 dark:text-slate-500 py-12 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">Belum ada kegiatan di tab ini.</div>';
      return;
    }

    let html = '';
    eventsToRender.forEach(ev => {
      let dateStr = ev.tanggal ? new Date(ev.tanggal).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'}) : '-';
      if (ev.tanggalSelesai) {
        let dateEndStr = new Date(ev.tanggalSelesai).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
        dateStr = `${dateStr} - ${dateEndStr}`;
      }
      
      let colorCat = 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      if (ev.kategori === 'Lomba') colorCat = 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      if (ev.kategori === 'Organisasi') colorCat = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      
      let statusStyle = (ev.status === 'Selesai' || ev.status === 'Selesai / Arsip') ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400';

      const fallbackStr = `<div class="flex flex-col items-center text-slate-400"><svg class="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg><span class="text-xs font-bold">Lihat PDF</span></div>`;
      const fallbackEncoded = encodeURIComponent(fallbackStr);

      html += `
        <div class="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-600 transition duration-300 group flex flex-col h-full relative">
          
          <div class="h-48 bg-slate-100 dark:bg-slate-900 overflow-hidden relative border-b border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer" onclick="bukaModalPamflet('${ev.urlPamflet}')" title="Klik untuk lihat preview">
            <div class="absolute top-3 right-3 flex space-x-2 z-20">
              <button onclick="bukaModalEditEvent('${ev.id}'); event.stopPropagation();" class="bg-amber-500 hover:bg-amber-600 text-white p-2 rounded-lg shadow-sm transition" title="Edit Event">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
              </button>
              <button onclick="hapusEvent('${ev.id}', this); event.stopPropagation();" class="bg-red-500 hover:bg-red-600 text-white p-2 rounded-lg shadow-sm transition" title="Hapus Event">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </button>
            </div>

            <img src="${ev.urlPamflet}" onerror="this.outerHTML=decodeURIComponent('${fallbackEncoded}')" class="w-full h-full object-cover group-hover:scale-105 transition duration-500 relative z-10">
            
            <div class="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/30 transition duration-300 flex items-center justify-center z-10">
              <span class="opacity-0 group-hover:opacity-100 bg-slate-900/70 text-white text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-sm transition duration-300 flex items-center scale-95 group-hover:scale-100">
                <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                Preview Dokumen
              </span>
            </div>
          </div>
          
          <div class="p-5 flex flex-col flex-grow">
            <div class="flex items-center justify-between mb-3">
              <span class="px-2.5 py-1 text-[10px] font-bold rounded-md ${colorCat}">${ev.kategori}</span>
              <span class="text-[10px] font-bold ${statusStyle} uppercase tracking-wider">${ev.status}</span>
            </div>
            <h4 class="font-bold text-slate-800 dark:text-slate-100 text-sm leading-snug mb-4">${ev.nama}</h4>
            
            <div class="mt-auto space-y-2 text-xs text-slate-600 dark:text-slate-400 font-medium bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
              <div class="flex items-start">
                <svg class="w-3.5 h-3.5 mr-2 text-blue-500 dark:text-blue-400 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                ${dateStr}
              </div>
              <div class="flex items-start">
                <svg class="w-3.5 h-3.5 mr-2 text-orange-500 dark:text-orange-400 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path></svg>
                <span class="line-clamp-2">${ev.waktuTempat}</span>
              </div>
            </div>
            
            <div class="mt-4 flex gap-2">
              ${ev.linkDaftar ? `<a href="${ev.linkDaftar}" target="_blank" class="flex-1 flex items-center justify-center py-2 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[11px] font-bold rounded-lg transition border border-blue-200 dark:border-blue-800"><svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>Link</a>` : ''}
              
              ${(ev.status === 'Akan Datang') ? `<button onclick="ubahStatusEvent('${ev.id}', 'Berlangsung', this)" class="flex-1 flex items-center justify-center py-2 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-800/50 text-blue-700 dark:text-blue-400 text-[11px] font-bold rounded-lg transition border border-blue-200 dark:border-blue-800/50">▶ Mulai Berlangsung</button>` : ''}
              
              ${(ev.status === 'Berlangsung') ? `<button onclick="ubahStatusEvent('${ev.id}', 'Selesai', this)" class="flex-1 flex items-center justify-center py-2 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-800/50 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold rounded-lg transition border border-emerald-200 dark:border-emerald-800/50"><svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>Tandai Selesai</button>` : ''}
            </div>
          </div>
        </div>
      `;
    });
    
    container.innerHTML = html;
  }
  function bukaModalPamflet(url) {
  if (!url || String(url).trim() === '') {
    tampilkanToast('info', 'Dokumen atau pamflet belum tersedia untuk kegiatan ini.');
    return;
  }

  let urlPreview = String(url).trim();
  let urlTabBaru = urlPreview;

  // Ubah tautan Google Drive menjadi format /preview agar bisa tampil di dalam iframe
  const matchDrive = urlPreview.match(/(?:\/d\/|[?&]id=)([a-zA-Z0-9_-]{15,})/);
  if (matchDrive && matchDrive[1]) {
    const fileId = matchDrive[1];
    urlPreview = `https://drive.google.com/file/d/${fileId}/preview`;
    urlTabBaru = `https://drive.google.com/file/d/${fileId}/view`;
  }

  const modal = document.getElementById('modal-pamflet');
  const iframe = document.getElementById('iframe-pamflet');
  const loading = document.getElementById('loading-iframe');
  const btnTab = document.getElementById('btn-buka-tab-baru');

  if (loading) loading.style.display = 'flex';
  if (btnTab) btnTab.href = urlTabBaru;
  if (iframe) iframe.src = urlPreview;
  if (modal) modal.classList.remove('hidden-view');
}

function tutupModalPamflet() {
  const modal = document.getElementById('modal-pamflet');
  const iframe = document.getElementById('iframe-pamflet');
  if (modal) modal.classList.add('hidden-view');
  if (iframe) iframe.src = '';
}
  function bukaModalEditEvent(eventId) {
    const ev = dataEventsGlobal.find(e => e.id === eventId);
    if(!ev) return;
    
    document.getElementById('edit-event-id').value = ev.id;
    document.getElementById('edit-event-nama').value = ev.nama;
    document.getElementById('edit-event-waktutempat').value = ev.waktuTempat;
    document.getElementById('edit-event-link').value = ev.linkDaftar || "";
    
    const statusSelect = document.getElementById('edit-event-status');
    if(ev.status === "Selesai" || ev.status === "Berlangsung") {
      statusSelect.value = ev.status;
    } else {
      statusSelect.value = "Akan Datang";
    }

    document.getElementById('modal-edit-event').classList.remove('hidden-view');
  }

  function prosesSimpanEditEvent() {
    const id = document.getElementById('edit-event-id').value;
    const nama = document.getElementById('edit-event-nama').value.trim();
    const waktuTempat = document.getElementById('edit-event-waktutempat').value.trim();
    const link = document.getElementById('edit-event-link').value.trim();
    const status = document.getElementById('edit-event-status').value;
    const btn = document.getElementById('btn-submit-edit-event');

    if(!nama || !waktuTempat) { alert("Nama Event dan Waktu/Tempat wajib diisi!"); return; }

    btn.disabled = true;
    btn.innerText = "Menyimpan...";

    google.script.run
      .withSuccessHandler(res => {
        document.getElementById('modal-edit-event').classList.add('hidden-view');
        btn.disabled = false;
        btn.innerText = "Simpan Perubahan";
        loadEvents(); 
      })
      .withFailureHandler(err => {
        alert("Gagal mengupdate event: " + err.message);
        btn.disabled = false;
        btn.innerText = "Simpan Perubahan";
      })
      .editEvent(id, nama, waktuTempat, link, status, currentUserId);
  }

  function hapusEvent(id, btn) {
    tempEventIdHapus = id;
    const ev = dataEventsGlobal.find(e => e.id === id);
    let namaEv = ev ? ev.nama : "Kegiatan ini";
    
    document.getElementById('teks-konfirmasi-hapus-event').innerHTML = `Yakin ingin menghapus <b class="text-slate-700 dark:text-slate-200">${namaEv}</b> secara permanen?`;
    document.getElementById('modal-konfirmasi-hapus-event').classList.remove('hidden-view');
  }

  function eksekusiHapusEvent() {
    const btn = document.getElementById('btn-eksekusi-hapus-event');
    btn.disabled = true;
    btn.innerText = "Menghapus...";

    google.script.run
      .withSuccessHandler(function() {
        document.getElementById('modal-konfirmasi-hapus-event').classList.add('hidden-view');
        btn.disabled = false;
        btn.innerText = "Ya, Hapus";
        loadEvents();
      })
      .withFailureHandler(function(err) {
        alert("Gagal menghapus: " + err.message);
        btn.disabled = false;
        btn.innerText = "Ya, Hapus";
      })
      .deleteEvent(tempEventIdHapus, currentUserId);
  }

  function ubahStatusEvent(id, statusBaru, btn) {
    btn.disabled = true;
    btn.innerHTML = 'Memproses...';
    btn.classList.add('opacity-50');
    
    google.script.run
      .withSuccessHandler(function() { loadEvents(); }) 
      .withFailureHandler(function(err) {
        alert("Gagal memperbarui status: " + err.message);
        btn.disabled = false;
        btn.classList.remove('opacity-50');
      })
      .updateEventStatus(id, statusBaru, currentUserId); // Mengirim statusBaru ke GAS
  }

  // ==========================================
  // FUNGSI SINKRONISASI KALENDER UNIVERSAL
  // ==========================================
  function prosesSinkronKalenderUniversal(idTombol) {
    const btn = document.getElementById(idTombol);
    if (!btn) return; 

    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<svg class="w-4 h-4 md:mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg><span class="hidden md:inline">Menyinkronkan...</span>`;

    google.script.run
      .withSuccessHandler(res => {
        btn.disabled = false;
        btn.innerHTML = originalText;
        if (idTombol === 'btn-sinkron-event') {
             tampilkanToast("success", "Jadwal Tugas & Event berhasil disinkronkan ke Google Calendar.");
        } else {
             tampilkanToast("success", "Kalender Akademik Kampus berhasil disinkronkan.");
        }
      })
      .withFailureHandler(err => {
        btn.disabled = false;
        btn.innerHTML = originalText;
        tampilkanToast("error", "Gagal menyinkronkan: " + err.message);
      })
      .sinkronKeGoogleCalendar(currentUserId); 
  }
  
  function loadKalender() {
    if (dataKalenderGlobal.length === 0) {
      // PERBAIKAN: Menggunakan ID yang benar (kalender-container-aktif)
      document.getElementById('kalender-container-aktif').innerHTML = '<div class="text-sm text-slate-400 py-8 text-center animate-pulse">Memuat...</div>';
    }
    
    google.script.run
      .withSuccessHandler(renderKalender)
      .withFailureHandler(err => {
         // PERBAIKAN: Menggunakan ID yang benar untuk pesan error
         document.getElementById('kalender-container-aktif').innerHTML = `<div class="text-red-500 text-sm py-4 text-center">${err.message}</div>`;
      })
      .getKalenderData(currentUserId);
  }

  function renderKalender(data) {
    dataKalenderGlobal = data; 
    let html = '';
    let jumlahAgenda = 0;

    // 1. Ubah teks header kotak agar sesuai dengan dropdown sidebar
    const judulEl = document.getElementById('judul-kalender-aktif');
    if (judulEl) judulEl.textContent = "Agenda " + semesterAktif;

    // 2. Looping data
    data.forEach(item => {
      // FILTER KRUSIAL: Hanya render jika semester di data SAMA DENGAN semester di Sidebar
      if (item.semester === semesterAktif) {
        
        let isPenting = item.tipe.toLowerCase() === 'penting';
        let titleClass = isPenting ? 'text-sm font-bold text-red-600 dark:text-red-400' : 'text-sm font-semibold text-slate-700 dark:text-slate-200';
        let dateClass = isPenting ? 'text-[11px] font-bold text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded mt-1.5 inline-block' : 'text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/50 px-2 py-0.5 rounded mt-1.5 inline-block';

        let teksTanggal = item.tanggal;
        if (teksTanggal.includes("GMT")) {
          let d = new Date(teksTanggal);
          if (!isNaN(d)) teksTanggal = d.toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
        }

        let actionBtns = `
          <div class="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity ml-3 shrink-0">
            <button onclick="bukaModalEditKalender('${item.id}')" class="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 p-1.5 bg-slate-100 hover:bg-blue-50 rounded-lg dark:bg-slate-800 dark:hover:bg-blue-900/30 transition" title="Edit Agenda"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg></button>
            <button onclick="konfirmasiHapusKalender('${item.id}', '${item.kegiatan}')" class="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-1.5 bg-slate-100 hover:bg-red-50 rounded-lg dark:bg-slate-800 dark:hover:bg-red-900/30 transition" title="Hapus Agenda"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
          </div>
        `;

        html += `
          <div class="flex justify-between items-start border-b border-slate-100 dark:border-slate-700/50 pb-3 mb-3 last:border-0 last:pb-0 last:mb-0 group hover:bg-slate-50 dark:hover:bg-slate-700/20 p-2 -mx-2 rounded-lg transition duration-200">
            <div class="flex-1">
               <span class="${titleClass} block leading-snug">${item.kegiatan}</span>
               <span class="${dateClass}">${teksTanggal}</span>
            </div>
            ${actionBtns}
          </div>
        `;
        jumlahAgenda++;
      }
    });

    // 3. Tampilkan ke dalam 1 kontainer
    const container = document.getElementById('kalender-container-aktif');
    if (jumlahAgenda === 0) {
       container.innerHTML = `<div class="text-sm text-slate-400 italic text-center py-12 flex flex-col items-center"><svg class="w-12 h-12 mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>Belum ada agenda untuk ${semesterAktif}</div>`;
    } else {
       container.innerHTML = html;
    }
  }

  function bukaModalTambahKalender() {
    document.getElementById('judul-modal-kalender').textContent = "Tambah Agenda Kalender";
    document.getElementById('form-kalender-id').value = "";
    document.getElementById('form-kalender-kegiatan').value = "";
    document.getElementById('form-kalender-teks-tanggal').value = "";
    document.getElementById('form-kalender-tipe').value = "Biasa";
    document.getElementById('form-kalender-mulai').value = "";
    document.getElementById('form-kalender-selesai').value = "";
    document.getElementById('modal-form-kalender').classList.remove('hidden-view');
  }

  function bukaModalEditKalender(id) {
    const item = dataKalenderGlobal.find(k => k.id == id);
    if(!item) return;

    document.getElementById('judul-modal-kalender').textContent = "Edit Agenda Kalender";
    document.getElementById('form-kalender-id').value = item.id; 
    document.getElementById('form-kalender-kegiatan').value = item.kegiatan;
    document.getElementById('form-kalender-teks-tanggal').value = item.tanggal;
    document.getElementById('form-kalender-tipe').value = item.tipe;
    
    document.getElementById('form-kalender-mulai').value = item.tglMulai ? item.tglMulai.split('T')[0] : "";
    document.getElementById('form-kalender-selesai').value = item.tglSelesai ? item.tglSelesai.split('T')[0] : "";

    document.getElementById('modal-form-kalender').classList.remove('hidden-view');
  }

  function prosesSimpanKalender() {
  const id = document.getElementById('form-kalender-id').value;
  // Ambil nilai semester dari variabel global yang mengikuti Sidebar
  const semester = semesterAktif; 
  const kegiatan = document.getElementById('form-kalender-kegiatan').value.trim();
    const tglTeks = document.getElementById('form-kalender-teks-tanggal').value.trim();
    const tipe = document.getElementById('form-kalender-tipe').value;
    const tglMulai = document.getElementById('form-kalender-mulai').value;
    const tglSelesai = document.getElementById('form-kalender-selesai').value;
    const btn = document.getElementById('btn-submit-kalender');

    if(!kegiatan || !tglTeks) { alert("Nama Kegiatan dan Teks Tanggal wajib diisi!"); return; }

    btn.disabled = true;
    btn.innerText = "Menyimpan...";

    if(id === "") { 
      google.script.run
        .withSuccessHandler(res => {
          document.getElementById('modal-form-kalender').classList.add('hidden-view');
          btn.disabled = false; btn.innerText = "Simpan Agenda";
          loadKalender();
        })
        .withFailureHandler(err => { alert("Error: " + err.message); btn.disabled = false; btn.innerText = "Simpan Agenda"; })
        .simpanKalenderBaru(semester, kegiatan, tglTeks, tipe, tglMulai, tglSelesai, currentUserId);
    } else { 
      google.script.run
        .withSuccessHandler(res => {
          document.getElementById('modal-form-kalender').classList.add('hidden-view');
          btn.disabled = false; btn.innerText = "Simpan Agenda";
          loadKalender();
        })
        .withFailureHandler(err => { alert("Error: " + err.message); btn.disabled = false; btn.innerText = "Simpan Agenda"; })
        .updateKalender(id, semester, kegiatan, tglTeks, tipe, tglMulai, tglSelesai, currentUserId);
    }
  }

  function konfirmasiHapusKalender(id, kegiatan) {
    tempKalenderIdHapus = id;
    document.getElementById('teks-konfirmasi-hapus-kalender').innerHTML = `Yakin ingin menghapus <b class="text-slate-700 dark:text-slate-200">${kegiatan}</b> dari Kalender?`;
    document.getElementById('modal-konfirmasi-hapus-kalender').classList.remove('hidden-view');
  }

  function eksekusiHapusKalender() {
    const btn = document.getElementById('btn-eksekusi-hapus-kalender');
    btn.disabled = true; btn.innerText = "Menghapus...";

    google.script.run
      .withSuccessHandler(res => {
        document.getElementById('modal-konfirmasi-hapus-kalender').classList.add('hidden-view');
        btn.disabled = false; btn.innerText = "Ya, Hapus";
        loadKalender();
      })
      .withFailureHandler(err => { alert("Error: " + err.message); btn.disabled = false; btn.innerText = "Ya, Hapus"; })
      .hapusKalender(tempKalenderIdHapus, currentUserId);
  }

  function prosesSimpanProfil(e) {
  if (e) e.preventDefault();

  const pinInputEl = document.getElementById('profil-pin-baru');
  const pinBaru = pinInputEl ? pinInputEl.value.trim() : '';

  if (pinBaru && !/^\d{6}$/.test(pinBaru)) {
    tampilkanToast('error', 'PIN baru harus terdiri dari tepat 6 digit angka.');
    return;
  }

  tampilkanToast('info', 'Menyimpan data profil...');

  const payload = {
    uid: currentUserId,
    nama: document.getElementById('profil-nama').value,
    noWa: document.getElementById('profil-wa').value,
    emailPribadi: document.getElementById('profil-email').value,
    alamat: document.getElementById('profil-alamat').value,
    prodi: document.getElementById('profil-prodi').value,
    fakultas: document.getElementById('profil-fakultas').value,
    universitas: document.getElementById('profil-universitas').value,
    digestAktif: document.getElementById('profil-digest-aktif').value,
    jamDigest: document.getElementById('profil-jam-digest').value,
    quietHours: document.getElementById('profil-quiet-hours').value,
    pinBaru: pinBaru
  };

  google.script.run
    .withSuccessHandler(function(res) {
      if (res && res.sukses) {
        if (pinBaru && userAktif) {
          userAktif.pin = pinBaru;
        }
        if (pinInputEl) pinInputEl.value = '';
        tampilkanToast('success', res.pesan || 'Data profil berhasil diperbarui.');
      } else {
        tampilkanToast('error', 'Gagal menyimpan: ' + (res?.pesan || 'Terjadi kesalahan.'));
      }
    })
    .withFailureHandler(function(err) {
      tampilkanToast('error', 'Koneksi terputus: ' + err.message);
    })
    .simpanProfilData(payload);
}
  // ==========================================
// MODUL ASISTEN BELAJAR & PEMECAH TUGAS AI
// ==========================================
function loadTutor() {
  const selectMatkul = document.getElementById('ai-pilih-matkul');
  if (!selectMatkul) return;

  const pilihanSebelumnya = selectMatkul.value;
  selectMatkul.innerHTML = '<option value="">-- Umum / Semua Mata Kuliah --</option>';

  dataMatkulGlobal.forEach(row => {
    if (row[1] && row[2]) {
      const opt = document.createElement('option');
      opt.value = row[2];
      opt.textContent = `${row[1]} - ${row[2]}`;
      selectMatkul.appendChild(opt);
    }
  });

  if (pilihanSebelumnya) selectMatkul.value = pilihanSebelumnya;
}

async function prosesTanyaAsistenAi() {
  const matkul = document.getElementById('ai-pilih-matkul').value;
  const mode = document.getElementById('ai-mode').value;
  const teksInput = document.getElementById('ai-teks-input').value.trim();
  const btn = document.getElementById('btn-kirim-ai');
  const hasilBox = document.getElementById('ai-hasil-box');
  const hasilTeks = document.getElementById('ai-hasil-teks');

  if (teksInput.length < 5) {
    tampilkanToast('error', 'Masukkan catatan materi atau deskripsi tugas terlebih dahulu.');
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<span class="animate-pulse">Asisten AI sedang menganalisis...</span>';

  try {
    const res = await callGatewayAPI('tanyaAsistenAi', {
      args: [mode, matkul, teksInput]
    });
    const dataRes = res.data || res;

    hasilTeks.textContent = dataRes.jawaban || 'Tidak ada respons dari AI.';
    hasilBox.classList.remove('hidden');
    hasilBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    tampilkanToast('success', 'Analisis Asisten AI selesai!');
  } catch (err) {
    tampilkanToast('error', 'Gagal memproses AI: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Proses dengan Asisten AI</span>';
  }
}

function salinHasilAi() {
  const teks = document.getElementById('ai-hasil-teks').textContent;
  if (!teks) return;
  navigator.clipboard.writeText(teks).then(() => {
    tampilkanToast('success', 'Hasil analisis berhasil disalin ke clipboard!');
  });
}

function rapikanTeksRuangan_(ruang) {
  if (!ruang) return 'Ruangan belum diatur';
  return String(ruang)
    .replace(/,\s*size:\s*\d+/gi, '')
    .replace(/\s*\[[^\]]+\]\s*/g, '')
    .trim();
}
  function renderTutor(data) {
    const container = document.getElementById('tutor-container');
    
    if (!data || data.length === 0) {
      container.innerHTML = '<div class="col-span-full text-center text-sm font-medium text-slate-400 py-12 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">Belum ada link NotebookLM untuk semester ini. <br>Silakan tambahkan data di sheet TUTOR_AI.</div>';
      return;
    }

    let html = '';
    data.forEach(item => {
      html += `
        <div class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:border-purple-300 dark:hover:border-purple-600 transition group relative overflow-hidden flex flex-col items-center text-center">
          
          <div class="absolute inset-0 bg-gradient-to-br from-purple-50 to-white dark:from-purple-900/20 dark:to-slate-800 opacity-50 z-0"></div>
          
          <div class="w-16 h-16 bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 rounded-full flex items-center justify-center mb-4 relative z-10 shadow-inner group-hover:scale-110 transition duration-300">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
            <div class="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white dark:border-slate-800 rounded-full"></div>
          </div>
          
          <h3 class="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1 relative z-10 leading-tight">${item.matkul}</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 font-medium mb-6 relative z-10">Tutor siap membantu diskusi & tanya jawab.</p>
          
          <a href="${item.link}" target="_blank" class="w-full px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-xl shadow-sm transition relative z-10 flex justify-center items-center">
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
            Mulai Diskusi
          </a>
        </div>
      `;
    });
    
    container.innerHTML = html;
  }
  
  function bukaModalTambahMatkul() {
    document.getElementById('tambah-nama-matkul').value = "";
    document.getElementById('tambah-dosen-matkul').value = "";
    document.getElementById('tambah-sks-matkul').value = "2";
    document.getElementById('tambah-hari-matkul').value = "";
    document.getElementById('tambah-jam-mulai').value = "";
    document.getElementById('tambah-jam-selesai').value = "";
    document.getElementById('tambah-ruang-matkul').value = "";
    document.getElementById('modal-tambah-matkul').classList.remove('hidden-view');
  }

  function prosesSimpanMatkulBaru() {
    const hari = document.getElementById('tambah-hari-matkul').value;
    const jamMulai = document.getElementById('tambah-jam-mulai').value;
    const jamSelesai = document.getElementById('tambah-jam-selesai').value;
    
    let teksJadwalLengkap = "";
    if (hari && jamMulai) {
       teksJadwalLengkap = hari + " " + jamMulai;
       if (jamSelesai) teksJadwalLengkap += " - " + jamSelesai;
    }

    const formData = {
      nama: document.getElementById('tambah-nama-matkul').value.trim(),
      dosen: document.getElementById('tambah-dosen-matkul').value.trim(),
      sks: document.getElementById('tambah-sks-matkul').value,
      jadwal: teksJadwalLengkap, 
      ruang: document.getElementById('tambah-ruang-matkul').value.trim()
    };
    const btn = document.getElementById('btn-submit-tambah-matkul');

    if (!formData.nama) { alert("Nama Mata Kuliah wajib diisi!"); return; }

    btn.disabled = true;
    btn.innerHTML = '<span class="animate-pulse">Memproses...</span>';

    google.script.run
      .withSuccessHandler(function(res) {
        document.getElementById('modal-tambah-matkul').classList.add('hidden-view');
        btn.disabled = false;
        btn.innerHTML = 'Simpan Matkul';
        alert(res.message); 
        
        document.getElementById('matkul-container').innerHTML = '<div class="text-center text-sm font-medium text-slate-400 py-12 animate-pulse">Memperbarui data...</div>';
        google.script.run.withSuccessHandler(renderMatkul).getMatkulData(semesterAktif, currentUserId);
      })
      .withFailureHandler(function(err) {
        alert("Gagal menambahkan mata kuliah: " + err.message);
        btn.disabled = false;
        btn.innerHTML = 'Simpan Matkul';
      })
      .tambahMatkulBaru(formData, currentUserId, semesterAktif);
  }

  function gantiSemester() {
    const dropdown = document.getElementById('pilih-semester');
    if (!dropdown) return;
    semesterAktif = dropdown.value;
    
    localStorage.setItem('kelakonSemester', semesterAktif);
    
    const containerMatkul = document.getElementById('matkul-container');
    if(containerMatkul) containerMatkul.innerHTML = '<div class="col-span-full text-center py-12 animate-pulse text-sm text-slate-400">Memuat data semester...</div>';
    
    tampilkanToast("success", "Berpindah ke " + semesterAktif + ". Memuat data...");

    // SISTEM ANTREAN (Mencegah sistem crash karena memanggil 5 API serentak)
    google.script.run.withSuccessHandler(matkul => {
       renderMatkul(matkul);
       
       google.script.run.withSuccessHandler(extras => {
          renderDashboardExtras(extras);
          
          // Memberi jeda (delay) pada modul lain agar tidak menabrak server Google
          refreshTasks();
          setTimeout(() => { loadTutor(); }, 1000); // Tunda 1 detik
          setTimeout(() => { loadKalender(); }, 2000); // Tunda 2 detik
          
       }).getDashboardExtras(semesterAktif, currentUserId);
       
    }).getMatkulData(semesterAktif, currentUserId);
  }
  // ==========================================
  // MODUL APP LOCK (KUNCI APLIKASI)
  // ==========================================
  function kunciAplikasi() {
    // Sembunyikan elemen utama
    document.getElementById('app-sidebar').classList.add('hidden-view');
    document.getElementById('app-main').classList.add('hidden-view');
    
    // Kosongkan input PIN sebelumnya (jika ada)
    document.getElementById('input-pin-buka').value = "";
    document.getElementById('msg-pin-error').classList.add('hidden-view');
    
    // Tampilkan Lock Screen
    document.getElementById('view-lockscreen').classList.remove('hidden-view');
  }

  function prosesBukaKunci(e) {
    e.preventDefault();
    const pinMasuk = document.getElementById('input-pin-buka').value.trim(); 
    const msgError = document.getElementById('msg-pin-error');
    
    // TIGA BARIS CONSOLE.LOG SUDAH DIHAPUS DARI SINI DEMI KEAMANAN

    // Bandingkan PIN
    if (pinMasuk === String(userAktif.pin).trim()) {
      msgError.classList.add('hidden-view');
      document.getElementById('view-lockscreen').classList.add('hidden-view');
      
      // Buka akses UI
      document.getElementById('app-sidebar').classList.remove('hidden-view');
      document.getElementById('app-main').classList.remove('hidden-view');
      
      // Pastikan render ke dashboard
      switchView('dashboard');
      
    } else {
      msgError.classList.remove('hidden-view');
      document.getElementById('input-pin-buka').value = ""; // Reset input
    }
  }
  // ==========================================
  // LOGIKA CEK KUOTA DRIVE
  // ==========================================
  function prosesCekKuota() {
    const btn = document.getElementById('btn-cek-kuota');
    const wadah = document.getElementById('wadah-kuota');
    const bar = document.getElementById('bar-kuota');
    const teks = document.getElementById('teks-kuota');

    btn.disabled = true;
    btn.innerHTML = '<span class="animate-pulse">Menghitung...</span>';
    
    google.script.run
      .withSuccessHandler(function(res) {
        btn.disabled = false;
        btn.innerHTML = 'Perbarui Data';
        wadah.classList.remove('hidden'); // Munculkan progress bar
        
        if (!res.batas) { // Jika akun unlimited (kampus)
           teks.textContent = res.teks;
           bar.style.width = '100%';
           bar.className = 'bg-emerald-500 h-2.5 rounded-full transition-all duration-1000';
        } else {
           teks.textContent = res.teks;
           
           // Animasi pengisian bar
           setTimeout(() => { bar.style.width = res.persen + '%'; }, 100);
           
           // Ganti warna otomatis sesuai kondisi kepenuhan
           if (res.persen >= 90) {
             bar.className = 'bg-red-500 h-2.5 rounded-full transition-all duration-1000';
           } else if (res.persen >= 75) {
             bar.className = 'bg-orange-500 h-2.5 rounded-full transition-all duration-1000';
           } else {
             bar.className = 'bg-blue-600 h-2.5 rounded-full transition-all duration-1000';
           }
        }
      })
      .withFailureHandler(function(err) {
        btn.disabled = false;
        btn.innerHTML = 'Coba Lagi';
        alert(err.message);
      })
      .cekKuotaDrive();
  }
  async function muatBannerPengumuman() {
  try {
    const res = await callGatewayAPI('getPengumumanGlobal');
    const bc = (res && res.data && typeof res.data === 'object') ? res.data : res;
    const bannerEl = document.getElementById('banner-pengumuman');
    if (!bannerEl) return;

    if (bc && bc.tampilkan) {
      document.getElementById('teks-judul-banner').innerText = bc.judul || '';
      document.getElementById('teks-pesan-banner').innerText = bc.pesan || '';
      bannerEl.classList.remove('hidden');
    } else {
      bannerEl.classList.add('hidden');
    }
  } catch (err) {
    console.warn('Gagal memuat banner:', err.message);
  }
}
    function tampilkanToast(tipe, pesan) {
  // Buat elemen toast jika belum ada
  let toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'fixed bottom-5 right-5 z-[100] flex flex-col gap-2';
    document.body.appendChild(toastContainer);
  }

  const bgClass = tipe === 'success' ? 'bg-emerald-600' : (tipe === 'error' ? 'bg-red-600' : 'bg-blue-600');
  
  const toast = document.createElement('div');
  toast.className = `${bgClass} text-white px-4 py-3 rounded-lg shadow-lg text-sm font-semibold transform transition-all duration-300 translate-y-10 opacity-0 flex items-center gap-2`;
  toast.innerHTML = `
    <span>${pesan}</span>
  `;

  toastContainer.appendChild(toast);

  // Animasi masuk
  setTimeout(() => {
    toast.classList.remove('translate-y-10', 'opacity-0');
  }, 10);

  // Animasi keluar dan hapus
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
async function muatUlangDataProfil() {
  try {
    const res = await callGatewayAPI('getProfilUserAktif');
    const dataProfil = res.data || res;

    if (dataProfil) {
      document.getElementById('profil-nama').value = dataProfil.namaLengkap || dataProfil.nama || '';
      document.getElementById('profil-wa').value = dataProfil.noWa || '';
      document.getElementById('profil-email').value = dataProfil.email || dataProfil.emailPribadi || '';
      document.getElementById('profil-alamat').value = dataProfil.alamat || '';
      document.getElementById('profil-prodi').value = dataProfil.prodi || '';
      document.getElementById('profil-fakultas').value = dataProfil.fakultas || '';
      document.getElementById('profil-universitas').value = dataProfil.universitas || '';
    }
  } catch (err) {
    console.error('Gagal memuat profil:', err.message);
  }
}
// Pastikan fungsi ini dipanggil otomatis saat halaman selesai dimuat (refresh)
document.addEventListener("DOMContentLoaded", function() {
  //muatUlangDataProfil();
});
// =========================================================================
// MODUL DIGITAL WELLBEING & SDG 3 (BURNOUT METER, POMODORO, STRESS CHECK-IN)
// =========================================================================
function updateAcademicBurnoutMeter(data) {
  const badge = document.getElementById('burnout-badge');
  const bar = document.getElementById('burnout-bar');
  const rekEl = document.getElementById('burnout-rekomendasi');
  if (!badge || !bar || !rekEl) return;

  const kelasHariIni = (data.todaySchedule || []).length;
  const tugasMendesak = (data.urgentTasks || []).length;
  const totalTugasAktif = Number(data.tugasAktif || 0);
  const agendaDekat = (data.urgentEvents || []).length;

  // Bobot kepadatan beban akademik
  const skor = (tugasMendesak * 22) + (kelasHariIni * 12) + (totalTugasAktif * 6) + (agendaDekat * 8);
  const persen = Math.min(100, Math.max(12, skor));
  bar.style.width = persen + '%';

  if (skor >= 65) {
    badge.textContent = 'Waspada Burnout';
    badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300';
    bar.className = 'bg-rose-500 h-2.5 rounded-full transition-all duration-700';
    rekEl.textContent = `Beban tinggi terdeteksi (${tugasMendesak} tugas mendesak & ${kelasHariIni} kelas hari ini). Pecah tugas menjadi blok Fokus 25 menit dan hindari begadang.`;
  } else if (skor >= 35) {
    badge.textContent = 'Padat Terkendali';
    badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
    bar.className = 'bg-amber-500 h-2.5 rounded-full transition-all duration-700';
    rekEl.textContent = `Ritme kuliah cukup padat (${totalTugasAktif} tugas aktif). Sisipkan jeda istirahat mata 5 menit setiap selesai satu sesi belajar.`;
  } else {
    badge.textContent = 'Seimbang';
    badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
    bar.className = 'bg-emerald-500 h-2.5 rounded-full transition-all duration-700';
    rekEl.textContent = `Beban akademik dalam batas sehat. Gunakan waktu luang untuk mencicil materi secara santai atau beristirahat dari layar.`;
  }

  muatMoodHarian();
}

let pomoInterval = null;
let pomoMode = 'fokus';
let pomoSisaDetik = 25 * 60;
let pomoBerjalan = false;

function renderTampilanPomodoro() {
  const menit = String(Math.floor(pomoSisaDetik / 60)).padStart(2, '0');
  const detik = String(pomoSisaDetik % 60).padStart(2, '0');
  const disp = document.getElementById('pomodoro-display');
  if (disp) disp.textContent = `${menit}:${detik}`;
}

function setModePomodoro(mode) {
  if (pomoBerjalan) {
    clearInterval(pomoInterval);
    pomoBerjalan = false;
  }
  pomoMode = mode;
  pomoSisaDetik = mode === 'fokus' ? 25 * 60 : 5 * 60;

  const btnFokus = document.getElementById('btn-mode-fokus');
  const btnIstirahat = document.getElementById('btn-mode-istirahat');
  const btnToggle = document.getElementById('btn-pomodoro-toggle');
  const statusEl = document.getElementById('pomodoro-status');

  if (mode === 'fokus') {
    btnFokus.className = 'px-2.5 py-1 rounded-md text-[11px] font-bold bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm transition';
    btnIstirahat.className = 'px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-500 dark:text-slate-300 transition';
    btnToggle.textContent = 'Mulai Fokus';
    statusEl.textContent = 'Siap untuk sesi fokus bebas distraksi';
  } else {
    btnIstirahat.className = 'px-2.5 py-1 rounded-md text-[11px] font-bold bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm transition';
    btnFokus.className = 'px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-500 dark:text-slate-300 transition';
    btnToggle.textContent = 'Mulai Jeda';
    statusEl.textContent = 'Istirahatkan mata (aturan 20-20-20) dan regangkan bahu';
  }
  renderTampilanPomodoro();
}

let pomoAudioCtx = null;

function siapkanAudioPomodoro_() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!pomoAudioCtx) {
      pomoAudioCtx = new AudioCtx();
    }
    if (pomoAudioCtx.state === 'suspended') {
      pomoAudioCtx.resume();
    }
  } catch (e) {}
}

function bunyikanBelPomodoro5x_() {
  try {
    siapkanAudioPomodoro_();
    if (!pomoAudioCtx) return;

    // Bunyikan 5 kali dentang bel harmonis (0ms, 550ms, 1100ms, 1650ms, 2200ms)
    for (let i = 0; i < 5; i++) {
      const waktuMulai = pomoAudioCtx.currentTime + (i * 0.55);

      const oscUtama = pomoAudioCtx.createOscillator();
      const oscHarmoni = pomoAudioCtx.createOscillator();
      const gain = pomoAudioCtx.createGain();

      oscUtama.type = 'sine';
      oscUtama.frequency.setValueAtTime(880, waktuMulai);

      oscHarmoni.type = 'triangle';
      oscHarmoni.frequency.setValueAtTime(1318.5, waktuMulai);

      gain.gain.setValueAtTime(0.001, waktuMulai);
      gain.gain.exponentialRampToValueAtTime(0.45, waktuMulai + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, waktuMulai + 0.48);

      oscUtama.connect(gain);
      oscHarmoni.connect(gain);
      gain.connect(pomoAudioCtx.destination);

      oscUtama.start(waktuMulai);
      oscHarmoni.start(waktuMulai);
      oscUtama.stop(waktuMulai + 0.5);
      oscHarmoni.stop(waktuMulai + 0.5);
    }
  } catch (e) {}
}

function kirimNotifBrowserPomodoro_(judul, pesan) {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(judul, { body: pesan });
    } catch (e) {}
  }
}

function togglePomodoro() {
  const btnToggle = document.getElementById('btn-pomodoro-toggle');
  const statusEl = document.getElementById('pomodoro-status');

  // Buka kunci audio browser langsung saat tombol diklik pengguna
  siapkanAudioPomodoro_();

  if (pomoBerjalan) {
    clearInterval(pomoInterval);
    pomoBerjalan = false;
    btnToggle.textContent = 'Lanjutkan';
    statusEl.textContent = 'Timer dijeda sementara';
    return;
  }

  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }

  pomoBerjalan = true;
  btnToggle.textContent = 'Jeda Timer';
  statusEl.className = 'text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium';
  statusEl.textContent = pomoMode === 'fokus' ? 'Sedang fokus mengerjakan tugas...' : 'Waktunya menjauh sejenak dari layar...';

  pomoInterval = setInterval(() => {
    if (pomoSisaDetik > 0) {
      pomoSisaDetik--;
      renderTampilanPomodoro();
    } else {
      clearInterval(pomoInterval);
      pomoBerjalan = false;
      bunyikanBelPomodoro5x_();

      if (pomoMode === 'fokus') {
        const msg = 'Sesi fokus 25 menit selesai! Saatnya istirahat mata 5 menit.';
        tampilkanToast('success', msg);
        kirimNotifBrowserPomodoro_('Kelakon.edu — Sesi Fokus Selesai', msg);
        setModePomodoro('istirahat');
        statusEl.className = 'text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-bold';
        statusEl.textContent = 'Sesi fokus selesai! Klik Mulai Jeda untuk istirahat 5m.';
      } else {
        const msg = 'Waktu jeda 5 menit selesai. Siap lanjut sesi fokus berikutnya?';
        tampilkanToast('info', msg);
        kirimNotifBrowserPomodoro_('Kelakon.edu — Waktu Jeda Selesai', msg);
        setModePomodoro('fokus');
        statusEl.className = 'text-[11px] text-blue-600 dark:text-blue-400 mt-1 font-bold';
        statusEl.textContent = 'Waktu jeda selesai! Siap memulai sesi fokus baru.';
      }
    }
  }, 1000);
}

function pilihMoodHarian(mood, btnEl) {
  const kunci = 'klk_mood_' + (currentUserId || 'guest') + '_' + new Date().toISOString().slice(0, 10);
  localStorage.setItem(kunci, mood);

  document.querySelectorAll('.mood-btn').forEach(b => {
    b.classList.remove('bg-blue-50', 'border-blue-500', 'dark:bg-blue-900/30', 'dark:border-blue-400');
  });
  if (btnEl) {
    btnEl.classList.add('bg-blue-50', 'border-blue-500', 'dark:bg-blue-900/30', 'dark:border-blue-400');
  }

  const saranMood = {
    'Tenang': 'Kondisi stabil. Pertahankan ritme belajar teratur hari ini.',
    'Fokus': 'Energi prima! Manfaatkan untuk menyelesaikan tugas prioritas tertinggi.',
    'Lelah': 'Tubuh butuh pemulihan. Gunakan mode Jeda 5m dan minum air putih.',
    'Kewalahan': 'Tarik napas perlahan. Pilih 1 tugas paling dekat saja untuk dikerjakan dulu.'
  };

  const fb = document.getElementById('mood-feedback');
  const savedBadge = document.getElementById('mood-saved-badge');
  if (fb) fb.textContent = saranMood[mood] || '';
  if (savedBadge) savedBadge.classList.remove('hidden');
}

function muatMoodHarian() {
  const kunci = 'klk_mood_' + (currentUserId || 'guest') + '_' + new Date().toISOString().slice(0, 10);
  const tersimpan = localStorage.getItem(kunci);
  if (!tersimpan) return;
  const tombol = Array.from(document.querySelectorAll('.mood-btn')).find(b => b.textContent.includes(tersimpan === 'Kewalahan' ? 'Padat' : tersimpan));
  pilihMoodHarian(tersimpan, tombol);
}