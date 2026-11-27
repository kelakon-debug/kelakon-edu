let adminTokenClient = null;
let adminAccessToken = localStorage.getItem('klk_admin_token') || null;
let dataGlobalUser = [];
let userTerpilihId = '';
let sudahPindaiSistem = false;

// =========================================================================
// 1. INISIALISASI TEMA, GOOGLE OAUTH & VERIFIKASI SESI ADMIN
// =========================================================================
window.addEventListener('DOMContentLoaded', () => {
  // Sinkronkan Dark Mode dengan pengaturan browser
  if (localStorage.getItem('kelakonTheme') === 'dark') {
    document.documentElement.classList.add('dark');
    const moon = document.getElementById('admin-icon-moon');
    const sun = document.getElementById('admin-icon-sun');
    if (moon) moon.classList.add('hidden');
    if (sun) sun.classList.remove('hidden');
  }

  // Inisialisasi Google Identity Services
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

  // Cek apakah sesi admin masih berlaku di localStorage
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
    tampilkanToastAdmin('info', 'Menyiapkan layanan Google OAuth, coba klik sekali lagi...');
    return;
  }
  tampilkanLayarAdmin_('loading');
  adminTokenClient.requestAccessToken({ prompt: 'consent' });
}

function logoutAdmin() {
  bersihkanSesiAdmin_();
  dataGlobalUser = [];
  sudahPindaiSistem = false;
  tampilkanLayarAdmin_('login');
  tampilkanToastAdmin('info', 'Anda telah keluar dari Kelakon HQ.');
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

// =========================================================================
// 2. PENGHUBUNG API KE KELAKON GATEWAY
// =========================================================================
async function callAdminGatewayAPI(action, args = []) {
  if (!adminAccessToken) {
    throw new Error('Sesi login Administrator belum tersedia.');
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

// =========================================================================
// 3. MUAT & RENDER DATA UTAMA (COMMAND CENTER, USER, BROADCAST, EVENT)
// =========================================================================
async function muatSemuaDataAdmin() {
  tampilkanLayarAdmin_('loading');
  try {
    const data = await callAdminGatewayAPI('getAdminDashboardData');

    // Identitas Admin di Navbar
    const sapaanEl = document.getElementById('sapaan-admin');
    if (sapaanEl && data.admin) {
      sapaanEl.textContent = `Otoritas: ${data.admin.nama} (${data.admin.email})`;
    }

    renderCommandCenter_(data.statistik || {}, (data.eventsKurasi || []).length);

    dataGlobalUser = data.users || [];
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
  document.getElementById('stat-user-aktif-sub').textContent = `${userAktif} aktif • ${userNonaktif} nonaktif`;

  document.getElementById('stat-matkul').textContent = `${totalMatkul} Matkul`;
  document.getElementById('stat-tugas-rasio').textContent = `${tugasSelesai} tugas selesai / ${totalTugas} total`;

  document.getElementById('stat-digest-aktif').textContent = `${digestAktif} User`;
  document.getElementById('stat-digest-persen').textContent = `${persenDigest}% pengguna mengaktifkan`;

  document.getElementById('stat-event-kurasi').textContent = `${jumlahEventKurasi} Agenda`;

  // Render Grafik Batang Distribusi Jam Digest
  const jamContainer = document.getElementById('distribusi-jam-container');
  const distJam = stat.distribusiJamDigest || {};
  const daftarJam = Object.keys(distJam);
  const maxJam = Math.max(1, ...Object.values(distJam));

  if (daftarJam.length === 0) {
    jamContainer.innerHTML = '<p class="text-xs text-slate-400">Belum ada data jadwal digest.</p>';
  } else {
    jamContainer.innerHTML = daftarJam.map(jam => {
      const jumlah = Number(distJam[jam] || 0);
      const lebar = Math.round((jumlah / maxJam) * 100);
      return `
        <div>
          <div class="flex justify-between text-xs font-semibold mb-1">
            <span class="text-slate-700 dark:text-slate-200">${escapeHtml_(jam)} WIB</span>
            <span class="text-indigo-600 dark:text-indigo-400">${jumlah} pengguna</span>
          </div>
          <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
            <div class="bg-indigo-600 dark:bg-indigo-500 h-2 rounded-full transition-all duration-500" style="width: ${lebar}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Render Sebaran Universitas
  const univContainer = document.getElementById('sebaran-univ-container');
  const sebaran = stat.sebaranUniversitas || {};
  const entriUniv = Object.entries(sebaran).sort((a, b) => b[1] - a[1]);

  if (entriUniv.length === 0) {
    univContainer.innerHTML = '<p class="text-xs text-slate-400">Belum ada data institusi tercatat.</p>';
  } else {
    univContainer.innerHTML = entriUniv.map(([namaUniv, jml]) => `
      <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700">
        <span class="text-xs font-bold text-slate-700 dark:text-slate-200 truncate pr-3">${escapeHtml_(namaUniv)}</span>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 shrink-0">${jml} mhs</span>
      </div>
    `).join('');
  }
}

// =========================================================================
// 4. NAVIGASI TAB MENU
// =========================================================================
function gantiMenu(menuTujuan) {
  const daftarMenu = ['dashboard', 'pengguna', 'broadcast', 'sistem', 'events'];
  daftarMenu.forEach(menu => {
    const el = document.getElementById('menu-' + menu);
    if (el) el.classList.add('hidden-view');
  });

  document.querySelectorAll('.tab-btn').forEach(tab => {
    tab.classList.remove('text-indigo-600', 'dark:text-indigo-400', 'border-indigo-600', 'dark:border-indigo-400');
    tab.classList.add('text-slate-500', 'dark:text-slate-400', 'border-transparent');
  });

  const menuEl = document.getElementById('menu-' + menuTujuan);
  const tabEl = document.getElementById('tab-' + menuTujuan);
  if (menuEl) menuEl.classList.remove('hidden-view');
  if (tabEl) {
    tabEl.classList.remove('text-slate-500', 'dark:text-slate-400', 'border-transparent');
    tabEl.classList.add('text-indigo-600', 'dark:text-indigo-400', 'border-indigo-600', 'dark:border-indigo-400');
  }

  if (menuTujuan === 'sistem' && !sudahPindaiSistem) {
    jalankanPindaiSistem();
  }
}

// =========================================================================
// 5. MODUL MANAJEMEN PENGGUNA, FILTER & RESET PIN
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
    tbody.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-slate-400 text-xs font-medium">Tidak ada pengguna yang sesuai dengan filter pencarian.</td></tr>';
    return;
  }

  tbody.innerHTML = daftar.map(u => {
    let badgeStatus = 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
    if (u.status === 'AKTIF') badgeStatus = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
    else if (u.status === 'NONAKTIF') badgeStatus = 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
    else if (u.status === 'DITOLAK') badgeStatus = 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300';

    const badgeRole = u.role === 'ADMIN'
      ? '<span class="ml-1.5 px-2 py-0.5 text-[10px] font-extrabold rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300">ADMIN</span>'
      : '';

    const badgeDigest = u.digestAktif === 'AKTIF'
      ? `<span class="text-emerald-600 dark:text-emerald-400 font-bold">Aktif (${escapeHtml_(u.jamDigest)})</span>`
      : '<span class="text-slate-400">Jeda</span>';

    return `
      <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition">
        <td class="p-4">
          <div class="font-bold text-slate-800 dark:text-white">${escapeHtml_(u.nama)}${badgeRole}</div>
          <div class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml_(u.email)}</div>
        </td>
        <td class="p-4">
          <div class="font-semibold text-slate-700 dark:text-slate-200 text-xs">${escapeHtml_(u.universitas)}</div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml_(u.prodi)}</div>
        </td>
        <td class="p-4 text-xs">
          <div class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml_(u.noWa)}</div>
          <div class="text-[11px]">Digest: ${badgeDigest}</div>
        </td>
        <td class="p-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
          ${u.jumlahMatkul} Matkul • ${u.jumlahTugas} Tugas
        </td>
        <td class="p-4">
          <span class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${badgeStatus}">${escapeHtml_(u.status)}</span>
        </td>
        <td class="p-4 text-right">
          <button type="button" onclick="bukaModalKelola('${escapeHtml_(u.id)}')" class="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-lg transition">
            Kelola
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
  document.getElementById('modal-email').textContent = `${user.email} • ID: ${user.id}`;
  document.getElementById('modal-kampus').textContent = `${user.universitas} (${user.prodi})`;
  document.getElementById('modal-wa-digest').textContent = `${user.noWa} • Digest ${user.digestAktif} (${user.jamDigest} WIB)`;
  document.getElementById('modal-aktivitas').textContent = `${user.jumlahMatkul} Mata Kuliah, ${user.jumlahTugas} Tugas (Drive Terisolasi)`;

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
    tampilkanToastAdmin('error', 'Gagal memperbarui pengguna: ' + err.message);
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
    btn.textContent = 'Reset PIN Kunci Layar ke Bawaan (123456)';
  }
}

// =========================================================================
// 6. MODUL PUSAT BROADCAST & TEMPLATE DIGITAL WELLBEING
// =========================================================================
function isiFormBroadcast_(bc) {
  const aktif = Boolean(bc.tampilkan);
  document.getElementById('input-aktif-bc').value = aktif ? 'AKTIF' : 'NONAKTIF';
  document.getElementById('input-judul-bc').value = bc.judul || '';
  document.getElementById('input-pesan-bc').value = bc.pesan || '';

  const badge = document.getElementById('bc-status-badge');
  if (aktif) {
    badge.textContent = 'Sedang Tayang';
    badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
  } else {
    badge.textContent = 'Disembunyikan';
    badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  }
}

function pakaiPresetBroadcast(tipe) {
  document.getElementById('input-aktif-bc').value = 'AKTIF';
  const judulEl = document.getElementById('input-judul-bc');
  const pesanEl = document.getElementById('input-pesan-bc');

  if (tipe === 'uts') {
    judulEl.value = 'Pekan Ujian Tengah Semester — Jaga Ritme & Hindari Burnout!';
    pesanEl.value = 'Gunakan Focus & Mindful Timer (25 menit fokus, 5 menit jeda mata) serta Asisten Belajar AI untuk memecah tugas berat menjadi langkah ringan. Jangan lupa istirahat cukup!';
  } else if (tipe === 'digest') {
    judulEl.value = 'Aktifkan Smart Daily Digest WhatsApp & Quiet Hours';
    pesanEl.value = 'Lengkapi nomor WhatsApp Anda di menu Profil Saya untuk menerima 1 ringkasan jadwal & tenggat tugas setiap pagi tanpa gangguan notifikasi di jam istirahat.';
  } else {
    judulEl.value = 'Pembaruan Sistem Kelakon.edu Telah Tersedia';
    pesanEl.value = 'Nikmati peningkatan tampilan Mode Terang/Gelap, Asisten Belajar AI, serta sinkronisasi tenggat waktu langsung ke Google Calendar pribadi Anda.';
  }
  tampilkanToastAdmin('info', 'Draf template dimuat. Klik Simpan & Terapkan untuk menayangkan.');
}

async function prosesSimpanBroadcast() {
  const aktif = document.getElementById('input-aktif-bc').value === 'AKTIF';
  const judul = document.getElementById('input-judul-bc').value.trim();
  const pesan = document.getElementById('input-pesan-bc').value.trim();
  const btn = document.getElementById('btn-simpan-bc');

  if (aktif && (!judul || !pesan)) {
    tampilkanToastAdmin('error', 'Judul dan isi pesan wajib diisi jika banner ditayangkan.');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = await callAdminGatewayAPI('adminSimpanBroadcast', [judul, pesan, aktif]);
    isiFormBroadcast_({ tampilkan: aktif, judul: aktif ? judul : '', pesan: aktif ? pesan : '' });
    tampilkanToastAdmin('success', res.pesan || 'Pengaturan banner global diperbarui.');
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal menyimpan broadcast: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan & Terapkan Pengumuman';
  }
}

// =========================================================================
// 7. MODUL KESEHATAN API & UJI KIRIM WHATSAPP SMART DIGEST
// =========================================================================
async function jalankanPindaiSistem() {
  const btn = document.getElementById('btn-cek-kesehatan');
  btn.disabled = true;
  btn.textContent = 'Memindai...';

  try {
    const res = await callAdminGatewayAPI('adminCekKesehatanSistem');
    sudahPindaiSistem = true;

    aturKartuKesehatan_('health-db', res.dbApi);
    aturKartuKesehatan_('health-gemini', res.gemini);
    aturKartuKesehatan_('health-fonnte', res.fonnte);

    const kuotaEl = document.getElementById('health-fonnte-kuota');
    if (kuotaEl && res.fonnte) {
      kuotaEl.textContent = 'Kuota pesan: ' + (res.fonnte.kuota || '-');
    }
    tampilkanToastAdmin('success', 'Pemindaian kesehatan gateway selesai.');
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal memindai sistem: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Pindai Kesehatan Sistem';
  }
}

function aturKartuKesehatan_(prefix, info) {
  const badge = document.getElementById(prefix + '-badge');
  const statusEl = document.getElementById(prefix + '-status');
  if (!badge || !statusEl || !info) return;

  statusEl.textContent = info.pesan || '-';
  if (info.aktif) {
    badge.textContent = 'Online';
    badge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
  } else {
    badge.textContent = 'Perlu Cek';
    badge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300';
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
    tampilkanToastAdmin('success', res.pesan || 'Pesan uji coba WhatsApp terkirim!');
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal mengirim WA: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kirim Uji Coba WA';
  }
}

// =========================================================================
// 8. MODUL KURASI PENUNJANG KULIAH (EVENT GLOBAL)
// =========================================================================
function renderTabelKurasi_(daftar) {
  const tbody = document.getElementById('tabel-body-kurasi');
  if (!tbody) return;

  if (daftar.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="p-6 text-center text-slate-400 text-xs">Belum ada agenda kurasi yang dipublikasikan.</td></tr>';
    return;
  }

  tbody.innerHTML = daftar.map(ev => {
    const tgl = ev.tanggal ? new Date(ev.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
    const linkHtml = ev.linkDaftar
      ? `<a href="${escapeHtml_(ev.linkDaftar)}" target="_blank" class="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Buka Tautan ↗</a>`
      : '<span class="text-slate-400">-</span>';

    return `
      <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition">
        <td class="p-4 font-bold text-slate-800 dark:text-white">${escapeHtml_(ev.nama)}</td>
        <td class="p-4"><span class="px-2.5 py-1 rounded-md text-[11px] font-bold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">${escapeHtml_(ev.kategori)}</span></td>
        <td class="p-4 text-xs text-slate-600 dark:text-slate-300">${escapeHtml_(tgl)} • ${escapeHtml_(ev.waktuTempat)}</td>
        <td class="p-4 text-xs">${linkHtml}</td>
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
  btn.textContent = 'Memublikasikan...';

  try {
    const res = await callAdminGatewayAPI('adminTambahEventKurasi', [payload]);
    document.getElementById('form-event-kurasi').reset();
    tampilkanToastAdmin('success', res.pesan || 'Agenda kurasi berhasil dipublikasikan!');
    await muatSemuaDataAdmin();
  } catch (err) {
    tampilkanToastAdmin('error', 'Gagal memublikasikan agenda: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Publikasikan ke Semua Mahasiswa';
  }
}

// =========================================================================
// 9. NOTIFIKASI TOAST ADMIN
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
    : (tipe === 'error' ? 'bg-rose-600' : 'bg-indigo-600');

  const toast = document.createElement('div');
  toast.className = `${warna} text-white px-4 py-3 rounded-xl shadow-lg text-xs font-bold transition-all duration-300 opacity-0 translate-y-4`;
  toast.textContent = pesan;
  container.appendChild(toast);

  setTimeout(() => toast.classList.remove('opacity-0', 'translate-y-4'), 10);
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}