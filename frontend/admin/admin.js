    // 1. Eksekusi pertama saat layar dibuka: Verifikasi SSO
    document.addEventListener("DOMContentLoaded", () => {
      google.script.run
        .withSuccessHandler(function(res) {
          if (res.sukses) {
            // Jika berhasil dan role-nya ADMIN
            document.getElementById('view-loading').classList.add('hidden-view');
            document.getElementById('view-dashboard').classList.remove('hidden-view');
            document.getElementById('sapaan-admin').innerText = "Otoritas: " + res.nama;
            
            // Muat data indikator
            muatDataStatistik();
            muatDaftarPengguna();
          } else {
            // Jika gagal (User biasa / email tidak terdaftar)
            kunciLayar(res.pesan);
          }
        })
        .withFailureHandler(function(err) {
          kunciLayar("Gagal menghubungi server Google: " + err.message);
        })
        .verifikasiAdminSSO();
    });

    function kunciLayar(pesan) {
      document.getElementById('view-loading').classList.add('hidden-view');
      document.getElementById('view-dashboard').classList.add('hidden-view');
      document.getElementById('view-ditolak').classList.remove('hidden-view');
      document.getElementById('pesan-error-teks').innerText = pesan;
    }

    // 2. Fungsi memuat angka-angka radar setelah login lolos
    function muatDataStatistik() {
      const elemen = ['stat-aktif', 'stat-pending', 'stat-matkul', 'stat-tugas'];
      elemen.forEach(id => document.getElementById(id).innerHTML = '<span class="text-slate-300 text-2xl animate-pulse">...</span>');

      google.script.run
        .withSuccessHandler(function(res) {
          if(res.sukses) {
            document.getElementById('stat-aktif').innerText = res.totalAktif;
            document.getElementById('stat-pending').innerText = res.totalPending;
            document.getElementById('stat-matkul').innerText = res.totalMatkul;
            document.getElementById('stat-tugas').innerText = res.totalTugas;
          } else {
            alert("Error Sinkronisasi: " + res.pesan);
          }
        })
        .getStatistikGlobal();
    }
    // =====================================
    // LOGIKA TABEL & PENCARIAN (SMART SEARCH)
    // =====================================
    let dataGlobalUser = []; // Variabel penyimpan data murni di memori browser

    function muatDaftarPengguna() {
      google.script.run
        .withSuccessHandler(function(res) {
          if(res.sukses) {
            dataGlobalUser = res.data;
            renderTabelUser(dataGlobalUser);
          } else {
            document.getElementById('tabel-body-user').innerHTML = `<tr><td colspan="4" class="p-6 text-center text-red-500">Error: ${res.pesan}</td></tr>`;
          }
        })
        .getDaftarPengguna();
    }

    function renderTabelUser(dataArray) {
      const tbody = document.getElementById('tabel-body-user');
      tbody.innerHTML = ''; // Kosongkan tabel
      
      if(dataArray.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="p-6 text-center text-slate-500 font-medium">Tidak ada data pengguna yang ditemukan.</td></tr>';
        return;
      }

      dataArray.forEach(user => {
        // Desain warna status
        let badgeStatus = user.status === 'AKTIF' 
          ? '<span class="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">AKTIF</span>'
          : '<span class="px-2.5 py-1 bg-orange-100 text-orange-700 text-xs font-bold rounded-md">PENDING</span>';
          
        let baris = `
          <tr class="hover:bg-slate-50 transition">
            <td class="p-4">
              <div class="font-bold text-slate-800">${user.nama} <span class="text-xs text-indigo-500 ml-1 ${user.role === 'ADMIN' ? '' : 'hidden-view'}">(Admin)</span></div>
              <div class="text-xs text-slate-500">${user.email}</div>
            </td>
            <td class="p-4 text-slate-600 font-medium">${user.wa}</td>
            <td class="p-4">${badgeStatus}</td>
            <td class="p-4 text-right">
              <button onclick="bukaModal('${user.email}')" class="text-indigo-600 hover:text-indigo-800 text-xs font-bold py-1 px-3 bg-indigo-50 hover:bg-indigo-100 rounded transition">Kelola</button>
            </td>
          </tr>
        `;
        tbody.insertAdjacentHTML('beforeend', baris);
      });
    }

    // Fungsi Filter yang berjalan murni di memori Browser (Nol beban ke eksekusi Google Apps Script)
    function filterTabel() {
      const kataKunci = document.getElementById('cari-user').value.toLowerCase();
      const hasilPencarian = dataGlobalUser.filter(user => 
        user.nama.toLowerCase().includes(kataKunci) || 
        user.email.toLowerCase().includes(kataKunci) ||
        user.wa.includes(kataKunci)
      );
      renderTabelUser(hasilPencarian);
    }
    // =====================================
    // LOGIKA MODAL KELOLA & EKSEKUSI ACC
    // =====================================
    let emailTerpilih = "";

    function bukaModal(email) {
      const user = dataGlobalUser.find(u => u.email === email);
      if(!user) return;
      
      emailTerpilih = user.email; // Simpan email sbg ID
      document.getElementById('modal-nama').innerText = user.nama;
      document.getElementById('modal-email').innerText = user.email;
      document.getElementById('modal-status').value = user.status;
      document.getElementById('modal-role').value = user.role || 'USER';

      // --- INJEKSI DATA INTELIJEN ---
      document.getElementById('modal-kampus').innerText = user.kampus + " - " + user.prodi;
      document.getElementById('modal-alamat').innerText = user.alamat;
      // ------------------------------
      
      document.getElementById('modal-kelola').classList.remove('hidden-view');
    }

    function tutupModal() {
      document.getElementById('modal-kelola').classList.add('hidden-view');
    }

    function simpanKelola() {
      const btn = document.getElementById('btn-simpan-user');
      const statusBaru = document.getElementById('modal-status').value;
      const roleBaru = document.getElementById('modal-role').value;
      
      btn.disabled = true;
      btn.innerHTML = '<span class="animate-pulse">Menyimpan...</span>';

      google.script.run
        .withSuccessHandler(function(res) {
          btn.disabled = false;
          btn.innerHTML = 'Simpan Data';
          if(res.sukses) {
            tutupModal();
            // Segarkan radar dan tabel secara otomatis
            muatDataStatistik();
            muatDaftarPengguna(); 
          } else {
            alert("Gagal: " + res.pesan);
          }
        })
        .updateStatusPengguna(emailTerpilih, statusBaru, roleBaru);
    }
    // =====================================
    // LOGIKA PERPINDAHAN MENU (TABS)
    // =====================================
    function gantiMenu(menuTujuan) {
      // 1. Sembunyikan semua konten menu
      const daftarMenu = ['dashboard', 'pengguna', 'broadcast', 'sistem'];
      daftarMenu.forEach(menu => {
        document.getElementById('menu-' + menu).classList.add('hidden-view');
      });

      // 2. Reset warna semua tombol tab
      const daftarTab = document.querySelectorAll('.tab-btn');
      daftarTab.forEach(tab => {
        tab.classList.remove('text-indigo-600', 'border-indigo-600');
        tab.classList.add('text-slate-500', 'border-transparent');
      });

      // 3. Munculkan konten tujuan & warnai tombol yang aktif
      document.getElementById('menu-' + menuTujuan).classList.remove('hidden-view');
      const tabAktif = document.getElementById('tab-' + menuTujuan);
      tabAktif.classList.remove('text-slate-500', 'border-transparent');
      tabAktif.classList.add('text-indigo-600', 'border-indigo-600');
    }
    // =====================================
    // LOGIKA PUSAT BROADCAST
    // =====================================
    function muatDataBroadcast() {
      google.script.run
        .withSuccessHandler(function(res) {
          if (res.sukses) {
            document.getElementById('input-judul-bc').value = res.judul;
            document.getElementById('input-pesan-bc').value = res.pesan;
          }
        })
        .getBroadcastGlobal();
    }

    function prosesSimpanBroadcast() {
      const btn = document.getElementById('btn-simpan-bc');
      const judul = document.getElementById('input-judul-bc').value;
      const pesan = document.getElementById('input-pesan-bc').value;
      
      if (!judul || !pesan) {
        alert("Judul dan pesan pengumuman tidak boleh kosong!");
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<span class="animate-pulse">Memublikasikan...</span>';

      google.script.run
        .withSuccessHandler(function(res) {
          btn.disabled = false;
          btn.innerHTML = 'Publikasikan Banner';
          if(res.sukses) {
            alert("Berhasil! Banner telah diperbarui untuk semua pengguna.");
          } else {
            alert("Gagal menyimpan: " + res.pesan);
          }
        })
        .simpanBroadcastGlobal(judul, pesan);
    }
    // =====================================
    // LOGIKA KESEHATAN SISTEM
    // =====================================
    function muatDataKesehatan() {
      const bar = document.getElementById('bar-kesehatan');
      const teksPersen = document.getElementById('teks-kesehatan-persen');
      const teksDetail = document.getElementById('teks-kesehatan-detail');

      teksPersen.innerText = "Memindai...";
      bar.classList.add('animate-pulse');
      bar.style.width = '0%'; // Reset

      google.script.run
        .withSuccessHandler(function(res) {
          bar.classList.remove('animate-pulse');
          if (res.sukses) {
            teksPersen.innerText = res.persen + '%';
            // Ubah format angka menjadi rapi (misal: 1.500)
            let strTerpakai = res.barisTerpakai.toLocaleString('id-ID');
            let strBatas = res.batasAman.toLocaleString('id-ID');
            teksDetail.innerText = `Total ${strTerpakai} dari ${strBatas} baris terisi (Users, Matkul, Tugas).`;
            
            // Animasi pengisian bar
            setTimeout(() => { bar.style.width = Math.min(res.persen, 100) + '%'; }, 100);
            
            // Ganti warna otomatis sesuai kepenuhan
            if (res.persen >= 90) {
              bar.className = 'bg-red-500 h-3 rounded-full transition-all duration-1000 shadow-md';
            } else if (res.persen >= 75) {
              bar.className = 'bg-orange-500 h-3 rounded-full transition-all duration-1000 shadow-md';
            } else {
              bar.className = 'bg-emerald-500 h-3 rounded-full transition-all duration-1000 shadow-md';
            }
          } else {
            teksPersen.innerText = "Gagal";
            teksDetail.innerText = "Error: " + res.pesan;
          }
        })
        .cekKesehatanDatabase();
    }