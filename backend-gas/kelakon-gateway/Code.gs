// =========================================================================
// KELAKON GATEWAY - ROUTER UTAMA & LOGIKA APLIKASI
// =========================================================================
function verifikasiTokenGoogle_(accessToken) {
  if (!accessToken) {
    return { ok: false, reason: 'Token kosong dari browser.' };
  }
  try {
    const url = 'https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(accessToken);
    const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) {
      return { ok: false, reason: 'Sesi Google berakhir (HTTP ' + res.getResponseCode() + ').' };
    }
    const info = JSON.parse(res.getContentText());
    return info.email ? { ok: true, email: info.email } : { ok: false, reason: 'Email tidak terbaca pada token.' };
  } catch (err) {
    return { ok: false, reason: 'Error verifikasi token: ' + err.message };
  }
}

function panggilAPI(aksi, sheetName, opsiTambahan = {}) {
  const props = PropertiesService.getScriptProperties();
  const dbApiUrl = props.getProperty('DB_API_URL');
  const apiKey = props.getProperty('DB_API_SECRET');

  if (!dbApiUrl || !apiKey) {
    throw new Error('Konfigurasi DB_API_URL atau DB_API_SECRET belum diatur di Properti Skrip Gateway.');
  }

  const payload = {
    apiKey: apiKey,
    action: aksi,
    sheetName: sheetName,
    ...opsiTambahan
  };

  const res = UrlFetchApp.fetch(dbApiUrl, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  const output = JSON.parse(res.getContentText());
  if (!output.sukses) throw new Error(output.pesan || 'Gagal memproses data di DB API.');
  return output;
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const accessToken = payload.accessToken || payload.token;

    const verifikasi = verifikasiTokenGoogle_(accessToken);
    if (!verifikasi.ok) {
      return ContentService.createTextOutput(
        JSON.stringify({ status: 'error', message: verifikasi.reason })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const emailUser = verifikasi.email;
    const args = Array.isArray(payload.args) ? payload.args : [];
    let hasil;

    switch (payload.action) {
      case 'inisialisasiAwal':
        hasil = inisialisasiAwal(emailUser);
        break;
      case 'daftarPenggunaSso':
        hasil = daftarPenggunaSso(args[0], args[1], args[2], emailUser);
        break;
      case 'getPengumumanGlobal':
        hasil = getPengumumanGlobal();
        break;
      case 'getMatkulData':
        hasil = getMatkulData(args[0] || payload.semesterAktif, args[1] || payload.idUser);
        break;
      case 'tambahMatkulBaru':
        hasil = tambahMatkulBaru(args[0], args[1], args[2], accessToken);
        break;
      case 'updateJadwalMatkul':
        hasil = updateJadwalMatkul(args[0], args[1], args[2], args[3]);
        break;
      case 'hapusJadwal':
        hasil = hapusJadwal(args[0], args[1]);
        break;
      case 'getDashboardExtras':
        hasil = getDashboardExtras(args[0] || payload.semesterAktif, args[1] || payload.idUser);
        break;
      case 'getFolderFiles':
        hasil = getFolderFiles(args[0], accessToken);
        break;
      case 'createNewDoc':
        hasil = createNewDoc(args[0], args[1], accessToken);
        break;
      case 'uploadTaskFile':
        hasil = uploadTaskFile(args[0], accessToken);
        break;
      case 'getTaskData':
        hasil = getTaskData(args[0], args[1]);
        break;
      case 'updateTaskStatus':
        hasil = updateTaskStatus(args[0], args[1], args[2]);
        break;
      case 'tambahTugasManual':
        hasil = tambahTugasManual(args[0], args[1], args[2], args[3], args[4]);
        break;
      case 'editTugas':
        hasil = editTugas(args[0], args[1], args[2], args[3], args[4]);
        break;
      case 'hapusTugas':
        hasil = hapusTugas(args[0], args[1]);
        break;
      case 'getEventData':
        hasil = getEventData(args[0]);
        break;
      case 'uploadEvent':
        hasil = uploadEvent(args[0], accessToken);
        break;
      case 'deleteEvent':
        hasil = deleteEvent(args[0], args[1]);
        break;
      case 'updateEventStatus':
        hasil = updateEventStatus(args[0], args[1], args[2]);
        break;
      case 'editEvent':
        hasil = editEvent(args[0], args[1], args[2], args[3], args[4], args[5]);
        break;
      case 'getKalenderData':
        hasil = getKalenderData(args[0]);
        break;
      case 'simpanKalenderBaru':
        hasil = simpanKalenderBaru(args[0], args[1], args[2], args[3], args[4], args[5], args[6]);
        break;
      case 'updateKalender':
        hasil = updateKalender(args[0], args[1], args[2], args[3], args[4], args[5], args[6], args[7]);
        break;
      case 'hapusKalender':
        hasil = hapusKalender(args[0], args[1]);
        break;
      case 'sinkronKeGoogleCalendar':
        hasil = sinkronKeGoogleCalendar(args[0], accessToken);
        break;
      case 'getProfilData':
        hasil = getProfilData(args[0] || payload.idUser);
        break;
      case 'getProfilUserAktif':
        hasil = getProfilUserAktif(emailUser);
        break;
      case 'simpanProfilData':
        hasil = simpanProfilData(args[0]);
        break;
      case 'cekKuotaDrive':
        hasil = cekKuotaDrive(accessToken);
        break;
      case 'getTutorData':
        hasil = getTutorData(args[0], args[1]);
        break;
      case 'tanyaAsistenAi':
        hasil = tanyaAsistenAi(args[0], args[1], args[2]);
        break;
      case 'getAdminDashboardData':
        hasil = getAdminDashboardData(emailUser);
        break;
      case 'adminUpdateUser':
        hasil = adminUpdateUser(emailUser, args[0], args[1], args[2]);
        break;
      case 'adminSimpanBroadcast':
        hasil = adminSimpanBroadcast(emailUser, args[0], args[1], args[2]);
        break;
      case 'adminCekKesehatanSistem':
        hasil = adminCekKesehatanSistem(emailUser);
        break;
      case 'adminTestKirimWa':
        hasil = adminTestKirimWa(emailUser, args[0]);
        break;
      case 'adminTambahEventKurasi':
        hasil = adminTambahEventKurasi(emailUser, args[0]);
        break;
      
      default:
        throw new Error('Action tidak dikenali di Gateway: ' + payload.action);
    }

    return ContentService.createTextOutput(JSON.stringify(hasil))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: error.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

// =========================================================================
// HELPER DRIVE & CALENDAR REST API (AKUN PRIBADI USER)
// =========================================================================
function driveGetOrCreateFolder_(accessToken, folderName, parentId) {
  let q = "mimeType='application/vnd.google-apps.folder' and trashed=false and name='" + folderName.replace(/'/g, "\\'") + "'";
  if (parentId) q += " and '" + parentId + "' in parents";

  const searchUrl = 'https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent(q) + '&fields=files(id,name)';
  const searchRes = UrlFetchApp.fetch(searchUrl, {
    headers: { Authorization: 'Bearer ' + accessToken },
    muteHttpExceptions: true
  });
  const searchJson = JSON.parse(searchRes.getContentText());
  if (searchJson.files && searchJson.files.length > 0) {
    return searchJson.files[0].id;
  }

  const metadata = { name: folderName, mimeType: 'application/vnd.google-apps.folder' };
  if (parentId) metadata.parents = [parentId];

  const createRes = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + accessToken },
    payload: JSON.stringify(metadata),
    muteHttpExceptions: true
  });
  const created = JSON.parse(createRes.getContentText());
  if (!created.id) throw new Error('Gagal membuat folder Drive: ' + createRes.getContentText());
  return created.id;
}

function driveUploadBase64_(accessToken, folderId, fileName, mimeType, base64Data) {
  const boundary = '-------KelakonBoundary314159';
  const metadata = JSON.stringify({ name: fileName, parents: [folderId] });
  const bytes = Utilities.base64Decode(base64Data);

  const part1 = Utilities.newBlob(
    '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + metadata + '\r\n' +
    '--' + boundary + '\r\nContent-Type: ' + (mimeType || 'application/octet-stream') + '\r\n\r\n'
  ).getBytes();
  const part2 = Utilities.newBlob('\r\n--' + boundary + '--').getBytes();
  const bodyBytes = part1.concat(bytes).concat(part2);

  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
    method: 'post',
    contentType: 'multipart/related; boundary=' + boundary,
    headers: { Authorization: 'Bearer ' + accessToken },
    payload: bodyBytes,
    muteHttpExceptions: true
  });
  const fileJson = JSON.parse(res.getContentText());
  if (!fileJson.id) throw new Error('Gagal mengunggah ke Drive: ' + res.getContentText());
  return fileJson.webViewLink || ('https://drive.google.com/file/d/' + fileJson.id + '/view');
}

