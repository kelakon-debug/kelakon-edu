let adminTokenClient = null;
let adminAccessToken = localStorage.getItem('klk_admin_token') || null;
let dataGlobalUser = [];
let userTerpilihId = '';
let sudahPindaiSistem = false;

// =========================================================================
// 1. INISIALISASI TEMA, GOOGLE OAUTH & VERIFIKASI SESI ADMIN
// =========================================================================
window.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('kelakonTheme') === 'dark') {
    document.documentElement.classList.add('dark');
    const moon = document.getElementById('admin-icon-moon');
    const sun = document.getElementById('admin-icon-sun');
    if (moon) moon.classList.add('hidden');
    if (sun) sun.classList.remove('hidden');
  }

  const cekGis = setInterval(() => {
    if (window.google && google.accounts && google.accounts.oauth2) {
      clearInterval(cekGis);
      adminTokenClient = google.accounts.oauth2.initTokenClient({
        client_id: APP_CONFIG.GOOGLE_CLIENT_ID,
        scope: APP_CONFIG.SCOPES,
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            tampilkanLayarAdmin_('login');
            tampilkanToastAdmin('error', 'Login Google dibatalkan: ' + tokenResponse.error);
            return;
          }
          adminAccessToken = tokenResponse.access_token;
          localStorage.setItem('klk_admin_token', adminAccessToken);
          localStorage.setItem('klk_admin_token_exp', Date.now() + 55 * 60 * 1000);
          await muatSemuaDataAdmin();
        }
      });
    }
  }, 150);

  const exp = Number(localStorage.getItem('klk_admin_token_exp') || 0);
  if (adminAccessToken && Date.now() < exp) {
    muatSemuaDataAdmin();
  } else {
    bersihkanSesiAdmin_();
    tampilkanLayarAdmin_('login');
  }
});

function bersihkanSesiAdmin_() {
  localStorage.removeItem('klk_admin_token');
  localStorage.removeItem('klk_admin_token_exp');
  adminAccessToken = null;
}

function tampilkanLayarAdmin_(layar) {
  const mapLayar = {
    login: 'view-login-admin',
    loading: 'view-loading',
    ditolak: 'view-ditolak',
    dashboard: 'view-dashboard'
  };
  Object.keys(mapLayar).forEach(k => {
    const el = document.getElementById(mapLayar[k]);
    if (el) el.classList.toggle('hidden-view', k !== layar);
  });
}

function mulaiLoginAdmin() {
  if (!adminTokenClient) {
    tampilkanToastAdmin('info', 'Menyiapkan layanan Google, silakan klik sekali lagi...');
    return;
  }
  tampilkanLayarAdmin_('loading');
  adminTokenClient.requestAccessToken({ prompt: '' });
}

function logoutAdmin() {
  bersihkanSesiAdmin_();
  dataGlobalUser = [];
  sudahPindaiSistem = false;
  tampilkanLayarAdmin_('login');
  tampilkanToastAdmin('info', 'Anda telah keluar dari panel pengelola.');
}

function toggleAdminDarkMode() {
  const htmlEl = document.documentElement;
  htmlEl.classList.toggle('dark');
  const isDark = htmlEl.classList.contains('dark');
  localStorage.setItem('kelakonTheme', isDark ? 'dark' : 'light');

  const moon = document.getElementById('admin-icon-moon');
  const sun = document.getElementById('admin-icon-sun');
  if (moon) moon.classList.toggle('hidden', isDark);
  if (sun) sun.classList.toggle('hidden', !isDark);
}

function toggleAdminMobileMenu() {
  const sidebar = document.getElementById('admin-sidebar');
  const overlay = document.getElementById('admin-mobile-overlay');
  if (!sidebar || !overlay) return;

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

// =========================================================================
// 2. PENGHUBUNG API KE KELAKON GATEWAY
// =========================================================================
async function callAdminGatewayAPI(action, args = []) {
  if (!adminAccessToken) {
    throw new Error('Sesi login pengelola belum tersedia.');
  }

  const response = await fetch(APP_CONFIG.GATEWAY_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: action,
      accessToken: adminAccessToken,
      args: args
    })
  });

  const result = await response.json();
  if (result.status === 'error') {
    throw new Error(result.message || result.pesan || 'Terjadi kesalahan pada server.');
  }
  return result.data !== undefined ? result.data : result;
}

