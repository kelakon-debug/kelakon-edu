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
  try {
    const resBaca = panggilAPI("BACA_SHEET", "PROFIL_PENGGUNA");
    let barisTarget = -1;
    const uidTarget = payload.uid.toString().trim().toLowerCase();

    if (resBaca.sukses && resBaca.data) {
      for (let i = 0; i < resBaca.data.length; i++) {
        let uidSheet = resBaca.data[i][0] ? resBaca.data[i][0].toString().trim().toLowerCase() : "";
        if (uidSheet === uidTarget) {
          barisTarget = i + 1;
          break;
        }
      }
    }

    if (barisTarget !== -1) {
      const updates = [
        { baris: barisTarget, kolom: 2, nilai: payload.nama },
        { baris: barisTarget, kolom: 3, nilai: payload.noWa },
        { baris: barisTarget, kolom: 4, nilai: payload.emailPribadi },
        { baris: barisTarget, kolom: 5, nilai: payload.alamat },
        { baris: barisTarget, kolom: 6, nilai: payload.prodi },
        { baris: barisTarget, kolom: 7, nilai: payload.fakultas },
        { baris: barisTarget, kolom: 8, nilai: payload.universitas },
        { baris: barisTarget, kolom: 9, nilai: payload.digestAktif || "AKTIF" },
        { baris: barisTarget, kolom: 10, nilai: payload.jamDigest || "07:00" },
        { baris: barisTarget, kolom: 11, nilai: payload.quietHours || "21:00 - 06:00" }
      ];
      return panggilAPI("UPDATE_MULTI_SEL", "PROFIL_PENGGUNA", { updates: updates });
    } else {
      const dataBaris = [
        payload.uid, payload.nama, payload.noWa, payload.emailPribadi,
        payload.alamat, payload.prodi, payload.fakultas, payload.universitas,
        payload.digestAktif || "AKTIF", payload.jamDigest || "07:00", payload.quietHours || "21:00 - 06:00"
      ];
      return panggilAPI("TAMBAH_BARIS", "PROFIL_PENGGUNA", { dataBaris: dataBaris });
    }
  } catch (e) {
    return { sukses: false, pesan: e.message };
  }
}