// =========================================================================
// MODUL SSO, PROFIL & PENGUMUMAN
// =========================================================================
function inisialisasiAwal(emailActive) {
  if (!emailActive) return { status: "NO_EMAIL", message: "Gagal mendeteksi email Google Anda." };

  const data = panggilAPI("BACA_SHEET", "USERS").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][2] && data[i][2].toString().trim().toLowerCase() === emailActive.toLowerCase()) {
      let status = data[i][4];
      if (status === "DITOLAK" || status === "NONAKTIF") {
        return { status: "BLOCKED", message: "Akses Ditolak: Akun Anda " + status };
      } else if (status === "PENDING") {
        return { status: "PENDING", message: "Pendaftaran Anda sedang diverifikasi Admin." };
      } else if (status === "AKTIF") {
        return {
          status: "AKTIF",
          nama: data[i][1],
          email: emailActive,
          userData: {
            id: data[i][0],
            nama: data[i][1],
            email: emailActive,
            folderId: data[i][5],
            role: data[i][6] || "USER",
            pin: data[i][7] || "123456"
          }
        };
      }
    }
  }
  return { status: "UNREGISTERED", email: emailActive };
}

function daftarPenggunaSso(nama, wa, pin, emailActive) {
  const newId = "USR-" + new Date().getTime();
  const pinFinal = pin || "123456";
  panggilAPI("TAMBAH_BARIS", "USERS", {
    dataBaris: [newId, nama, emailActive, "'" + wa, "AKTIF", "", "USER", pinFinal]
  });
  return {
    status: "AKTIF",
    message: "Pendaftaran berhasil! Akun Anda langsung aktif.",
    userData: {
      id: newId,
      nama: nama,
      email: emailActive,
      folderId: "",
      role: "USER",
      pin: pinFinal
    }
  };
}

function getProfilData(uidUser) {
  try {
    if (!uidUser) return null;
    const res = panggilAPI("BACA_SHEET", "PROFIL_PENGGUNA");
    if (!res.sukses || !res.data) return null;

    const uidTarget = uidUser.toString().trim().toLowerCase();
    for (let i = res.data.length - 1; i >= 0; i--) {
      let uidSheet = res.data[i][0] ? res.data[i][0].toString().trim().toLowerCase() : "";
      if (uidSheet === uidTarget) {
        return {
          nama: res.data[i][1] || "",
          noWa: res.data[i][2] || "",
          emailPribadi: res.data[i][3] || "",
          alamat: res.data[i][4] || "",
          prodi: res.data[i][5] || "",
          fakultas: res.data[i][6] || "",
          universitas: res.data[i][7] || "",
          digestAktif: res.data[i][8] || "AKTIF",
          jamDigest: res.data[i][9] || "07:00",
          quietHours: res.data[i][10] || "21:00 - 06:00"
        };
      }
    }
    return null;
  } catch (e) {
    return null;
  }
}

function getProfilUserAktif(emailAktif) {
  try {
    const res = panggilAPI("BACA_SHEET", "PROFIL_PENGGUNA");
    if (!res.sukses || !res.data) return null;
    for (let i = 1; i < res.data.length; i++) {
      if (res.data[i][3] && res.data[i][3].toString().trim().toLowerCase() === emailAktif.toLowerCase()) {
        return {
          id: res.data[i][0],
          namaLengkap: res.data[i][1],
          noWa: res.data[i][2],
          email: res.data[i][3],
          alamat: res.data[i][4],
          prodi: res.data[i][5],
          fakultas: res.data[i][6],
          universitas: res.data[i][7]
        };
      }
    }
    return null;
  } catch (e) {
    return null;
  }
}

function simpanProfilData(payload) {
  if (!payload || !payload.uid) {
    return { sukses: false, pesan: 'ID Pengguna tidak valid.' };
  }

  const uid = String(payload.uid).trim();
  const jamBersih = formatJamSheets_(payload.jamDigest, '07:00');
  const waBersih = String(payload.noWa || '').replace(/^'/, '').trim();
  const pinBaru = String(payload.pinBaru || '').trim();

  if (pinBaru && !/^\d{6}$/.test(pinBaru)) {
    return { sukses: false, pesan: 'PIN baru harus terdiri dari tepat 6 digit angka.' };
  }

  // 1. Simpan ke PROFIL_PENGGUNA
  const profilRows = panggilAPI('BACA_SHEET', 'PROFIL_PENGGUNA').data || [];
  let barisProfil = -1;
  for (let i = 1; i < profilRows.length; i++) {
    if (String(profilRows[i][0]).trim() === uid) {
      barisProfil = i + 1;
      break;
    }
  }

  const dataProfilBaru = [
    uid,
    payload.nama || '',
    waBersih ? "'" + waBersih : '',
    payload.emailPribadi || '',
    payload.alamat || '',
    payload.prodi || '',
    payload.fakultas || '',
    payload.universitas || '',
    payload.digestAktif || 'AKTIF',
    "'" + jamBersih,
    payload.quietHours || '21:00 - 06:00'
  ];

  if (barisProfil > 0) {
    const updates = dataProfilBaru.map((val, idx) => ({
      baris: barisProfil,
      kolom: idx + 1,
      nilai: val
    }));
    panggilAPI('UPDATE_MULTI_SEL', 'PROFIL_PENGGUNA', { updates: updates });
  } else {
    panggilAPI('TAMBAH_BARIS', 'PROFIL_PENGGUNA', { dataBaris: dataProfilBaru });
  }

  // 2. Sinkronkan Nama, WA, dan PIN Baru (jika diisi) ke sheet USERS
  const userRows = panggilAPI('BACA_SHEET', 'USERS').data || [];
  for (let i = 1; i < userRows.length; i++) {
    if (String(userRows[i][0]).trim() === uid) {
      const userUpdates = [
        { baris: i + 1, kolom: 2, nilai: payload.nama || userRows[i][1] },
        { baris: i + 1, kolom: 4, nilai: waBersih ? "'" + waBersih : '' }
      ];
      if (pinBaru) {
        userUpdates.push({ baris: i + 1, kolom: 8, nilai: "'" + pinBaru });
      }
      panggilAPI('UPDATE_MULTI_SEL', 'USERS', { updates: userUpdates });
      break;
    }
  }

  return {
    sukses: true,
    pinDiubah: Boolean(pinBaru),
    pesan: pinBaru ? 'Profil dan PIN kunci layar baru berhasil disimpan.' : 'Data profil berhasil diperbarui.'
  };
}

function bacaSkemaBroadcast_() {
  const sheetData = panggilAPI('BACA_SHEET', 'BROADCAST').data || [];
  const headers = (sheetData[0] || []).map(h => String(h || '').trim().toUpperCase());
  const idxJudul = headers.findIndex(h => h.includes('JUDUL') || h.includes('TITLE'));
  const idxPesan = headers.findIndex(h => h.includes('PESAN') || h.includes('ISI') || h.includes('MESSAGE'));
  const idxStatus = headers.findIndex(h => h.includes('STATUS'));

  return {
    sheetData: sheetData,
    colJudul: idxJudul !== -1 ? idxJudul : 0,
    colPesan: idxPesan !== -1 ? idxPesan : 1,
    colStatus: idxStatus !== -1 ? idxStatus : 2
  };
}

function getPengumumanGlobal() {
  const { sheetData, colJudul, colPesan, colStatus } = bacaSkemaBroadcast_();
  if (sheetData.length < 2) return { tampilkan: false, judul: '', pesan: '' };

  const row = sheetData[1] || [];
  const judul = String(row[colJudul] || '').trim();
  const pesan = String(row[colPesan] || '').trim();
  const statusRaw = row[colStatus] !== undefined ? String(row[colStatus]).trim().toUpperCase() : '';

  const isAktif = statusRaw ? (statusRaw === 'AKTIF') : Boolean(judul || pesan);
  return (isAktif && (judul || pesan))
    ? { tampilkan: true, judul: judul, pesan: pesan }
    : { tampilkan: false, judul: '', pesan: '' };
}

// =========================================================================
// MODUL MATKUL & DASHBOARD
// =========================================================================
function getMatkulData(semesterAktif, idUser) {
  semesterAktif = semesterAktif || 'Semester 1';
  const data = panggilAPI("BACA_SHEET", "MATA_KULIAH").data;
  if (!data || data.length === 0) return [];

  const headers = data.shift();
  const idUserIdx = headers.findIndex(h => h.toString().toUpperCase() === "ID_USER");
  const semIdx = headers.findIndex(h => h.toString().toUpperCase() === "SEMESTER");

  return data.filter(row => {
    let isMilikUser = (idUserIdx !== -1 && idUser) ? (row[idUserIdx] === idUser) : true;
    let isSemSesuai = (semIdx !== -1) ? (row[semIdx] === semesterAktif) : true;
    return isMilikUser && isSemSesuai && row[0] !== "";
  });
}

function tambahMatkulBaru(formData, idUser, semesterAktif, accessToken) {
  if (!idUser) throw new Error("Akses ditolak: User belum login.");
  semesterAktif = semesterAktif || 'Semester 1';
  const idMatkul = "MK-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMddHHmmss");

  const appFolderId = driveGetOrCreateFolder_(accessToken, "Kelakon Workspace", null);
  const semFolderId = driveGetOrCreateFolder_(accessToken, semesterAktif, appFolderId);
  const newFolderId = driveGetOrCreateFolder_(accessToken, idMatkul + " - " + formData.nama, semFolderId);

  let newRow = [idUser, idMatkul, formData.nama, formData.dosen, formData.jadwal, formData.sks, newFolderId, "", formData.ruang, semesterAktif];
  panggilAPI("TAMBAH_BARIS", "MATA_KULIAH", { dataBaris: newRow });
  return { success: true, message: "Mata Kuliah berhasil ditambahkan ke Database & Drive pribadi Anda!" };
}

