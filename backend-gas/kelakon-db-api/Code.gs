// ==========================================
// KELAKON DB API - UNIVERSAL BRANKAS
// ==========================================
function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const KUNCI_RAHASIA = props.getProperty('DB_API_SECRET');
    const DB_ID = props.getProperty('DB_ID');

    if (!KUNCI_RAHASIA || payload.apiKey !== KUNCI_RAHASIA) {
      throw new Error("Akses Ditolak: API Key tidak valid!");
    }
    if (!DB_ID) {
      throw new Error("Konfigurasi DB_ID belum diatur di Properti Skrip.");
    }

    const ss = SpreadsheetApp.openById(DB_ID);
    let result = { sukses: true };

    // 1. BACA SATU SHEET
    if (payload.action === "BACA_SHEET") {
      const sheet = ss.getSheetByName(payload.sheetName);
      result.data = sheet ? sheet.getDataRange().getValues() : [];
    }
    // 2. BACA BANYAK SHEET SEKALIGUS
    else if (payload.action === "BACA_BANYAK_SHEET") {
      result.data = {};
      payload.sheetNames.forEach(name => {
        const sheet = ss.getSheetByName(name);
        result.data[name] = sheet ? sheet.getDataRange().getValues() : [];
      });
    }
    // 3. TAMBAH BARIS
    else if (payload.action === "TAMBAH_BARIS") {
      let sheet = ss.getSheetByName(payload.sheetName);
      if (!sheet) sheet = ss.insertSheet(payload.sheetName);
      sheet.appendRow(payload.dataBaris);
    }
    // 4. UPDATE MULTI-SEL
    else if (payload.action === "UPDATE_MULTI_SEL") {
      const sheet = ss.getSheetByName(payload.sheetName);
      if (sheet && payload.updates) {
        payload.updates.forEach(u => {
          sheet.getRange(u.baris, u.kolom).setValue(u.nilai);
        });
      }
    }
    // 5. HAPUS BARIS
    else if (payload.action === "HAPUS_BARIS") {
      const sheet = ss.getSheetByName(payload.sheetName);
      if (sheet) sheet.deleteRow(payload.baris);
    }
    // 6. AMBIL PENGUMUMAN BROADCAST (Cache 5 Menit)
    else if (payload.action === "GET_BROADCAST") {
      const cache = CacheService.getScriptCache();
      const cachedData = cache.get("BROADCAST_DATA_API");

      if (cachedData) {
        const parsed = JSON.parse(cachedData);
        result.judul = parsed.judul;
        result.pesan = parsed.pesan;
      } else {
        const sheet = ss.getSheetByName("SETTINGS");
        if (sheet) {
          result.judul = sheet.getRange("B2").getValue();
          result.pesan = sheet.getRange("B3").getValue();
          cache.put("BROADCAST_DATA_API", JSON.stringify({ judul: result.judul, pesan: result.pesan }), 300);
        } else {
          result.judul = "";
          result.pesan = "";
        }
      }
    }

    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ sukses: false, pesan: error.message })).setMimeType(ContentService.MimeType.JSON);
  }
}