function getPengumumanGlobal() {
  const res = panggilAPI("GET_BROADCAST", "");
  return (res.judul || res.pesan) ? { tampilkan: true, judul: res.judul, pesan: res.pesan } : { tampilkan: false };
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
    if (idUser && data[i][0] !== idUser) continue;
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

  const kirimEventCal = (summary, startDateStr, endDateStr) => {
    const startObj = new Date(startDateStr);
    if (isNaN(startObj)) return;
    const startIso = Utilities.formatDate(startObj, 'GMT+7', 'yyyy-MM-dd');
    let endObj = endDateStr ? new Date(endDateStr) : new Date(startObj);
    if (isNaN(endObj) || endObj < startObj) endObj = new Date(startObj);
    endObj.setDate(endObj.getDate() + 1);
    const endIso = Utilities.formatDate(endObj, 'GMT+7', 'yyyy-MM-dd');

    UrlFetchApp.fetch(calUrl, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + accessToken },
      payload: JSON.stringify({ summary: summary, start: { date: startIso }, end: { date: endIso } }),
      muteHttpExceptions: true
    });
  };

  if (db["EVENT_SEMINAR"].length > 1) {
    db["EVENT_SEMINAR"].slice(1).forEach(row => {
      if (row[0] === idUser && row[2] && row[4]) kirimEventCal("🎟️ " + row[2], row[4], row[9]);
    });
  }
  if (db["TUGAS_MATERI"].length > 1) {
    db["TUGAS_MATERI"].slice(1).forEach(row => {
      if (row[0] === idUser && row[4] === "Tugas" && row[6] !== "Selesai" && row[5]) kirimEventCal("🚨 DL: " + row[3], row[5], row[5]);
    });
  }
  if (db["KALENDER_AKADEMIK"].length > 1) {
    db["KALENDER_AKADEMIK"].slice(1).forEach(row => {
      if (row[0] === idUser && row[2] && row[5]) kirimEventCal("🏛️ " + row[2], row[5], row[6]);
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

  const sekarang = new Date();
  const jamSekarang = Utilities.formatDate(sekarang, 'GMT+7', 'HH') + ':00';
  const jamAngka = Number(Utilities.formatDate(sekarang, 'GMT+7', 'H'));
  const hariIni = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][sekarang.getDay()];

  const db = panggilAPI('BACA_BANYAK_SHEET', '', {
    sheetNames: ['PROFIL_PENGGUNA', 'MATA_KULIAH', 'TUGAS_MATERI']
  }).data;

  const profilList = (db['PROFIL_PENGGUNA'] || []).slice(1);
  const matkulList = (db['MATA_KULIAH'] || []).slice(1);
  const tugasList = (db['TUGAS_MATERI'] || []).slice(1);

  profilList.forEach(p => {
    const uid = p[0];
    const nama = p[1] || 'Mahasiswa';
    const noWa = p[2] ? String(p[2]).replace(/^'/, '').trim() : '';
    const digestAktif = p[8] || 'AKTIF';
    const jamDigest = String(p[9] || '07:00').substring(0, 5);
    const quietHours = p[10] || '21:00 - 06:00';

    if (!uid || !noWa || digestAktif !== 'AKTIF') return;
    if (jamDigest !== jamSekarang) return;

    // Cek Quiet Hours (misal 21:00 - 06:00)
    const [mulaiQuiet, selesaiQuiet] = quietHours.split('-').map(s => Number(s.trim().split(':')[0]));
    if (!isNaN(mulaiQuiet) && !isNaN(selesaiQuiet)) {
      const sedangQuiet = mulaiQuiet > selesaiQuiet
        ? (jamAngka >= mulaiQuiet || jamAngka < selesaiQuiet)
        : (jamAngka >= mulaiQuiet && jamAngka < selesaiQuiet);
      if (sedangQuiet) return;
    }

    const jadwalHariIni = matkulList
      .filter(m => m[0] === uid && m[4] && String(m[4]).toLowerCase().includes(hariIni.toLowerCase()))
      .map(m => `• ${m[2]} (${m[4]})`);

    const tugasAktif = tugasList
      .filter(t => t[0] === uid && t[4] === 'Tugas' && t[6] !== 'Selesai')
      .slice(0, 5)
      .map(t => `• ${t[3]} (DL: ${t[5] || '-'})`);

    const pesan = [
      `*Kelakon.edu — Smart Daily Digest*`,
      `Halo ${nama}, berikut ringkasan fokus hari ini (${hariIni}) agar Anda tidak perlu bolak-balik mengecek grup chat:`,
      ``,
      `*Jadwal Kuliah Hari Ini:*`,
      jadwalHariIni.length > 0 ? jadwalHariIni.join('\n') : '• Tidak ada jadwal kuliah hari ini.',
      ``,
      `*Prioritas Tugas Aktif:*`,
      tugasAktif.length > 0 ? tugasAktif.join('\n') : '• Semua tugas terkendali.',
      ``,
      `_Mode Quiet Hours aktif (${quietHours} WIB). Istirahat cukup & tetap jaga ritme belajar._`
    ].join('\n');

    UrlFetchApp.fetch('https://api.fonnte.com/send', {
      method: 'post',
      headers: { Authorization: fonnteToken },
      payload: { target: noWa, message: pesan },
      muteHttpExceptions: true
    });
  });
}
// =========================================================================
// MODUL ASISTEN BELAJAR & PEMECAH TUGAS AI (GEMINI API)
// =========================================================================
function tanyaAsistenAi(mode, matkul, teksInput) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diatur di Properti Skrip Kelakon Gateway.');
  }
  if (!teksInput || teksInput.trim().length < 5) {
    throw new Error('Masukkan catatan materi atau deskripsi tugas terlebih dahulu.');
  }

  const konteksMatkul = matkul ? ` pada mata kuliah "${matkul}"` : '';
  let instruksi = '';

  if (mode === 'pecah_tugas') {
    instruksi = `Kamu adalah asisten akademik berbasis Digital Wellbeing. Pecah deskripsi tugas${konteksMatkul} berikut menjadi 4 sampai 5 langkah kecil (micro-tasks) yang konkret, ringan dikerjakan satu per satu agar mahasiswa tidak stres atau kewalahan, lengkap dengan estimasi waktu tiap langkah dalam bahasa Indonesia yang suportif:\n\n${teksInput}`;
  } else if (mode === 'kuis') {
    instruksi = `Buat 3 soal latihan evaluasi singkat (pilihan ganda atau isian singkat) beserta kunci jawaban dan pembahasan ringkasnya dari materi${konteksMatkul} berikut dalam bahasa Indonesia:\n\n${teksInput}`;
  } else {
    instruksi = `Ringkas catatan atau materi kuliah${konteksMatkul} berikut menjadi poin-poin inti yang terstruktur, jelas, dan mudah dipelajari kembali dalam bahasa Indonesia:\n\n${teksInput}`;
  }

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      contents: [{ parts: [{ text: instruksi }] }]
    }),
    muteHttpExceptions: true
  });

  const json = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200 || !json.candidates || !json.candidates[0]) {
    const errMsg = (json.error && json.error.message) ? json.error.message : 'Gagal memproses respons dari Gemini AI.';
    throw new Error(errMsg);
  }

  return {
    sukses: true,
    jawaban: json.candidates[0].content.parts[0].text
  };
}