function updateJadwalMatkul(idMatkul, waktuBaru, ruanganBaru, idUser) {
  const data = panggilAPI("BACA_SHEET", "MATA_KULIAH").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === idMatkul && data[i][0] === idUser) {
      panggilAPI("UPDATE_MULTI_SEL", "MATA_KULIAH", {
        updates: [{ baris: i + 1, kolom: 5, nilai: waktuBaru }, { baris: i + 1, kolom: 9, nilai: ruanganBaru }]
      });
      return "Jadwal berhasil diperbarui!";
    }
  }
  throw new Error("Mata kuliah tidak ditemukan.");
}

function hapusJadwal(idMatkul, idUser) {
  const data = panggilAPI("BACA_SHEET", "MATA_KULIAH").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === idMatkul && data[i][0] === idUser) {
      panggilAPI("UPDATE_MULTI_SEL", "MATA_KULIAH", {
        updates: [{ baris: i + 1, kolom: 5, nilai: "" }, { baris: i + 1, kolom: 9, nilai: "" }]
      });
      return "Jadwal berhasil dihapus!";
    }
  }
  throw new Error("Mata kuliah tidak ditemukan.");
}

function getDashboardExtras(semesterAktif, idUser) {
  semesterAktif = semesterAktif || 'Semester 1';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const hariIni = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][today.getDay()];

  const db = panggilAPI("BACA_BANYAK_SHEET", "", { sheetNames: ["MATA_KULIAH", "TUGAS_MATERI", "EVENT_SEMINAR"] }).data;

  const mapMatkul = {}; const todaySchedule = [];
  if (db["MATA_KULIAH"].length > 0) {
    const dataMatkul = db["MATA_KULIAH"]; const headerMatkul = dataMatkul.shift();
    const idUserIdx = headerMatkul.findIndex(h => h.toString().toUpperCase() === "ID_USER");
    const semIdx = headerMatkul.findIndex(h => h.toString().toUpperCase() === "SEMESTER");

    dataMatkul.forEach(row => {
      if ((idUserIdx === -1 || row[idUserIdx] === idUser) && (semIdx === -1 || row[semIdx] === semesterAktif)) {
        if (row[1]) mapMatkul[row[1]] = row[2];
        let jdw = row[4] ? String(row[4]).toLowerCase() : "";
        if (row[1] && jdw.includes(hariIni.toLowerCase())) {
          todaySchedule.push({ id: row[1], matkul: row[2], waktu: row[4], ruangan: row[8] || "-" });
        }
      }
    });
  }

  const urgentTasks = []; let tugasAktif = 0; let tugasSelesai = 0;
  if (db["TUGAS_MATERI"].length > 0) {
    const dataTugas = db["TUGAS_MATERI"]; const headerTugas = dataTugas.shift();
    const idUserIdx = headerTugas.findIndex(h => h.toString().toUpperCase() === "ID_USER");
    const semIdx = headerTugas.findIndex(h => h.toString().toUpperCase() === "SEMESTER");

    dataTugas.forEach(row => {
      if ((idUserIdx === -1 || row[idUserIdx] === idUser) && (semIdx === -1 || row[semIdx] === semesterAktif)) {
        if (row[4] === "Tugas") {
          if (row[6] === "Selesai") tugasSelesai++;
          else {
            tugasAktif++;
            let dl = new Date(row[5]); dl.setHours(0, 0, 0, 0);
            let diff = Math.ceil((dl - today) / 86400000);
            if (!isNaN(diff) && diff <= 3) urgentTasks.push({ nama: row[3], matkul: mapMatkul[row[2]] || "Umum", sisaHari: diff });
          }
        }
      }
    });
  }

  const urgentEvents = [];
  if (db["EVENT_SEMINAR"].length > 1) {
    for (let i = 1; i < db["EVENT_SEMINAR"].length; i++) {
      const row = db["EVENT_SEMINAR"][i];
      if (row[0] === idUser && row[2] && row[4] && row[6] !== "Selesai") {
        let tglMulai = new Date(row[4]); tglMulai.setHours(0, 0, 0, 0);
        let diff = Math.ceil((tglMulai - today) / 86400000);
        if (!isNaN(diff) && diff >= 0 && diff <= 7) {
          urgentEvents.push({ nama: row[2], kategori: row[3] || "Event", sisaHari: diff });
        }
      }
    }
  }
  todaySchedule.sort((a, b) => {
  const ambilMenit = (teks) => {
    const m = String(teks || '').match(/(\d{1,2})[:.](\d{2})/);
    return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : 9999;
  };
  return ambilMenit(a.waktu) - ambilMenit(b.waktu);
});
  return {
    urgentTasks: urgentTasks,
    todaySchedule: todaySchedule,
    hariIni: hariIni,
    tugasAktif: tugasAktif,
    tugasSelesai: tugasSelesai,
    urgentEvents: urgentEvents
  };
}

// =========================================================================
// MODUL TUGAS, EVENT, KALENDER & TUTOR AI
// =========================================================================
function getFolderFiles(folderId, accessToken) {
  if (!folderId) return [];
  const q = "'" + folderId + "' in parents and trashed=false";
  const url = 'https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent(q) + '&fields=files(id,name,mimeType,webViewLink)';
  const res = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + accessToken },
    muteHttpExceptions: true
  });
  const json = JSON.parse(res.getContentText());
  return (json.files || []).map(f => ({
    name: f.name,
    url: f.webViewLink || ('https://drive.google.com/file/d/' + f.id + '/view'),
    type: f.mimeType || ''
  }));
}

function createNewDoc(folderId, docTitle, accessToken) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files?fields=id,webViewLink', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + accessToken },
    payload: JSON.stringify({
      name: docTitle,
      mimeType: 'application/vnd.google-apps.document',
      parents: [folderId]
    }),
    muteHttpExceptions: true
  });
  const doc = JSON.parse(res.getContentText());
  if (!doc.id) throw new Error('Gagal membuat Google Doc: ' + res.getContentText());
  return doc.webViewLink || ('https://docs.google.com/document/d/' + doc.id + '/edit');
}

function uploadTaskFile(formObject, accessToken) {
  if (!formObject.idUser) throw new Error("Akses ditolak. Silakan login ulang.");
  let fileUrl = formObject.linkDrive || "";

  if (formObject.fileData) {
    const base64Data = formObject.fileData.split(',')[1];
    fileUrl = driveUploadBase64_(accessToken, formObject.folderId, formObject.fileName, formObject.fileMimeType, base64Data);
  }

  const dataTugas = panggilAPI("BACA_SHEET", "TUGAS_MATERI").data;
  const headers = dataTugas.length > 0 ? dataTugas[0] : [];
  const semIdx = headers.findIndex(h => h.toString().toUpperCase() === "SEMESTER");

  let newRow = [formObject.idUser, "TG-" + new Date().getTime(), formObject.idMatkul, formObject.namaItem, formObject.kategori, formObject.deadline, "To-Do", fileUrl];
  if (semIdx !== -1 && formObject.semesterAktif) {
    for (let i = newRow.length; i <= semIdx; i++) newRow.push("");
    newRow[semIdx] = formObject.semesterAktif;
  }

  panggilAPI("TAMBAH_BARIS", "TUGAS_MATERI", { dataBaris: newRow });
  return "File berhasil diunggah ke Drive pribadi Anda!";
}