function escapeHtml_(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function rapikanJamTampilan_(val) {
  const str = String(val || '07:00').replace(/^'/, '').trim();
  if (str.includes('T') || str.startsWith('1899')) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':');
    }
  }
  const match = str.match(/^(\d{1,2})[:.](\d{2})/);
  if (match) return match[1].padStart(2, '0') + ':' + match[2];
  return '07:00';
}

// =========================================================================
// 3. MUAT & RENDER DATA UTAMA
// =========================================================================
async function muatSemuaDataAdmin() {
  tampilkanLayarAdmin_('loading');
  try {
    const data = await callAdminGatewayAPI('getAdminDashboardData');

    const sapaanEl = document.getElementById('sapaan-admin');
    if (sapaanEl && data.admin) {
      sapaanEl.textContent = `${data.admin.nama} (${data.admin.email})`;
    }

    renderCommandCenter_(data.statistik || {}, (data.eventsKurasi || []).length);

    dataGlobalUser = (data.users || []).map(u => ({
      ...u,
      jamDigest: rapikanJamTampilan_(u.jamDigest)
    }));
    filterTabel();

    isiFormBroadcast_(data.broadcast || {});
    renderTabelKurasi_(data.eventsKurasi || []);

    tampilkanLayarAdmin_('dashboard');
  } catch (err) {
    bersihkanSesiAdmin_();
    const errEl = document.getElementById('pesan-error-teks');
    if (errEl) errEl.textContent = err.message;
    tampilkanLayarAdmin_('ditolak');
  }
}

function renderCommandCenter_(stat, jumlahEventKurasi) {
  const totalUser = Number(stat.totalUser || 0);
  const userAktif = Number(stat.userAktif || 0);
  const userNonaktif = Number(stat.userNonaktif || 0);
  const totalMatkul = Number(stat.totalMatkul || 0);
  const totalTugas = Number(stat.totalTugas || 0);
  const tugasSelesai = Number(stat.tugasSelesai || 0);
  const digestAktif = Number(stat.digestAktifCount || 0);
  const persenDigest = totalUser > 0 ? Math.round((digestAktif / totalUser) * 100) : 0;

  document.getElementById('stat-total-user').textContent = totalUser;
  document.getElementById('stat-user-aktif-sub').textContent = `${userAktif} aktif, ${userNonaktif} nonaktif`;

  document.getElementById('stat-matkul').textContent = `${totalMatkul} Matkul`;
  document.getElementById('stat-tugas-rasio').textContent = `${tugasSelesai} selesai dari ${totalTugas} tugas`;

  document.getElementById('stat-digest-aktif').textContent = `${digestAktif} Akun`;
  document.getElementById('stat-digest-persen').textContent = `${persenDigest}% pengguna mengaktifkan`;

  document.getElementById('stat-event-kurasi').textContent = `${jumlahEventKurasi} Kegiatan`;

  // Normalisasi kunci jam agar tidak muncul format tanggal 1899
  const distJamBersih = { '06:00': 0, '07:00': 0, '08:00': 0, '19:00': 0, '20:00': 0 };
  const distRaw = stat.distribusiJamDigest || {};
  Object.keys(distRaw).forEach(k => {
    const jamKey = rapikanJamTampilan_(k);
    distJamBersih[jamKey] = (distJamBersih[jamKey] || 0) + Number(distRaw[k] || 0);
  });

  const jamContainer = document.getElementById('distribusi-jam-container');
  const daftarJam = Object.keys(distJamBersih);
  const maxJam = Math.max(1, ...Object.values(distJamBersih));

  jamContainer.innerHTML = daftarJam.map(jam => {
    const jumlah = Number(distJamBersih[jam] || 0);
    const lebar = Math.round((jumlah / maxJam) * 100);
    return `
      <div>
        <div class="flex justify-between text-xs font-semibold mb-1">
          <span class="text-slate-700 dark:text-slate-200">${escapeHtml_(jam)} WIB</span>
          <span class="text-slate-500 dark:text-slate-400">${jumlah} pengguna</span>
        </div>
        <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
          <div class="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all duration-500" style="width: ${lebar}%"></div>
        </div>
      </div>
    `;
  }).join('');

  const univContainer = document.getElementById('sebaran-univ-container');
  const sebaran = stat.sebaranUniversitas || {};
  const entriUniv = Object.entries(sebaran).sort((a, b) => b[1] - a[1]);

  if (entriUniv.length === 0) {
    univContainer.innerHTML = '<p class="text-xs text-slate-400">Belum ada data institusi tercatat.</p>';
  } else {
    univContainer.innerHTML = entriUniv.map(([namaUniv, jml]) => `
      <div class="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700">
        <span class="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate pr-3">${escapeHtml_(namaUniv)}</span>
        <span class="text-xs font-bold text-blue-600 dark:text-blue-400 shrink-0">${jml} mhs</span>
      </div>
    `).join('');
  }
}