function getTaskData(semesterAktif, idUser) {
  const db = panggilAPI("BACA_BANYAK_SHEET", "", { sheetNames: ["MATA_KULIAH", "TUGAS_MATERI"] }).data;
  const mapMatkul = {};
  if (db["MATA_KULIAH"].length > 0) db["MATA_KULIAH"].forEach(r => { if (r[1]) mapMatkul[r[1]] = r[2]; });

  const tasks = [];
  if (db["TUGAS_MATERI"].length > 1) {
    const dataTugas = db["TUGAS_MATERI"]; const headers = dataTugas.shift();
    const idUserIdx = headers.findIndex(h => h.toString().toUpperCase() === "ID_USER");
    const semIdx = headers.findIndex(h => h.toString().toUpperCase() === "SEMESTER");

    dataTugas.forEach(r => {
      if ((idUserIdx === -1 || r[idUserIdx] === idUser) && (semIdx === -1 || r[semIdx] === (semesterAktif || 'Semester 1'))) {
        if (r[4] === "Tugas") tasks.push({ id: r[1], matkul: mapMatkul[r[2]] || "Umum", nama: r[3], deadline: String(r[5]), status: r[6] || "To-Do", url: r[7] });
      }
    });
  }
  return tasks;
}

function updateTaskStatus(taskId, newStatus, idUser) {
  const data = panggilAPI("BACA_SHEET", "TUGAS_MATERI").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === taskId && data[i][0] === idUser) {
      panggilAPI("UPDATE_MULTI_SEL", "TUGAS_MATERI", { updates: [{ baris: i + 1, kolom: 7, nilai: newStatus }] });
      return "Status diupdate!";
    }
  }
  throw new Error("Tugas tidak ditemukan.");
}

function tambahTugasManual(idMatkul, namaTugas, deadline, semesterAktif, idUser) {
  const dataTugas = panggilAPI("BACA_SHEET", "TUGAS_MATERI").data;
  const headers = dataTugas.length > 0 ? dataTugas[0] : [];
  const semIdx = headers.findIndex(h => h.toString().toUpperCase() === "SEMESTER");

  let newRow = [idUser, "TG-" + new Date().getTime(), idMatkul, namaTugas, "Tugas", deadline, "To-Do", ""];
  if (semIdx !== -1 && semesterAktif) {
    for (let i = newRow.length; i <= semIdx; i++) newRow.push("");
    newRow[semIdx] = semesterAktif;
  }

  panggilAPI("TAMBAH_BARIS", "TUGAS_MATERI", { dataBaris: newRow });
  return "Tugas berhasil ditambahkan!";
}

function editTugas(taskId, idMatkul, namaTugas, deadline, idUser) {
  const data = panggilAPI("BACA_SHEET", "TUGAS_MATERI").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === taskId && data[i][0] === idUser) {
      panggilAPI("UPDATE_MULTI_SEL", "TUGAS_MATERI", { updates: [{ baris: i + 1, kolom: 3, nilai: idMatkul }, { baris: i + 1, kolom: 4, nilai: namaTugas }, { baris: i + 1, kolom: 6, nilai: deadline }] });
      return "Tugas diperbarui!";
    }
  }
}

function hapusTugas(taskId, idUser) {
  const data = panggilAPI("BACA_SHEET", "TUGAS_MATERI").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === taskId && data[i][0] === idUser) {
      panggilAPI("HAPUS_BARIS", "TUGAS_MATERI", { baris: i + 1 });
      return "Tugas dihapus!";
    }
  }
}

function getEventData(idUser) {
  const data = panggilAPI("BACA_SHEET", "EVENT_SEMINAR").data;
  const events = [];
  for (let i = 1; i < data.length; i++) {
    if (idUser && data[i][0] !== idUser && data[i][0] !== 'GLOBAL') continue;
    if (data[i][1]) events.push({ id: data[i][1], nama: data[i][2], kategori: data[i][3], tanggal: String(data[i][4]), waktuTempat: data[i][5] || "", status: data[i][6] || "", urlPamflet: data[i][7] || "", linkDaftar: data[i][8] || "", tanggalSelesai: String(data[i][9]) });
  }
  return events.reverse();
}

function uploadEvent(formObject, accessToken) {
  if (!formObject.idUser) throw new Error("Akses ditolak.");
  const appFolderId = driveGetOrCreateFolder_(accessToken, "Kelakon Workspace", null);
  const eventFolderId = driveGetOrCreateFolder_(accessToken, "Penunjang Akademik", appFolderId);

  let fileUrl = "";
  if (formObject.fileData) {
    const base64Data = formObject.fileData.split(',')[1];
    fileUrl = driveUploadBase64_(accessToken, eventFolderId, formObject.fileName, formObject.fileMimeType, base64Data);
  }

  panggilAPI("TAMBAH_BARIS", "EVENT_SEMINAR", {
    dataBaris: [formObject.idUser, "EV-" + new Date().getTime(), formObject.namaEvent, formObject.kategori, formObject.tanggal, formObject.waktuTempat, "Akan Datang", fileUrl, formObject.linkDaftar || "", formObject.tanggalSelesai || ""]
  });
  return "Event berhasil ditambahkan!";
}

function deleteEvent(eventId, idUser) {
  const data = panggilAPI("BACA_SHEET", "EVENT_SEMINAR").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === eventId && data[i][0] === idUser) { panggilAPI("HAPUS_BARIS", "EVENT_SEMINAR", { baris: i + 1 }); return "Event dihapus!"; }
  }
}

function updateEventStatus(eventId, statusBaru, idUser) {
  const data = panggilAPI("BACA_SHEET", "EVENT_SEMINAR").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === eventId && data[i][0] === idUser) {
      panggilAPI("UPDATE_MULTI_SEL", "EVENT_SEMINAR", { updates: [{ baris: i + 1, kolom: 7, nilai: statusBaru }] });
      return "Status diperbarui!";
    }
  }
}

function editEvent(eventId, namaBaru, waktuTempatBaru, linkBaru, statusBaru, idUser) {
  const data = panggilAPI("BACA_SHEET", "EVENT_SEMINAR").data;
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === eventId && data[i][0] === idUser) {
      panggilAPI("UPDATE_MULTI_SEL", "EVENT_SEMINAR", { updates: [{ baris: i + 1, kolom: 3, nilai: namaBaru }, { baris: i + 1, kolom: 6, nilai: waktuTempatBaru }, { baris: i + 1, kolom: 7, nilai: statusBaru }, { baris: i + 1, kolom: 9, nilai: linkBaru }] });
      return "Event diperbarui!";
    }
  }
}

function getKalenderData(idUser) {
  const data = panggilAPI("BACA_SHEET", "KALENDER_AKADEMIK").data;
  if (data.length <= 1) return [];
  const headers = data.shift();
  const idUserIdx = headers.findIndex(h => h.toString().toUpperCase() === "ID_USER");

  return data.filter(row => idUserIdx !== -1 && row[idUserIdx] === idUser && row[2] !== "")
    .map((row, index) => ({
      id: index + 2,
      semester: row[1] || "",
      kegiatan: row[2] || "",
      tanggal: row[3] || "",
      tipe: row[4] || "",
      tglMulai: String(row[5] || ""),
      tglSelesai: String(row[6] || "")
    }));
}

function simpanKalenderBaru(semester, kegiatan, tanggalTeks, tipe, tglMulai, tglSelesai, idUser) {
  if (!idUser) throw new Error("Akses ditolak: User belum login.");
  panggilAPI("TAMBAH_BARIS", "KALENDER_AKADEMIK", {
    dataBaris: [idUser, semester, kegiatan, tanggalTeks, tipe, tglMulai, tglSelesai]
  });
  return "Agenda berhasil ditambahkan ke kalender pribadi Anda!";
}

function updateKalender(barisId, semester, kegiatan, tanggalTeks, tipe, tglMulai, tglSelesai, idUser) {
  panggilAPI("UPDATE_MULTI_SEL", "KALENDER_AKADEMIK", {
    updates: [
      { baris: barisId, kolom: 2, nilai: semester },
      { baris: barisId, kolom: 3, nilai: kegiatan },
      { baris: barisId, kolom: 4, nilai: tanggalTeks },
      { baris: barisId, kolom: 5, nilai: tipe },
      { baris: barisId, kolom: 6, nilai: tglMulai },
      { baris: barisId, kolom: 7, nilai: tglSelesai }
    ]
  });
  return "Agenda diperbarui!";
}

function hapusKalender(barisId, idUser) {
  panggilAPI("HAPUS_BARIS", "KALENDER_AKADEMIK", { baris: barisId });
  return "Agenda dihapus!";
}

function sinkronKeGoogleCalendar(idUser, accessToken) {
  const db = panggilAPI("BACA_BANYAK_SHEET", "", { sheetNames: ["EVENT_SEMINAR", "TUGAS_MATERI", "KALENDER_AKADEMIK"] }).data;
  const calUrl = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

  const parseTanggalCal_ = (val) => {
    if (!val) return null;
    let ymd = '';
    if (val instanceof Date && !isNaN(val.getTime())) {
      ymd = Utilities.formatDate(val, 'GMT+7', 'yyyy-MM-dd');
    } else {
      const str = String(val).trim();
      if (!str) return null;
      if (str.includes('T') || str.includes('GMT')) {
        const d = new Date(str);
        if (isNaN(d.getTime())) return null;
        ymd = Utilities.formatDate(d, 'GMT+7', 'yyyy-MM-dd');
      } else {
        const m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (m) {
          ymd = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
        } else {
          const d = new Date(str);
          if (isNaN(d.getTime())) return null;
          ymd = Utilities.formatDate(d, 'GMT+7', 'yyyy-MM-dd');
        }
      }
    }
    const parts = ymd.split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
  };

  const kirimEventCal = (summary, startDateStr, endDateStr) => {
    const startObj = parseTanggalCal_(startDateStr);
    if (!startObj) return;
    const startIso = Utilities.formatDate(startObj, 'GMT+7', 'yyyy-MM-dd');

    let endObj = parseTanggalCal_(endDateStr);
    if (!endObj || endObj.getTime() < startObj.getTime()) {
      endObj = new Date(startObj.getTime());
    }
    // Exclusive end date Google Calendar (+1 hari agar tanggal awal, tengah, s.d. akhir terblokir penuh)
    endObj.setDate(endObj.getDate() + 1);
    const endIso = Utilities.formatDate(endObj, 'GMT+7', 'yyyy-MM-dd');

    UrlFetchApp.fetch(calUrl, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + accessToken },
      payload: JSON.stringify({
        summary: summary,
        start: { date: startIso },
        end: { date: endIso }
      }),
      muteHttpExceptions: true
    });
  };

  if (db["EVENT_SEMINAR"] && db["EVENT_SEMINAR"].length > 1) {
    db["EVENT_SEMINAR"].slice(1).forEach(row => {
      if ((row[0] === idUser || row[0] === "GLOBAL") && row[2] && row[4]) {
        kirimEventCal("🎟️ " + row[2], row[4], row[9]);
      }
    });
  }

  if (db["TUGAS_MATERI"] && db["TUGAS_MATERI"].length > 1) {
    db["TUGAS_MATERI"].slice(1).forEach(row => {
      if (row[0] === idUser && row[4] === "Tugas" && row[6] !== "Selesai" && row[5]) {
        kirimEventCal("🚨 DL: " + row[3], row[5], row[5]);
      }
    });
  }

  if (db["KALENDER_AKADEMIK"] && db["KALENDER_AKADEMIK"].length > 1) {
    db["KALENDER_AKADEMIK"].slice(1).forEach(row => {
      if (row[0] === idUser && row[2] && row[5]) {
        kirimEventCal("🏛️ " + row[2], row[5], row[6]);
      }
    });
  }

  return "Sinkronisasi ke Google Calendar pribadi berhasil!";
}

function cekKuotaDrive(accessToken) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota', {
    headers: { Authorization: 'Bearer ' + accessToken },
    muteHttpExceptions: true
  });
  const json = JSON.parse(res.getContentText());
  const quota = json.storageQuota || {};
  const bytes = Number(quota.usage || 0);
  const tBytes = Number(quota.limit || 0);
  if (!tBytes) return { batas: false, teks: "Penyimpanan Unlimited (Workspace)" };
  const persen = Math.round((bytes / tBytes) * 100);
  return {
    batas: true,
    terpakai: (bytes / 1073741824).toFixed(2),
    total: (tBytes / 1073741824).toFixed(2),
    persen: persen,
    teks: `Terpakai ${(bytes / 1073741824).toFixed(2)} GB dari ${(tBytes / 1073741824).toFixed(2)} GB (${persen}%)`
  };
}