// =========================================================================
// 4. NAVIGASI SIDEBAR
// =========================================================================
function gantiMenu(menuTujuan) {
  const daftarMenu = ['dashboard', 'pengguna', 'broadcast', 'sistem', 'events'];
  const judulMap = {
    dashboard: 'Ringkasan Sistem',
    pengguna: 'Data Pengguna',
    broadcast: 'Pengumuman Global',
    sistem: 'Status API & WhatsApp',
    events: 'Info Kegiatan'
  };

  daftarMenu.forEach(menu => {
    const el = document.getElementById('menu-' + menu);
    if (el) el.classList.add('hidden-view');
  });

  document.querySelectorAll('.admin-nav-item').forEach(nav => {
    nav.classList.remove('bg-blue-50', 'dark:bg-blue-900/30', 'text-blue-700', 'dark:text-blue-400', 'font-semibold');
    nav.classList.add('text-slate-600', 'dark:text-slate-400', 'font-medium');
  });

  const menuEl = document.getElementById('menu-' + menuTujuan);
  const navEl = document.getElementById('nav-admin-' + menuTujuan);
  const judulEl = document.getElementById('judul-halaman-admin');

  if (menuEl) menuEl.classList.remove('hidden-view');
  if (judulEl) judulEl.textContent = judulMap[menuTujuan] || 'Ringkasan Sistem';
  if (navEl) {
    navEl.classList.remove('text-slate-600', 'dark:text-slate-400', 'font-medium');
    navEl.classList.add('bg-blue-50', 'dark:bg-blue-900/30', 'text-blue-700', 'dark:text-blue-400', 'font-semibold');
  }

  if (window.innerWidth < 768) {
    const sidebar = document.getElementById('admin-sidebar');
    if (sidebar && !sidebar.classList.contains('-translate-x-full')) {
      toggleAdminMobileMenu();
    }
  }

  if (menuTujuan === 'sistem' && !sudahPindaiSistem) {
    jalankanPindaiSistem();
  }
}

// =========================================================================
// 5. MANAJEMEN PENGGUNA, FILTER & RESET PIN
// =========================================================================
function filterTabel() {
  const kataKunci = (document.getElementById('cari-user')?.value || '').toLowerCase().trim();
  const filterStatus = document.getElementById('filter-status-user')?.value || 'SEMUA';

  const hasil = dataGlobalUser.filter(u => {
    const cocokStatus = filterStatus === 'SEMUA' || u.status === filterStatus;
    const gabungan = `${u.nama} ${u.email} ${u.noWa} ${u.universitas} ${u.prodi}`.toLowerCase();
    const cocokTeks = !kataKunci || gabungan.includes(kataKunci);
    return cocokStatus && cocokTeks;
  });

  renderTabelUser_(hasil);
}