function getTutorData(semesterAktif, idUser) {
  const data = panggilAPI("BACA_SHEET", "TUTOR_AI").data;
  if (data.length <= 1) return [];
  const headers = data.shift();
  const semIdx = headers.findIndex(h => h.toString().toUpperCase() === "SEMESTER");
  const idUserIdx = headers.findIndex(h => h.toString().toUpperCase() === "ID_USER");

  return data.filter(r =>
    (idUserIdx !== -1 && r[idUserIdx] === idUser) &&
    (semIdx === -1 || r[semIdx] === (semesterAktif || 'Semester 1')) && r[1]
  ).map(r => ({ matkul: String(r[1]), link: String(r[2]) }));
}
// =========================================================================
// MODUL SMART DIGEST & QUIET HOURS (WHATSAPP FONNTE - ANTI-FOMO)
// =========================================================================
function jalankanSmartDigestHarian() {
  const fonnteToken = PropertiesService.getScriptProperties().getProperty('FONNTE_TOKEN');
  if (!fonnteToken) return;

  const bulanIndo = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hariIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  const sekarang = new Date();
  const jamSekarang = Utilities.formatDate(sekarang, 'GMT+7', 'HH') + ':00';
  const jamAngka = Number(Utilities.formatDate(sekarang, 'GMT+7', 'H'));
  const hariIni = hariIndo[sekarang.getDay()];

  // Tanggal hari ini pukul 00:00 WIB untuk hitung selisih H-x secara akurat
  const ymdHariIni = Utilities.formatDate(sekarang, 'GMT+7', 'yyyy-MM-dd').split('-');
  const todayMidnight = new Date(Number(ymdHariIni[0]), Number(ymdHariIni[1]) - 1, Number(ymdHariIni[2]), 0, 0, 0);
  const labelTanggalHariIni = `${hariIni}, ${ymdHariIni[2]} ${bulanIndo[Number(ymdHariIni[1]) - 1]} ${ymdHariIni[0]}`;

  let judulBriefing = 'Briefing Pagi';
  if (jamAngka >= 11 && jamAngka < 15) judulBriefing = 'Ringkasan Siang';
  else if (jamAngka >= 15 && jamAngka < 18) judulBriefing = 'Briefing Sore';
  else if (jamAngka >= 18 || jamAngka < 4) judulBriefing = 'Rekap Malam';

  const parseTanggalWib_ = (val) => {
    if (!val) return null;
    let ymd = '';
    if (val instanceof Date && !isNaN(val.getTime())) {
      ymd = Utilities.formatDate(val, 'GMT+7', 'yyyy-MM-dd');
    } else {
      const str = String(val).trim();
      if (!str) return null;
      if (str.includes('T') || str.includes('GMT')) {
        const d = new Date(str);
        if (isNaN(d.getTime())) return null;
        ymd = Utilities.formatDate(d, 'GMT+7', 'yyyy-MM-dd');
      } else {
        const m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (m) {
          ymd = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
        } else {
          const d = new Date(str);
          if (isNaN(d.getTime())) return null;
          ymd = Utilities.formatDate(d, 'GMT+7', 'yyyy-MM-dd');
        }
      }
    }
    const p = ymd.split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 0, 0, 0);
  };

  const formatTanggalPendek_ = (dateObj) => {
    if (!dateObj) return '-';
    const d = String(dateObj.getDate()).padStart(2, '0');
    const b = bulanIndo[dateObj.getMonth()];
    const y = dateObj.getFullYear();
    return `${d} ${b} ${y}`;
  };

  const daftarTips = [
    'Pecah tugas yang terasa berat menjadi blok fokus 25 menit dengan jeda istirahat mata 5 menit di Dashboard Kelakon.edu.',
    'Selalu buka Kelakon.edu menggunakan satu akun Google yang sama agar folder materi kuliah di Drive tetap terpusat.',
    'Manfaatkan fitur Asisten Belajar AI untuk merangkum materi panjang atau membuat soal latihan sebelum ujian.',
    'Jaga ritme tidur dan hindari begadang menjelang tenggat tugas agar konsentrasi tetap optimal.'
  ];
  const tipsHariIni = daftarTips[sekarang.getDate() % daftarTips.length];

  const db = panggilAPI('BACA_BANYAK_SHEET', '', {
    sheetNames: ['PROFIL_PENGGUNA', 'MATA_KULIAH', 'TUGAS_MATERI', 'EVENT_SEMINAR', 'KALENDER_AKADEMIK']
  }).data;

  const profilList = (db['PROFIL_PENGGUNA'] || []).slice(1);
  const matkulList = (db['MATA_KULIAH'] || []).slice(1);
  const tugasList = (db['TUGAS_MATERI'] || []).slice(1);
  const eventList = (db['EVENT_SEMINAR'] || []).slice(1);
  const kalenderList = (db['KALENDER_AKADEMIK'] || []).slice(1);

  profilList.forEach(p => {
    const uid = String(p[0] || '').trim();
    const namaLengkap = String(p[1] || 'Mahasiswa').trim();
    const namaPanggilan = namaLengkap.split(' ')[0];
    const noWa = p[2] ? String(p[2]).replace(/^'/, '').trim() : '';
    const digestAktif = String(p[8] || 'AKTIF').trim().toUpperCase();
    const jamDigest = formatJamSheets_(p[9], '07:00');
    const quietHours = String(p[10] || '21:00 - 06:00').trim();

    if (!uid || !noWa || digestAktif !== 'AKTIF') return;
    if (jamDigest !== jamSekarang) return;

    // Cek Quiet Hours
    const [mulaiQuiet, selesaiQuiet] = quietHours.split('-').map(s => Number(s.trim().split(':')[0]));
    if (!isNaN(mulaiQuiet) && !isNaN(selesaiQuiet)) {
      const sedangQuiet = mulaiQuiet > selesaiQuiet
        ? (jamAngka >= mulaiQuiet || jamAngka < selesaiQuiet)
        : (jamAngka >= mulaiQuiet && jamAngka < selesaiQuiet);
      if (sedangQuiet) return;
    }

    // Peta ID_MATKUL -> NAMA_MATKUL
    const mapMatkul = {};
    matkulList.forEach(m => {
      if (m[0] === uid && m[1]) mapMatkul[m[1]] = m[2];
    });

    // 1. Jadwal Kuliah Hari Ini (diurutkan berdasarkan jam mulai)
    const ambilMenit = (teks) => {
      const m = String(teks || '').match(/(\d{1,2})[:.](\d{2})/);
      return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : 9999;
    };
    const jadwalHariIni = matkulList
      .filter(m => m[0] === uid && m[4] && String(m[4]).toLowerCase().includes(hariIni.toLowerCase()))
      .sort((a, b) => ambilMenit(a[4]) - ambilMenit(b[4]))
      .map(m => {
        const ruang = String(m[8] || '').replace(/,\s*size:\s*\d+/gi, '').replace(/\s*\[[^\]]+\]\s*/g, '').trim();
        return `• *${m[2]}*\n   ⏰ ${m[4]}${ruang ? ' • 📍 ' + ruang : ''}`;
      });

    // 2. Radar Tugas Aktif (diurutkan dari yang terlewat / paling dekat)
    const tugasTerurut = tugasList
      .filter(t => t[0] === uid && t[4] === 'Tugas' && t[6] !== 'Selesai')
      .map(t => {
        const dlObj = parseTanggalWib_(t[5]);
        const diffHari = dlObj ? Math.round((dlObj.getTime() - todayMidnight.getTime()) / 86400000) : 999;
        return {
          matkul: mapMatkul[t[2]] || 'Umum',
          judul: t[3],
          dlObj: dlObj,
          diffHari: diffHari
        };
      })
      .sort((a, b) => a.diffHari - b.diffHari)
      .slice(0, 5)
      .map(t => {
        const tglStr = formatTanggalPendek_(t.dlObj);
        let badge = `📌 *[H-${t.diffHari} • ${tglStr}]*`;
        if (!t.dlObj) badge = `📌 *[TANPA TENGGAT]*`;
        else if (t.diffHari < 0) badge = `❌ *[TERLEWAT • ${tglStr}]*`;
        else if (t.diffHari === 0) badge = `🚨 *[HARI INI • ${tglStr}]*`;
        else if (t.diffHari <= 3) badge = `⚠️ *[H-${t.diffHari} • ${tglStr}]*`;

        return `${badge} — ${t.matkul}\n   📝 ${t.judul}`;
      });

    // 3. Event & Penunjang Kuliah (sedang berlangsung atau H-0 s.d. H-7)
    const agendaEvent = eventList
      .filter(ev => (ev[0] === uid || ev[0] === 'GLOBAL') && ev[2] && ev[6] !== 'Selesai')
      .map(ev => {
        const tglObj = parseTanggalWib_(ev[4]);
        const diff = tglObj ? Math.round((tglObj.getTime() - todayMidnight.getTime()) / 86400000) : 999;
        return { nama: ev[2], kategori: ev[3] || 'Event', tempat: ev[5] || '', status: ev[6], tglObj: tglObj, diff: diff };
      })
      .filter(ev => ev.status === 'Berlangsung' || (ev.diff >= 0 && ev.diff <= 7))
      .slice(0, 3)
      .map(ev => {
        const label = ev.status === 'Berlangsung'
          ? '🟢 *[BERLANGSUNG]*'
          : (ev.diff === 0 ? `🔥 *[HARI INI • ${formatTanggalPendek_(ev.tglObj)}]*` : `⏳ *[H-${ev.diff} • ${formatTanggalPendek_(ev.tglObj)}]*`);
        return `${label} ${ev.nama}${ev.tempat ? `\n   📍 ${ev.tempat}` : ''}`;
      });

    // 4. Info Kalender Akademik (sedang berlangsung atau mulai <= 14 hari ke depan)
    const agendaKalender = kalenderList
      .filter(k => k[0] === uid && k[2])
      .map(k => {
        const mulai = parseTanggalWib_(k[5]);
        const selesai = parseTanggalWib_(k[6]) || mulai;
        const diffMulai = mulai ? Math.round((mulai.getTime() - todayMidnight.getTime()) / 86400000) : 999;
        const berlangsung = mulai && selesai && todayMidnight >= mulai && todayMidnight <= selesai;
        return { kegiatan: k[2], teksTanggal: k[3] || formatTanggalPendek_(mulai), berlangsung: berlangsung, diffMulai: diffMulai };
      })
      .filter(k => k.berlangsung || (k.diffMulai >= 0 && k.diffMulai <= 14))
      .slice(0, 3)
      .map(k => {
        const tag = k.berlangsung ? '🏛️ *[SEDANG BERLANGSUNG]*' : `🗓️ *[H-${k.diffMulai}]*`;
        return `${tag} ${k.kegiatan}\n   📅 ${k.teksTanggal}`;
      });

    const bagianPesan = [
      `Halo *${namaPanggilan}*! 👋`,
      `Ini *${judulBriefing} Kelakon.edu* untukmu agar tidak perlu bolak-balik mengecek grup chat.`,
      `📅 *${labelTanggalHariIni}*`,
      ``,
      `📋 *JADWAL KULIAH HARI INI:*`,
      jadwalHariIni.length > 0 ? jadwalHariIni.join('\n') : `_Tidak ada jadwal kuliah hari ini. Waktunya mandiri atau istirahat! ☕_`,
      ``,
      `🎯 *RADAR TUGAS AKTIF:*`,
      tugasTerurut.length > 0 ? tugasTerurut.join('\n') : `_Aman! Semua tugas terkendali. 🎉_`,
      ``,
      `🎟️ *EVENT & PENUNJANG KULIAH:*`,
      agendaEvent.length > 0 ? agendaEvent.join('\n') : `_Belum ada agenda seminar/event terdekat._`
    ];

    if (agendaKalender.length > 0) {
      bagianPesan.push(``, `🏛️ *KALENDER AKADEMIK:*`, agendaKalender.join('\n'));
    }

    bagianPesan.push(
      ``,
      `💡 *Tips Fokus:* ${tipsHariIni}`,
      ``,
      `Semangat dan selamat beraktivitas! 🚀`,
      `_Mode Quiet Hours aktif (${quietHours} WIB)._`
    );

    UrlFetchApp.fetch('https://api.fonnte.com/send', {
      method: 'post',
      headers: { Authorization: fonnteToken },
      payload: { target: noWa, message: bagianPesan.join('\n') },
      muteHttpExceptions: true
    });
  });
}
// =========================================================================
// MODUL ASISTEN BELAJAR & PEMECAH TUGAS AI (GEMINI API)
// =========================================================================
function tanyaAsistenAi(mode, namaMatkul, teksInput) {
  if (!teksInput || String(teksInput).trim().length < 5) {
    throw new Error('Teks materi atau instruksi tugas terlalu singkat.');
  }

  const konteksMatkul = namaMatkul ? `Mata Kuliah: ${namaMatkul}\n` : '';
  let instruksi = '';

  if (mode === 'ringkas') {
    instruksi = 'Ringkas catatan materi kuliah berikut menjadi poin-poin inti yang mudah dipelajari dalam bahasa Indonesia yang jelas:\n\n';
  } else if (mode === 'kuis') {
    instruksi = 'Buatkan 3 soal latihan pemahaman beserta kunci jawaban singkat berdasarkan materi berikut dalam bahasa Indonesia:\n\n';
  } else {
    instruksi = 'Pecah tugas kuliah yang terasa berat berikut menjadi 4 sampai 5 langkah kerja kecil yang ringan, bertahap, dan mudah langsung dikerjakan (lengkap dengan estimasi waktu tiap langkah) dalam bahasa Indonesia:\n\n';
  }

  const hasil = panggilGeminiDenganFallback_(konteksMatkul + instruksi + String(teksInput).trim());
  return {
    sukses: true,
    model: hasil.model,
    jawaban: hasil.jawaban
  };
}

function formatJamSheets_(val, defaultJam = '07:00') {
  if (!val) return defaultJam;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, 'Asia/Jakarta', 'HH:mm');
  }
  const str = String(val).replace(/^'/, '').trim();
  if (!str) return defaultJam;
  if (str.includes('T') || str.startsWith('1899')) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return Utilities.formatDate(d, 'Asia/Jakarta', 'HH:mm');
    }
  }
  const match = str.match(/^(\d{1,2})[:.](\d{2})/);
  if (match) {
    return match[1].padStart(2, '0') + ':' + match[2];
  }
  return defaultJam;
}