function renderTabelUser_(daftar) {
  const tbody = document.getElementById('tabel-body-user');
  if (!tbody) return;

  if (daftar.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-slate-400 text-xs">Tidak ada data pengguna yang cocok.</td></tr>';
    return;
  }

  tbody.innerHTML = daftar.map(u => {
    let dotClass = 'bg-slate-400';
    if (u.status === 'AKTIF') dotClass = 'bg-emerald-500';
    else if (u.status === 'NONAKTIF') dotClass = 'bg-amber-500';
    else if (u.status === 'DITOLAK') dotClass = 'bg-rose-500';

    const labelRole = u.role === 'ADMIN'
      ? '<span class="ml-1.5 text-[10px] font-bold text-blue-600 dark:text-blue-400">(Pengelola)</span>'
      : '';

    const teksDigest = u.digestAktif === 'AKTIF'
      ? `<span class="text-slate-600 dark:text-slate-300">Aktif • ${escapeHtml_(u.jamDigest)} WIB</span>`
      : '<span class="text-slate-400">Dijeda</span>';

    return `
      <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition">
        <td class="p-4">
          <div class="font-bold text-slate-800 dark:text-white">${escapeHtml_(u.nama)}${labelRole}</div>
          <div class="text-slate-500 dark:text-slate-400">${escapeHtml_(u.email)}</div>
        </td>
        <td class="p-4">
          <div class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml_(u.universitas)}</div>
          <div class="text-slate-500 dark:text-slate-400">${escapeHtml_(u.prodi)}</div>
        </td>
        <td class="p-4">
          <div class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml_(u.noWa)}</div>
          <div>${teksDigest}</div>
        </td>
        <td class="p-4 text-slate-600 dark:text-slate-300">
          ${u.jumlahMatkul} Matkul, ${u.jumlahTugas} Tugas
        </td>
        <td class="p-4">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <span class="w-2 h-2 rounded-full ${dotClass}"></span>
            ${escapeHtml_(u.status)}
          </span>
        </td>
        <td class="p-4 text-right">
          <button type="button" onclick="bukaModalKelola('${escapeHtml_(u.id)}')" class="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 dark:bg-slate-700 dark:hover:bg-blue-900/30 text-slate-700 hover:text-blue-700 dark:text-slate-200 dark:hover:text-blue-300 text-xs font-semibold rounded-lg transition">
            Atur
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function bukaModalKelola(uid) {
  const user = dataGlobalUser.find(u => String(u.id) === String(uid));
  if (!user) return;

  userTerpilihId = user.id;
  document.getElementById('modal-nama').textContent = user.nama;
  document.getElementById('modal-email').textContent = `${user.email} (${user.id})`;
  document.getElementById('modal-kampus').textContent = `${user.universitas} — ${user.prodi}`;
  document.getElementById('modal-wa-digest').textContent = `${user.noWa} (Ringkasan ${user.digestAktif}, ${user.jamDigest} WIB)`;
  document.getElementById('modal-aktivitas').textContent = `${user.jumlahMatkul} Mata Kuliah, ${user.jumlahTugas} Tugas`;

  document.getElementById('modal-status').value = ['AKTIF', 'NONAKTIF', 'DITOLAK'].includes(user.status) ? user.status : 'AKTIF';
  document.getElementById('modal-role').value = user.role === 'ADMIN' ? 'ADMIN' : 'USER';

  document.getElementById('modal-kelola').classList.remove('hidden-view');
}

function tutupModal() {
  document.getElementById('modal-kelola').classList.add('hidden-view');
  userTerpilihId = '';
}

async function simpanKelola() {
  if (!userTerpilihId) return;
  const userLama = dataGlobalUser.find(u => String(u.id) === String(userTerpilihId));
  const statusBaru = document.getElementById('modal-status').value;
  const roleBaru = document.getElementById('modal-role').value;
  const btn = document.getElementById('btn-simpan-user');

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    if (!userLama || userLama.status !== statusBaru) {
      await callAdminGatewayAPI('adminUpdateUser', [userTerpilihId, 'STATUS', statusBaru]);
    }
    if (!userLama || userLama.role !== roleBaru) {
      await callAdminGatewayAPI('adminUpdateUser', [userTerpilihId, 'ROLE', roleBaru]);
    }
    tutupModal();
    tampilkanToastAdmin('success', 'Perubahan akun pengguna berhasil disimpan.');
    await muatSemuaDataAdmin();
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal menyimpan: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Perubahan';
  }
}

async function prosesResetPinUser() {
  if (!userTerpilihId) return;
  const btn = document.getElementById('btn-reset-pin');
  btn.disabled = true;
  btn.textContent = 'Mereset PIN...';

  try {
    const res = await callAdminGatewayAPI('adminUpdateUser', [userTerpilihId, 'RESET_PIN', '123456']);
    tampilkanToastAdmin('success', res.pesan || 'PIN berhasil direset ke 123456.');
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal reset PIN: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Reset PIN Kunci Layar ke 123456';
  }
}

// =========================================================================
// 6. PENGUMUMAN GLOBAL
// =========================================================================
function isiFormBroadcast_(bc) {
  const aktif = Boolean(bc.tampilkan);
  document.getElementById('input-aktif-bc').value = aktif ? 'AKTIF' : 'NONAKTIF';
  document.getElementById('input-judul-bc').value = bc.judul || '';
  document.getElementById('input-pesan-bc').value = bc.pesan || '';

  const dot = document.getElementById('bc-status-dot');
  const txt = document.getElementById('bc-status-text');
  if (aktif) {
    dot.className = 'w-2 h-2 rounded-full bg-emerald-500';
    txt.textContent = 'Sedang Tayang';
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-slate-400';
    txt.textContent = 'Disembunyikan';
  }
}

function pakaiPresetBroadcast(tipe) {
  document.getElementById('input-aktif-bc').value = 'AKTIF';
  const judulEl = document.getElementById('input-judul-bc');
  const pesanEl = document.getElementById('input-pesan-bc');

  if (tipe === 'uts') {
    judulEl.value = 'Pekan Ujian — Atur Ritme Belajar & Gunakan Focus Timer';
    pesanEl.value = 'Gunakan timer fokus 25 menit dengan jeda istirahat 5 menit serta Asisten Belajar AI untuk memecah tugas berat menjadi langkah ringan.';
  } else if (tipe === 'digest') {
    judulEl.value = 'Aktifkan Ringkasan Jadwal Harian via WhatsApp';
    pesanEl.value = 'Lengkapi nomor WhatsApp dan jam istirahat (Quiet Hours) di menu Profil Saya untuk menerima ringkasan jadwal kuliah setiap hari.';
  } else {
    judulEl.value = 'Pembaruan Layanan Kelakon.edu';
    pesanEl.value = 'Fitur Asisten Belajar AI, sinkronisasi Google Calendar, dan pengaturan PIN mandiri kini tersedia di seluruh akun.';
  }
  tampilkanToastAdmin('info', 'Draf pesan dimuat ke formulir.');
}

async function prosesSimpanBroadcast() {
  const aktif = document.getElementById('input-aktif-bc').value === 'AKTIF';
  const judul = document.getElementById('input-judul-bc').value.trim();
  const pesan = document.getElementById('input-pesan-bc').value.trim();
  const btn = document.getElementById('btn-simpan-bc');

  if (aktif && (!judul || !pesan)) {
    tampilkanToastAdmin('error', 'Judul dan isi pesan wajib diisi jika pengumuman ditayangkan.');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = await callAdminGatewayAPI('adminSimpanBroadcast', [judul, pesan, aktif]);
    isiFormBroadcast_({ tampilkan: aktif, judul: aktif ? judul : '', pesan: aktif ? pesan : '' });
    tampilkanToastAdmin('success', res.pesan || 'Pengumuman berhasil diperbarui.');
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal menyimpan pengumuman: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Pengumuman';
  }
}

// =========================================================================
// 7. STATUS API & UJI KIRIM WHATSAPP
// =========================================================================
async function jalankanPindaiSistem() {
  const btn = document.getElementById('btn-cek-kesehatan');
  btn.disabled = true;
  btn.textContent = 'Memeriksa...';

  try {
    const res = await callAdminGatewayAPI('adminCekKesehatanSistem');
    sudahPindaiSistem = true;

    aturKartuKesehatan_('health-db', res.dbApi);
    aturKartuKesehatan_('health-gemini', res.gemini);
    aturKartuKesehatan_('health-fonnte', res.fonnte);

    const kuotaEl = document.getElementById('health-fonnte-kuota');
    if (kuotaEl && res.fonnte) {
      kuotaEl.textContent = 'Sisa kuota: ' + (res.fonnte.kuota || '-');
    }
    tampilkanToastAdmin('success', 'Pemeriksaan koneksi API selesai.');
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal memeriksa koneksi: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Periksa Koneksi';
  }
}

function aturKartuKesehatan_(prefix, info) {
  const dot = document.getElementById(prefix + '-dot');
  const label = document.getElementById(prefix + '-label');
  const statusEl = document.getElementById(prefix + '-status');
  if (!dot || !label || !statusEl || !info) return;

  statusEl.textContent = info.pesan || '-';
  if (info.aktif) {
    dot.className = 'w-2 h-2 rounded-full bg-emerald-500';
    label.textContent = 'Terhubung';
    label.className = 'text-emerald-600 dark:text-emerald-400';
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-rose-500';
    label.textContent = 'Gangguan';
    label.className = 'text-rose-600 dark:text-rose-400';
  }
}

async function prosesTestKirimWa() {
  const noWa = document.getElementById('input-test-wa').value.trim();
  const btn = document.getElementById('btn-test-wa');

  if (noWa.length < 9) {
    tampilkanToastAdmin('error', 'Masukkan nomor WhatsApp tujuan yang valid.');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Mengirim...';

  try {
    const res = await callAdminGatewayAPI('adminTestKirimWa', [noWa]);
    tampilkanToastAdmin('success', res.pesan || 'Pesan uji coba WhatsApp terkirim.');
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal mengirim WA: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kirim Pesan Uji';
  }
}

// =========================================================================
// 8. INFO KEGIATAN (PENUNJANG KULIAH GLOBAL)
// =========================================================================
function renderTabelKurasi_(daftar) {
  const tbody = document.getElementById('tabel-body-kurasi');
  if (!tbody) return;

  if (daftar.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="p-6 text-center text-slate-400 text-xs">Belum ada info kegiatan yang diterbitkan.</td></tr>';
    return;
  }

  tbody.innerHTML = daftar.map(ev => {
    const tgl = ev.tanggal ? new Date(ev.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
    const linkHtml = ev.linkDaftar
      ? `<a href="${escapeHtml_(ev.linkDaftar)}" target="_blank" class="text-blue-600 dark:text-blue-400 font-semibold hover:underline">Buka Tautan</a>`
      : '<span class="text-slate-400">-</span>';

    return `
      <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition">
        <td class="p-4 font-bold text-slate-800 dark:text-white">${escapeHtml_(ev.nama)}</td>
        <td class="p-4 text-slate-600 dark:text-slate-300 font-medium">${escapeHtml_(ev.kategori)}</td>
        <td class="p-4 text-slate-600 dark:text-slate-300">${escapeHtml_(tgl)} • ${escapeHtml_(ev.waktuTempat)}</td>
        <td class="p-4">${linkHtml}</td>
      </tr>
    `;
  }).join('');
}

async function prosesTambahEventKurasi(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-simpan-kurasi');
  const payload = {
    namaEvent: document.getElementById('kurasi-nama').value.trim(),
    kategori: document.getElementById('kurasi-kategori').value,
    tanggal: document.getElementById('kurasi-tanggal').value,
    tanggalSelesai: document.getElementById('kurasi-tanggal-selesai').value,
    waktuTempat: document.getElementById('kurasi-waktu-tempat').value.trim(),
    linkDaftar: document.getElementById('kurasi-link').value.trim()
  };

  btn.disabled = true;
  btn.textContent = 'Menerbitkan...';

  try {
    const res = await callAdminGatewayAPI('adminTambahEventKurasi', [payload]);
    document.getElementById('form-event-kurasi').reset();
    tampilkanToastAdmin('success', res.pesan || 'Info kegiatan berhasil diterbitkan.');
    await muatSemuaDataAdmin();
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal menerbitkan kegiatan: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Terbitkan Info Kegiatan';
  }
}

// =========================================================================
// 9. NOTIFIKASI TOAST
// =========================================================================
function tampilkanToastAdmin(tipe, pesan) {
  let container = document.getElementById('admin-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'admin-toast-container';
    container.className = 'fixed bottom-5 right-5 z-[100] flex flex-col gap-2';
    document.body.appendChild(container);
  }

  const warna = tipe === 'success'
    ? 'bg-emerald-600'
    : (tipe === 'error' ? 'bg-rose-600' : 'bg-slate-800');

  const toast = document.createElement('div');
  toast.className = `${warna} text-white px-4 py-3 rounded-lg shadow-lg text-xs font-semibold transition-all duration-300 opacity-0 translate-y-4`;
  toast.textContent = pesan;
  container.appendChild(toast);

  setTimeout(() => toast.classList.remove('opacity-0', 'translate-y-4'), 10);
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}