function ambilDaftarModelAktif_(geminiKey) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'KLK_MODELS_V2_' + geminiKey.slice(-6);
  const cached = cache.get(cacheKey);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (parsed && Array.isArray(parsed.kandidat) && parsed.kandidat.length > 0) {
        return parsed;
      }
    } catch (e) {}
  }

  const urlList = 'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(geminiKey);
  const res = UrlFetchApp.fetch(urlList, { muteHttpExceptions: true });
  const kode = res.getResponseCode();
  const body = res.getContentText();

  if (kode !== 200) {
    let pesanErr = body;
    try {
      const j = JSON.parse(body);
      pesanErr = j?.error?.message || body;
    } catch (e) {}
    throw new Error(`GEMINI_API_KEY bermasalah (HTTP ${kode}): ${pesanErr}`);
  }

  const data = JSON.parse(body);
  const models = Array.isArray(data.models) ? data.models : [];

  const validIds = models
    .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
    .map(m => String(m.name || '').replace(/^models\//, ''))
    .filter(id => id && !/embedding|imagen|veo|tts|aqa|robotics|image|audio|live|customtools|computer-use|deep-research/i.test(id));

  const pilihan = [];
  const tambahJikaAda = (regexList) => {
    for (let r = 0; r < regexList.length; r++) {
      const ketemu = validIds.find(id => regexList[r].test(id) && !pilihan.includes(id));
      if (ketemu) {
        pilihan.push(ketemu);
        return;
      }
    }
  };

  // Ambil 1 model dari tiap klaster server berbeda agar tidak mengulang server yang sama
  tambahJikaAda([/^gemini-2\.5-flash-lite$/i, /^gemini-2\.0-flash-lite/i, /flash-lite/i]);
  tambahJikaAda([/^gemini-3-flash/i, /^gemini-2\.0-flash$/i, /^gemini-2\.5-flash$/i, /^gemini-.*flash/i]);
  tambahJikaAda([/^gemini-2\.5-pro$/i, /^gemini-.*pro/i]);
  tambahJikaAda([/^gemma-3-27b-it$/i, /^gemma-3-12b-it$/i, /^gemma-3-/i, /^gemma-/i]);

  const hasil = {
    kandidat: pilihan.slice(0, 4),
    semuaTersedia: validIds.slice(0, 8)
  };

  if (hasil.kandidat.length > 0) {
    cache.put(cacheKey, JSON.stringify(hasil), 21600);
  }
  return hasil;
}

function panggilGeminiDenganFallback_(promptTeks) {
  const props = PropertiesService.getScriptProperties();
  const daftarKey = [
    props.getProperty('GEMINI_API_KEY'),
    props.getProperty('GEMINI_API_KEY_2')
  ].filter(k => k && String(k).trim().length > 10);

  if (daftarKey.length === 0) {
    throw new Error('GEMINI_API_KEY belum diatur di Properti Skrip.');
  }

  const mulaiTotal = Date.now();
  let errorTerakhir = 'Semua model AI sedang sibuk.';
  let infoModelTersedia = '';

  for (let kIdx = 0; kIdx < daftarKey.length; kIdx++) {
    const geminiKey = String(daftarKey[kIdx]).trim();
    const infoModel = ambilDaftarModelAktif_(geminiKey);
    const daftarModel = infoModel.kandidat;
    if (!infoModelTersedia && infoModel.semuaTersedia.length > 0) {
      infoModelTersedia = infoModel.semuaTersedia.join(', ');
    }

    for (let i = 0; i < daftarModel.length; i++) {
      if (Date.now() - mulaiTotal > 19000) {
        break;
      }

      const model = daftarModel[i];
      const t0 = Date.now();
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(geminiKey);

      const reqPayload = {
        contents: [{ parts: [{ text: promptTeks }] }]
      };
      if (/^gemini-2\.5/i.test(model)) {
        reqPayload.generationConfig = { thinkingConfig: { thinkingBudget: 0 } };
      }

      const res = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(reqPayload),
        muteHttpExceptions: true
      });

      const kode = res.getResponseCode();
      const bodyText = res.getContentText();

      if (kode === 200) {
        const json = JSON.parse(bodyText);
        const teksJawaban = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return {
          model: model,
          latensi: Date.now() - t0,
          jawaban: teksJawaban.trim()
        };
      }

      try {
        const errJson = JSON.parse(bodyText);
        errorTerakhir = `HTTP ${kode} (${model}): ${errJson?.error?.message || bodyText}`;
      } catch (e) {
        errorTerakhir = `HTTP ${kode} (${model})`;
      }
    }
  }

  throw new Error(errorTerakhir + (infoModelTersedia ? ` | Model aktif di API Key: [${infoModelTersedia}]` : ''));
}

// =========================================================================
// MODUL ADMINISTRATOR (KELAKON HQ)
// =========================================================================
function verifikasiAdmin_(emailUser) {
  if (!emailUser) throw new Error('Email sesi tidak terdeteksi.');
  const users = panggilAPI('BACA_SHEET', 'USERS').data || [];
  for (let i = 1; i < users.length; i++) {
    const emailRow = users[i][2] ? String(users[i][2]).trim().toLowerCase() : '';
    if (emailRow === emailUser.toLowerCase()) {
      const status = String(users[i][4] || '').trim().toUpperCase();
      const role = String(users[i][6] || 'USER').trim().toUpperCase();
      if (status !== 'AKTIF' || role !== 'ADMIN') {
        throw new Error('Akses ditolak: Akun Anda tidak memiliki hak akses Administrator.');
      }
      return { id: users[i][0], nama: users[i][1], email: emailRow };
    }
  }
  throw new Error('Akses ditolak: Akun Administrator tidak ditemukan.');
}

function getAdminDashboardData(emailUser) {
  const admin = verifikasiAdmin_(emailUser);

  const db = panggilAPI('BACA_BANYAK_SHEET', '', {
    sheetNames: ['USERS', 'PROFIL_PENGGUNA', 'MATA_KULIAH', 'TUGAS_MATERI', 'EVENT_SEMINAR']
  }).data;

  const usersRaw = (db['USERS'] || []).slice(1);
  const profilRaw = (db['PROFIL_PENGGUNA'] || []).slice(1);
  const matkulRaw = (db['MATA_KULIAH'] || []).slice(1);
  const tugasRaw = (db['TUGAS_MATERI'] || []).slice(1);
  const eventRaw = (db['EVENT_SEMINAR'] || []).slice(1);

  // Peta profil berdasarkan UID
  const mapProfil = {};
  let digestAktifCount = 0;
  const distribusiJamDigest = { '06:00': 0, '07:00': 0, '08:00': 0, '19:00': 0, '20:00': 0 };
  const sebaranUniversitas = {};

  profilRaw.forEach(p => {
    const uid = String(p[0] || '').trim();
    if (!uid) return;
    const univ = String(p[7] || 'Belum Diisi').trim() || 'Belum Diisi';
    const digestStatus = String(p[8] || 'AKTIF').trim().toUpperCase();
    const jam = formatJamSheets_(p[9], '07:00');

    mapProfil[uid] = {
      noWa: String(p[2] || '').replace(/^'/, ''),
      universitas: univ,
      prodi: String(p[5] || '-'),
      digestAktif: digestStatus,
      jamDigest: jam,
      quietHours: String(p[10] || '21:00 - 06:00')
    };

    if (digestStatus === 'AKTIF') digestAktifCount++;
    if (distribusiJamDigest[jam] !== undefined) distribusiJamDigest[jam]++;
    else distribusiJamDigest[jam] = 1;

    sebaranUniversitas[univ] = (sebaranUniversitas[univ] || 0) + 1;
  });

  // Hitung metadata aktivitas per user (tanpa menyentuh folder/file Drive)
  const countMatkulUser = {};
  matkulRaw.forEach(m => {
    const uid = String(m[0] || '').trim();
    if (uid && m[1]) countMatkulUser[uid] = (countMatkulUser[uid] || 0) + 1;
  });

  let totalTugas = 0;
  let tugasSelesai = 0;
  const countTugasUser = {};
  tugasRaw.forEach(t => {
    const uid = String(t[0] || '').trim();
    if (uid && t[4] === 'Tugas') {
      totalTugas++;
      countTugasUser[uid] = (countTugasUser[uid] || 0) + 1;
      if (t[6] === 'Selesai') tugasSelesai++;
    }
  });

  let userAktif = 0;
  let userNonaktif = 0;
  const daftarUsers = usersRaw
    .filter(u => u[0] && u[2])
    .map(u => {
      const uid = String(u[0]).trim();
      const status = String(u[4] || 'AKTIF').trim().toUpperCase();
      if (status === 'AKTIF') userAktif++;
      else userNonaktif++;

      const prof = mapProfil[uid] || {};
      return {
        id: uid,
        nama: String(u[1] || '-'),
        email: String(u[2] || '-'),
        noWa: prof.noWa || String(u[3] || '').replace(/^'/, '') || '-',
        status: status,
        role: String(u[6] || 'USER').trim().toUpperCase(),
        universitas: prof.universitas || 'Belum Diisi',
        prodi: prof.prodi || '-',
        digestAktif: prof.digestAktif || 'AKTIF',
        jamDigest: prof.jamDigest || '07:00',
        jumlahMatkul: countMatkulUser[uid] || 0,
        jumlahTugas: countTugasUser[uid] || 0
      };
    });

  const eventsKurasi = eventRaw
    .filter(e => String(e[0] || '').trim() === 'GLOBAL' && e[1])
    .map(e => ({
      id: e[1],
      nama: e[2],
      kategori: e[3],
      tanggal: String(e[4] || ''),
      waktuTempat: e[5] || '',
      status: e[6] || 'Akan Datang',
      linkDaftar: e[8] || ''
    }))
    .reverse();

  const broadcast = getPengumumanGlobal();

  return {
    admin: admin,
    statistik: {
      totalUser: daftarUsers.length,
      userAktif: userAktif,
      userNonaktif: userNonaktif,
      totalMatkul: matkulRaw.filter(m => m[1]).length,
      totalTugas: totalTugas,
      tugasSelesai: tugasSelesai,
      tugasAktif: totalTugas - tugasSelesai,
      digestAktifCount: digestAktifCount,
      distribusiJamDigest: distribusiJamDigest,
      sebaranUniversitas: sebaranUniversitas
    },
    broadcast: broadcast,
    users: daftarUsers,
    eventsKurasi: eventsKurasi
  };
}

function adminUpdateUser(emailUser, targetUserId, aksi, nilaiBaru) {
  verifikasiAdmin_(emailUser);
  const data = panggilAPI('BACA_SHEET', 'USERS').data || [];

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === String(targetUserId).trim()) {
      const baris = i + 1;
      if (aksi === 'STATUS') {
        panggilAPI('UPDATE_MULTI_SEL', 'USERS', {
          updates: [{ baris: baris, kolom: 5, nilai: String(nilaiBaru).toUpperCase() }]
        });
        return { sukses: true, pesan: 'Status pengguna diperbarui menjadi ' + nilaiBaru };
      } else if (aksi === 'ROLE') {
        panggilAPI('UPDATE_MULTI_SEL', 'USERS', {
          updates: [{ baris: baris, kolom: 7, nilai: String(nilaiBaru).toUpperCase() }]
        });
        return { sukses: true, pesan: 'Hak akses pengguna diubah menjadi ' + nilaiBaru };
      } else if (aksi === 'RESET_PIN') {
        panggilAPI('UPDATE_MULTI_SEL', 'USERS', {
          updates: [{ baris: baris, kolom: 8, nilai: '123456' }]
        });
        return { sukses: true, pesan: 'PIN kunci layar pengguna berhasil direset ke 123456.' };
      }
      throw new Error('Aksi pembaruan user tidak dikenali.');
    }
  }
  throw new Error('ID Pengguna tidak ditemukan di database.');
}

function adminSimpanBroadcast(emailUser, judul, pesan, aktif) {
  verifikasiAdmin_(emailUser);
  const { sheetData, colJudul, colPesan, colStatus } = bacaSkemaBroadcast_();
  const statusTeks = aktif ? 'AKTIF' : 'NONAKTIF';
  const judulFinal = aktif ? String(judul || '').trim() : '';
  const pesanFinal = aktif ? String(pesan || '').trim() : '';

  if (sheetData.length >= 2) {
    panggilAPI('UPDATE_MULTI_SEL', 'BROADCAST', {
      updates: [
        { baris: 2, kolom: colJudul + 1, nilai: judulFinal },
        { baris: 2, kolom: colPesan + 1, nilai: pesanFinal },
        { baris: 2, kolom: colStatus + 1, nilai: statusTeks }
      ]
    });
  } else {
    const barisBaru = ['', '', ''];
    barisBaru[colJudul] = judulFinal;
    barisBaru[colPesan] = pesanFinal;
    barisBaru[colStatus] = statusTeks;
    panggilAPI('TAMBAH_BARIS', 'BROADCAST', { dataBaris: barisBaru });
  }
  return {
    sukses: true,
    pesan: aktif ? 'Pengumuman global berhasil ditayangkan!' : 'Banner pengumuman global disembunyikan.'
  };
}

function adminCekKesehatanSistem(emailUser) {
  verifikasiAdmin_(emailUser);
  const props = PropertiesService.getScriptProperties();
  const geminiKey = props.getProperty('GEMINI_API_KEY');
  const fonnteToken = props.getProperty('FONNTE_TOKEN');

  // 1. Cek Koneksi Gemini API (dengan fallback model)
let statusGemini = { aktif: false, pesan: 'GEMINI_API_KEY belum diatur' };
try {
  const tesGem = panggilGeminiDenganFallback_('Balas satu kata: OK');
  statusGemini = {
    aktif: true,
    pesan: `Terhubung — ${tesGem.model} (${tesGem.latensi} ms)`
  };
} catch (e) {
  statusGemini = { aktif: false, pesan: e.message };
}

  // 2. Cek Koneksi Perangkat & Kuota Fonnte WhatsApp API
  let statusFonnte = { aktif: false, pesan: 'FONNTE_TOKEN belum diatur', kuota: '-' };
  if (fonnteToken) {
    try {
      const resFon = UrlFetchApp.fetch('https://api.fonnte.com/device', {
        method: 'post',
        headers: { Authorization: fonnteToken },
        muteHttpExceptions: true
      });
      const jsonFon = JSON.parse(resFon.getContentText());
      const terhubung = jsonFon.device_status === 'connect' || jsonFon.status === true;
      statusFonnte = {
        aktif: terhubung,
        pesan: terhubung ? `Terhubung (${jsonFon.device || 'Device Aktif'})` : (jsonFon.reason || 'Perangkat terputus'),
        kuota: jsonFon.quota !== undefined ? String(jsonFon.quota) : 'Tersedia'
      };
    } catch (e) {
      statusFonnte = { aktif: false, pesan: e.message, kuota: '-' };
    }
  }

  return {
    dbApi: { aktif: true, pesan: 'Terhubung (Kelakon DB API)' },
    gemini: statusGemini,
    fonnte: statusFonnte
  };
}

function adminTestKirimWa(emailUser, noWaTujuan) {
  verifikasiAdmin_(emailUser);
  const fonnteToken = PropertiesService.getScriptProperties().getProperty('FONNTE_TOKEN');
  if (!fonnteToken) throw new Error('FONNTE_TOKEN belum diatur di Properti Skrip.');
  if (!noWaTujuan || String(noWaTujuan).trim().length < 9) {
    throw new Error('Masukkan nomor WhatsApp tujuan yang valid.');
  }

  const pesanUji = [
    '*Kelakon.edu — Uji Coba Smart Daily Digest*',
    'Halo! Ini adalah pesan pengujian sistem notifikasi otomatis dari panel admin *Kelakon HQ*.',
    '',
    '• Status Gateway: Aktif & Terhubung',
    '• Mode Anti-FOMO & Quiet Hours: Siap digunakan',
    '',
    '_Pesan dikirim dari Kelakon HQ Admin Console._'
  ].join('\n');

  const res = UrlFetchApp.fetch('https://api.fonnte.com/send', {
    method: 'post',
    headers: { Authorization: fonnteToken },
    payload: { target: String(noWaTujuan).trim(), message: pesanUji },
    muteHttpExceptions: true
  });
  const json = JSON.parse(res.getContentText());
  if (!json.status) {
    throw new Error(json.reason || 'Gagal mengirim pesan uji coba ke Fonnte.');
  }
  return { sukses: true, pesan: 'Pesan uji coba Smart Digest berhasil dikirim ke ' + noWaTujuan };
}

function adminTambahEventKurasi(emailUser, formEvent) {
  verifikasiAdmin_(emailUser);
  if (!formEvent || !formEvent.namaEvent || !formEvent.tanggal) {
    throw new Error('Nama kegiatan dan tanggal mulai wajib diisi.');
  }
  const newId = 'EV-HQ-' + new Date().getTime();
  panggilAPI('TAMBAH_BARIS', 'EVENT_SEMINAR', {
    dataBaris: [
      'GLOBAL',
      newId,
      formEvent.namaEvent,
      formEvent.kategori || 'Seminar',
      formEvent.tanggal,
      formEvent.waktuTempat || 'Daring',
      'Akan Datang',
      formEvent.urlPamflet || '',
      formEvent.linkDaftar || '',
      formEvent.tanggalSelesai || ''
    ]
  });
  return { sukses: true, pesan: 'Agenda rekomendasi berhasil dipublikasikan ke seluruh mahasiswa!' };
}