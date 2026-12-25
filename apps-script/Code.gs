/**
 * HQ - Affiliate AI Office
 *
 * Skrip ini menempel pada satu Google Sheets (Ekstensi > Apps Script).
 * - siapkanKantor()  : membuat 5 tab, isi awal OFFICE_CONFIG, dan WEBHOOK_SECRET.
 * - doPost(e)        : pintu masuk hasil kerja AG-01, AG-02, AG-03, AG-04, AG-07.
 * - jalankanAG05/06/08 : agen yang bekerja langsung di dalam Sheets.
 *
 * Semua rahasia hanya ada di Script Properties. Jangan menulisnya di file ini.
 */

const TZ = 'Asia/Jakarta';
const PLACEHOLDER_LINK = '{{LINK}}';
const MAKS_ITEM = 50;            // batas item per kiriman webhook
const HARI_KE_DEPAN = 7;         // AG-05 menjadwalkan paling jauh 7 hari
const BATAS_SELISIH = 0.3;       // AG-07: WARN bila komisi approved 30% di bawah estimasi
const BATAS_ERROR_BERUNTUN = 3;  // AG-08: sarankan PAUSED setelah 3 ERROR beruntun

const TABS = {
  OFFICE_CONFIG: ['agent_id', 'nama', 'status', 'jam_mulai', 'jam_selesai', 'kuota_harian'],
  PRODUCTS: ['prod_id', 'nama_produk', 'platform', 'link_affiliate', 'sub_id', 'komisi_est',
    'status_kurasi', 'catatan_masalah', 'catatan'],
  CONTENT_QUEUE: ['content_id', 'prod_id', 'jenis', 'judul_hook', 'draf_teks', 'jadwal_tayang',
    'status', 'catatan'],
  CASHIER_LEDGER: ['tanggal', 'prod_id', 'sub_id', 'klik', 'order', 'komisi_est',
    'komisi_approved', 'status_payout'],
  SYSTEM_LOG: ['waktu', 'agent_id', 'level', 'pesan', 'jumlah'],
};
const KOLOM_ANGKA = ['kuota_harian', 'klik', 'order', 'jumlah'];
const KOLOM_ANGKA_LEDGER = ['klik', 'order', 'komisi_est', 'komisi_approved'];

const STATUS_KURASI = ['PENDING_VETTING', 'APPROVED_FOR_CONTENT', 'REJECTED'];
// Nama status konten cukup diubah di sini (dan di SKILL.md terkait).
const KONTEN = {
  DRAFT: 'DRAFT',             // AG-03 selesai menulis
  REVISI: 'REVISI',           // AG-04 mengembalikan draf ke AG-03
  APPROVED: 'APPROVED',       // kamu menyetujui
  REJECTED: 'REJECTED',       // kamu menolak
  BROKEN_LINK: 'BROKEN_LINK', // AG-06 menemukan link rusak
  READY: 'READY',             // AG-06 meloloskan link, siap kamu posting
  POSTED: 'POSTED',           // kamu sudah memposting
};
const STATUS_KONTEN = Object.keys(KONTEN).map(function (k) { return KONTEN[k]; });
const STATUS_PAYOUT = ['PENDING', 'APPROVED', 'PAID', 'REJECTED'];
const PILIHAN = {
  OFFICE_CONFIG: { status: ['ACTIVE', 'PAUSED'] },
  PRODUCTS: { status_kurasi: STATUS_KURASI },
  CONTENT_QUEUE: { jenis: ['EDUKASI', 'PROMO'], status: STATUS_KONTEN },
  CASHIER_LEDGER: { status_payout: STATUS_PAYOUT },
};

// Angka awal ini hanya usulan. Ubah langsung di tab OFFICE_CONFIG.
const CONFIG_AWAL = [
  ['AG-01', 'Scout', 'ACTIVE', '08:00', '21:00', 5],
  ['AG-02', 'Vetter', 'ACTIVE', '08:00', '21:00', 10],
  ['AG-03', 'Copywriter', 'ACTIVE', '08:00', '21:00', 5],
  ['AG-04', 'Hook & Visual', 'ACTIVE', '08:00', '21:00', 5],
  ['AG-05', 'Scheduler', 'ACTIVE', '08:00', '21:00', 3],
  ['AG-06', 'Link Guard', 'ACTIVE', '08:00', '21:00', 20],
  ['AG-07', 'Cashier', 'ACTIVE', '08:00', '21:00', 100],
  ['AG-08', 'Auditor', 'ACTIVE', '', '', ''],
];

// ---------------------------------------------------------------- Pemasangan

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kantor AI')
    .addItem('1. Siapkan kantor', 'siapkanKantor')
    .addItem('2. Pasang jadwal otomatis', 'pasangJadwalOtomatis')
    .addSeparator()
    .addItem('Jalankan AG-05 Scheduler', 'jalankanAG05')
    .addItem('Jalankan AG-06 Link Guard', 'jalankanAG06')
    .addItem('Jalankan AG-08 Auditor', 'jalankanAG08')
    .addToUi();
}

/** Aman dijalankan berulang: tab dan data yang sudah ada tidak dihapus. */
function siapkanKantor() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TZ);
  Object.keys(TABS).forEach(function (nama) {
    const kolom = TABS[nama];
    let sheet = ss.getSheetByName(nama);
    if (!sheet) sheet = ss.insertSheet(nama);
    if (sheet.getLastRow() > 0) {
      const lama = sheet.getRange(1, 1, 1, kolom.length).getValues()[0].map(String);
      if (lama.join('|') !== kolom.join('|')) {
        throw new Error('Judul kolom di tab ' + nama + ' berbeda dari skema: ' + kolom.join(', '));
      }
    } else {
      sheet.getRange(1, 1, 1, kolom.length).setValues([kolom]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    const baris = sheet.getMaxRows() - 1;
    kolom.forEach(function (k, i) {
      const rentang = sheet.getRange(2, i + 1, baris, 1);
      if (!angka_(nama, k)) rentang.setNumberFormat('@');
      const pilihan = PILIHAN[nama] && PILIHAN[nama][k];
      if (pilihan) {
        rentang.setDataValidation(SpreadsheetApp.newDataValidation()
          .requireValueInList(pilihan, true).setAllowInvalid(false).build());
      }
    });
  });
  const config = ss.getSheetByName('OFFICE_CONFIG');
  if (config.getLastRow() < 2) {
    config.getRange(2, 1, CONFIG_AWAL.length, CONFIG_AWAL[0].length).setValues(CONFIG_AWAL);
  }
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('WEBHOOK_SECRET')) {
    props.setProperty('WEBHOOK_SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  }
  tulisLog_('SISTEM', 'INFO', 'Kantor siap: 5 tab sudah lengkap.');
}

function pasangJadwalOtomatis() {
  const milikKita = ['jalankanAG05', 'jalankanAG06', 'jalankanAG08'];
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (milikKita.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('jalankanAG05').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('jalankanAG06').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('jalankanAG08').timeBased().everyDays(1).atHour(20).inTimezone(TZ).create();
  tulisLog_('SISTEM', 'INFO', 'Jadwal otomatis AG-05, AG-06, dan AG-08 terpasang.');
}

// ------------------------------------------------------------------- Webhook

/**
 * Isi kiriman (JSON):
 *   { "secret": "...", "agent_id": "AG-01", "aksi": "tulis", "items": [ ... ] }
 *   { "secret": "...", "agent_id": "AG-01", "aksi": "baca" }
 */
function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return jawab_({ ok: false, error: 'JSON tidak valid' });
  }
  const rahasia = PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');
  if (!data || !rahasia || data.secret !== rahasia) return jawab_({ ok: false, error: 'Tidak diizinkan' });

  const agen = String(data.agent_id || '');
  if (data.aksi === 'baca') {
    if (!BACA[agen]) return jawab_({ ok: false, error: 'agent_id tidak dikenal' });
    return jawab_({ ok: true, data: BACA[agen]() });
  }
  if (!PENERIMA[agen]) return jawab_({ ok: false, error: 'agent_id ini tidak menerima kiriman' });
  if (!Array.isArray(data.items) || !data.items.length || data.items.length > MAKS_ITEM) {
    return jawab_({ ok: false, error: 'items harus berisi 1 sampai ' + MAKS_ITEM + ' data' });
  }
  return jawab_(kerjakan_(agen, function (sisa) { return terimaItem_(agen, data.items, sisa); }));
}

function jawab_(objek) {
  return ContentService.createTextOutput(JSON.stringify(objek)).setMimeType(ContentService.MimeType.JSON);
}

/** Data yang boleh dibaca tiap agen, sesuai bagian "Input yang Dibaca" di SKILL.md. */
const BACA = {
  'AG-01': function () {
    return { config: config_('AG-01'), products: baca_('PRODUCTS').map(function (p) {
      return { prod_id: p.prod_id, nama_produk: p.nama_produk, sub_id: p.sub_id };
    }) };
  },
  'AG-02': function () {
    return { config: config_('AG-02'), products: saring_('PRODUCTS', 'status_kurasi', ['PENDING_VETTING']) };
  },
  'AG-03': function () {
    return {
      config: config_('AG-03'),
      products: saring_('PRODUCTS', 'status_kurasi', ['APPROVED_FOR_CONTENT']),
      content_queue: baca_('CONTENT_QUEUE'),
    };
  },
  'AG-04': function () {
    return { config: config_('AG-04'), content_queue: saring_('CONTENT_QUEUE', 'status', [KONTEN.DRAFT])
      .filter(function (c) { return !adaCatatan_(c.catatan, 'AG-04'); }) };
  },
  'AG-07': function () {
    return { config: config_('AG-07'), products: baca_('PRODUCTS').map(function (p) {
      return { prod_id: p.prod_id, sub_id: p.sub_id };
    }) };
  },
};

/** Tiap penerima memproses satu item dan melempar pesan bila item tidak sah. */
const PENERIMA = {
  'AG-01': terimaKandidat_,
  'AG-02': terimaKurasi_,
  'AG-03': terimaDraf_,
  'AG-04': terimaHook_,
  'AG-07': terimaRekap_,
};

function terimaItem_(agen, items, sisa) {
  const hasil = { ok: true, diterima: [], ditolak: [], ditahan: 0 };
  const ctx = { peringatan: [], kurasi: [] };
  items.forEach(function (item, i) {
    if (hasil.diterima.length >= sisa) { hasil.ditahan++; return; }
    try {
      if (!item || typeof item !== 'object') throw new Tolak_('item harus berupa objek');
      hasil.diterima.push(PENERIMA[agen](item, ctx));
    } catch (err) {
      if (!(err instanceof Tolak_)) throw err;
      hasil.ditolak.push({ urutan: i + 1, alasan: err.message });
    }
  });
  if (agen === 'AG-02') {
    const tolak = ctx.kurasi.filter(function (s) { return s === 'REJECTED'; }).length;
    if (ctx.kurasi.length > 1 && tolak / ctx.kurasi.length > 0.5) {
      ctx.peringatan.push(tolak + ' dari ' + ctx.kurasi.length + ' kandidat ditolak. Periksa hasil riset AG-01.');
    }
  }
  ctx.peringatan.forEach(function (p) { tulisLog_(agen, 'WARN', p); });
  if (hasil.ditolak.length) {
    tulisLog_(agen, 'WARN', hasil.ditolak.length + ' data tidak sah: ' +
      hasil.ditolak.map(function (d) { return '#' + d.urutan + ' ' + d.alasan; }).join('; '));
  }
  if (hasil.ditahan) tulisLog_(agen, 'INFO', 'Kuota harian habis, ' + hasil.ditahan + ' data tidak disimpan.');
  tulisLog_(agen, 'INFO', hasil.diterima.length + ' data disimpan.', hasil.diterima.length);
  return hasil;
}

function Tolak_(pesan) { this.message = pesan; }

// AG-01 Scout
function terimaKandidat_(item) {
  const produk = baca_('PRODUCTS');
  const nama = wajib_(item, 'nama_produk');
  if (produk.some(function (p) { return p.nama_produk.toLowerCase() === nama.toLowerCase(); })) {
    throw new Tolak_('produk sudah ada: ' + nama);
  }
  const subId = wajib_(item, 'sub_id');
  if (!/^ag01_[a-z0-9]+_\d+$/.test(subId)) throw new Tolak_('format sub_id salah: ' + subId);
  if (produk.some(function (p) { return p.sub_id === subId; })) throw new Tolak_('sub_id sudah dipakai: ' + subId);
  const id = idBaru_('PRD', produk, 'prod_id', teks_(item.prod_id));
  tambah_('PRODUCTS', {
    prod_id: id,
    nama_produk: nama,
    platform: wajib_(item, 'platform'),
    link_affiliate: teks_(item.link_affiliate) || 'PENDING_LINK',
    sub_id: subId,
    komisi_est: wajib_(item, 'komisi_est'),
    status_kurasi: 'PENDING_VETTING',
    catatan_masalah: teks_(item.catatan_masalah),
    catatan: '',
  });
  return id;
}

// AG-02 Vetter
function terimaKurasi_(item, ctx) {
  const p = cari_('PRODUCTS', 'prod_id', wajib_(item, 'prod_id'));
  if (p.status_kurasi !== 'PENDING_VETTING') throw new Tolak_(p.prod_id + ' sudah dikurasi');
  const status = pilih_(item, 'status_kurasi', ['APPROVED_FOR_CONTENT', 'REJECTED']);
  const alasan = status === 'REJECTED' ? wajib_(item, 'alasan') : teks_(item.alasan);
  const ubah = { status_kurasi: status };
  if (alasan) ubah.catatan = catat_(p.catatan, 'AG-02', alasan);
  if (teks_(item.komisi_est)) ubah.komisi_est = teks_(item.komisi_est);
  ubah_('PRODUCTS', p._baris, ubah);
  ctx.kurasi.push(status);
  return p.prod_id;
}

// AG-03 Copywriter. Sertakan content_id untuk memperbaiki draf berstatus REVISI.
function terimaDraf_(item) {
  const antrean = baca_('CONTENT_QUEUE');
  const idLama = teks_(item.content_id);
  const lama = idLama && antrean.filter(function (c) { return c.content_id === idLama; })[0];
  if (lama && lama.status !== KONTEN.REVISI) throw new Tolak_(idLama + ' sudah ada dan tidak sedang direvisi');
  const p = cari_('PRODUCTS', 'prod_id', lama ? lama.prod_id : wajib_(item, 'prod_id'));
  if (p.status_kurasi !== 'APPROVED_FOR_CONTENT') throw new Tolak_(p.prod_id + ' belum lolos AG-02');
  const jenis = pilih_(item, 'jenis', ['EDUKASI', 'PROMO']);
  const judul = wajib_(item, 'judul_hook');
  const draf = wajib_(item, 'draf_teks');
  if (/https?:\/\//i.test(draf)) throw new Tolak_('draf memuat link langsung, pakai ' + PLACEHOLDER_LINK);
  if (jenis === 'PROMO' && draf.indexOf(PLACEHOLDER_LINK) < 0) {
    throw new Tolak_('draf PROMO harus memuat ' + PLACEHOLDER_LINK);
  }
  if (antrean.some(function (c) {
    return c !== lama && c.prod_id === p.prod_id && c.judul_hook.toLowerCase() === judul.toLowerCase();
  })) throw new Tolak_('topik sudah ada: ' + judul);

  const isi = { jenis: jenis, judul_hook: judul, draf_teks: draf, jadwal_tayang: 'PENDING_SLOT', status: KONTEN.DRAFT };
  if (lama) {
    isi.catatan = '';
    ubah_('CONTENT_QUEUE', lama._baris, isi);
    return idLama;
  }
  isi.content_id = idBaru_('CNT', antrean, 'content_id', idLama);
  isi.prod_id = p.prod_id;
  isi.catatan = '';
  tambah_('CONTENT_QUEUE', isi);
  return isi.content_id;
}

// AG-04 Hook & Visual. Kirim { content_id, kembalikan: true, alasan } bila sudut masalah tidak jelas.
function terimaHook_(item, ctx) {
  const c = cari_('CONTENT_QUEUE', 'content_id', wajib_(item, 'content_id'));
  if (c.status !== KONTEN.DRAFT) throw new Tolak_(c.content_id + ' bukan DRAFT');
  if (adaCatatan_(c.catatan, 'AG-04')) throw new Tolak_(c.content_id + ' sudah punya brief');
  if (item.kembalikan === true) {
    const alasan = wajib_(item, 'alasan');
    ubah_('CONTENT_QUEUE', c._baris, { status: KONTEN.REVISI, catatan: catat_(c.catatan, 'AG-04', alasan) });
    ctx.peringatan.push(c.content_id + ' dikembalikan ke AG-03: ' + alasan);
    return c.content_id;
  }
  const variasi = Array.isArray(item.variasi_hook) ? item.variasi_hook.map(teks_).filter(String) : [];
  const brief = wajib_(item, 'brief') + (variasi.length ? ' | Variasi hook: ' + variasi.join(' / ') : '');
  ubah_('CONTENT_QUEUE', c._baris, {
    judul_hook: wajib_(item, 'judul_hook'),
    catatan: catat_(c.catatan, 'AG-04', brief),
  });
  return c.content_id;
}

// AG-07 Cashier. Baris dengan tanggal, prod_id, dan sub_id yang sama akan diperbarui.
function terimaRekap_(item, ctx) {
  const tanggal = wajib_(item, 'tanggal');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw new Tolak_('tanggal harus YYYY-MM-DD');
  const p = cari_('PRODUCTS', 'prod_id', wajib_(item, 'prod_id'));
  const subId = wajib_(item, 'sub_id');
  if (subId !== p.sub_id) throw new Tolak_('sub_id ' + subId + ' tidak cocok dengan ' + p.prod_id);
  const isi = {
    tanggal: tanggal,
    prod_id: p.prod_id,
    sub_id: subId,
    status_payout: pilih_(item, 'status_payout', STATUS_PAYOUT),
  };
  KOLOM_ANGKA_LEDGER.forEach(function (k) {
    const n = item[k];
    if (typeof n !== 'number' || !isFinite(n) || n < 0) throw new Tolak_(k + ' harus angka 0 atau lebih');
    isi[k] = n;
  });
  const ledger = baca_('CASHIER_LEDGER');
  const lama = ledger.filter(function (r) {
    return r.tanggal === tanggal && r.prod_id === p.prod_id && r.sub_id === subId;
  })[0];
  if (lama) ubah_('CASHIER_LEDGER', lama._baris, isi);
  else tambah_('CASHIER_LEDGER', isi);

  if (['APPROVED', 'PAID'].indexOf(isi.status_payout) >= 0 && isi.komisi_est > 0) {
    const selisih = (isi.komisi_est - isi.komisi_approved) / isi.komisi_est;
    if (selisih > BATAS_SELISIH) {
      ctx.peringatan.push(p.prod_id + ' tanggal ' + tanggal + ': komisi approved ' +
        Math.round(selisih * 100) + '% di bawah estimasi.');
    }
  }
  if (isi.status_payout === 'REJECTED') {
    const lain = ledger.filter(function (r) {
      return r !== lama && r.prod_id === p.prod_id && r.status_payout === 'REJECTED';
    }).length;
    if (lain) ctx.peringatan.push(p.prod_id + ' sudah ' + (lain + 1) + ' kali REJECTED.');
  }
  return tanggal + ' ' + subId;
}

// ---------------------------------------------------------- AG-05 Scheduler

function jalankanAG05() { return kerjakan_('AG-05', jadwalkan_); }

function jadwalkan_() {
  const cfg = config_('AG-05');
  const semua = baca_('CONTENT_QUEUE');
  const terjadwal = semua.filter(function (c) {
    return /^\d{4}-/.test(c.jadwal_tayang) && [KONTEN.REJECTED, KONTEN.REVISI].indexOf(c.status) < 0;
  });
  const menunggu = semua.filter(function (c) {
    return c.status === KONTEN.DRAFT && adaCatatan_(c.catatan, 'AG-04') && !/^\d{4}-/.test(c.jadwal_tayang);
  });
  let akhir = terjadwal.reduce(function (a, c) { return !a || c.jadwal_tayang > a.jadwal_tayang ? c : a; }, null);
  const perHari = {};
  terjadwal.forEach(function (c) {
    const h = c.jadwal_tayang.slice(0, 10);
    perHari[h] = (perHari[h] || 0) + 1;
  });

  let jumlah = 0;
  let alasanTahan = '';
  while (menunggu.length) {
    // Dua PROMO tidak boleh berurutan. EDUKASI didahulukan setelah PROMO.
    let i = 0;
    if (akhir && akhir.jenis === 'PROMO') {
      i = menunggu.findIndex(function (c) { return c.jenis === 'EDUKASI'; });
      if (i < 0) { alasanTahan = 'menunggu konten EDUKASI agar PROMO tidak berurutan'; break; }
    }
    const slot = slotBerikut_(cfg, akhir && akhir.jadwal_tayang, perHari);
    if (!slot) { alasanTahan = 'slot ' + HARI_KE_DEPAN + ' hari ke depan penuh'; break; }
    const c = menunggu.splice(i, 1)[0];
    ubah_('CONTENT_QUEUE', c._baris, { jadwal_tayang: slot });
    c.jadwal_tayang = slot;
    akhir = c;
    const h = slot.slice(0, 10);
    perHari[h] = (perHari[h] || 0) + 1;
    jumlah++;
  }
  if (jumlah) tulisLog_('AG-05', 'INFO', jumlah + ' konten dijadwalkan dan menunggu persetujuanmu.', jumlah);
  if (menunggu.length) logSekaliSehari_('AG-05', 'INFO', menunggu.length + ' konten ditahan: ' + alasanTahan + '.');
  return { ok: true, dijadwalkan: jumlah, ditahan: menunggu.length };
}

/** Slot dibagi rata dalam jam kerja AG-05, dengan variasi kecil, sebanyak kuota_harian per hari. */
function slotBerikut_(cfg, setelah, perHari) {
  const mulai = menit_(cfg.jam_mulai);
  const lebar = (menit_(cfg.jam_selesai) - mulai) / cfg.kuota_harian;
  const now = new Date();
  const palingAwal = format_(new Date(now.getTime() + 60 * 60000), 'yyyy-MM-dd HH:mm');
  for (let d = 0; d <= HARI_KE_DEPAN; d++) {
    const hari = format_(new Date(now.getTime() + d * 86400000), 'yyyy-MM-dd');
    if ((perHari[hari] || 0) >= cfg.kuota_harian) continue;
    for (let k = 0; k < cfg.kuota_harian; k++) {
      const m = Math.floor(mulai + lebar * (k + 0.35 + Math.random() * 0.3));
      const slot = hari + ' ' + ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2);
      // Setengah lebar slot adalah jarak minimum dari konten sebelumnya pada hari yang sama.
      const terlaluDekat = setelah && setelah.slice(0, 10) === hari &&
        m - menit_(setelah.slice(11)) < lebar / 2;
      if (slot > palingAwal && (!setelah || slot > setelah) && !terlaluDekat) return slot;
    }
  }
  return null;
}

// --------------------------------------------------------- AG-06 Link Guard

function jalankanAG06() { return kerjakan_('AG-06', periksaLink_); }

function periksaLink_(sisa) {
  const produk = {};
  baca_('PRODUCTS').forEach(function (p) { produk[p.prod_id] = p; });
  const hasil = { ok: true, lolos: 0, rusak: 0, manual: 0, menunggu_link: 0 };

  baca_('CONTENT_QUEUE').forEach(function (c) {
    // Kamu boleh meloloskan link sendiri dengan mengubah status ke READY; link tetap diisikan di sini.
    const lolosManual = c.status === KONTEN.READY && c.draf_teks.indexOf(PLACEHOLDER_LINK) >= 0;
    if (c.status !== KONTEN.APPROVED && !lolosManual) return;
    const p = produk[c.prod_id];
    const link = p ? p.link_affiliate : '';
    if (p && (!link || link === 'PENDING_LINK')) {
      hasil.menunggu_link++;
      ubah_('CONTENT_QUEUE', c._baris, {
        status: KONTEN.APPROVED,
        catatan: catat_(c.catatan, 'AG-06', 'link_affiliate ' + p.prod_id + ' belum diisi di tab PRODUCTS'),
      });
      return;
    }
    const catatanManual = 'cek manual, buka link lalu ubah status ke ' + KONTEN.READY + ' bila benar: ' + link;
    if (!lolosManual && c.catatan.indexOf(catatanManual) >= 0) return; // sudah diserahkan kepadamu
    if (hasil.lolos + hasil.rusak + hasil.manual >= sisa) return;

    const cek = !p ? { hasil: 'rusak', alasan: 'prod_id tidak ditemukan' }
      : lolosManual ? { hasil: 'lolos', alasan: 'diloloskan manual' } : cekLink_(p);
    if (cek.hasil === 'lolos') {
      hasil.lolos++;
      ubah_('CONTENT_QUEUE', c._baris, {
        status: KONTEN.READY,
        draf_teks: c.draf_teks.split(PLACEHOLDER_LINK).join(link),
        catatan: catat_(c.catatan, 'AG-06', 'link lolos (' + cek.alasan + ')'),
      });
    } else if (cek.hasil === 'manual') {
      hasil.manual++;
      ubah_('CONTENT_QUEUE', c._baris, { catatan: catat_(c.catatan, 'AG-06', cek.alasan + ', ' + catatanManual) });
      tulisLog_('AG-06', 'WARN', c.content_id + ' perlu cek manual: ' + cek.alasan, 1);
    } else {
      hasil.rusak++;
      ubah_('CONTENT_QUEUE', c._baris, { status: KONTEN.BROKEN_LINK, catatan: catat_(c.catatan, 'AG-06', cek.alasan) });
      tulisLog_('AG-06', 'ERROR', c.content_id + ' ' + KONTEN.BROKEN_LINK + ': ' + cek.alasan, 1);
    }
  });
  if (hasil.lolos) tulisLog_('AG-06', 'INFO', hasil.lolos + ' konten ' + KONTEN.READY + ', link lolos.', hasil.lolos);
  if (hasil.menunggu_link) {
    logSekaliSehari_('AG-06', 'WARN', hasil.menunggu_link + ' konten menunggu link affiliate asli di tab PRODUCTS.');
  }
  return hasil;
}

function cekLink_(p) {
  if (!/^[a-z0-9]+_[a-z0-9]+_\d+$/.test(p.sub_id)) return { hasil: 'rusak', alasan: 'format sub_id salah: ' + p.sub_id };
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+([\/?#]\S*)?$/i.test(p.link_affiliate)) {
    return { hasil: 'rusak', alasan: 'link harus berupa alamat https yang utuh' };
  }
  let kode;
  try {
    kode = UrlFetchApp.fetch(p.link_affiliate, { muteHttpExceptions: true, followRedirects: true }).getResponseCode();
  } catch (err) {
    return /DNS/i.test(String(err)) ? { hasil: 'rusak', alasan: 'alamat situs tidak ditemukan' }
      : { hasil: 'manual', alasan: 'situs tidak bisa dibuka dari server Google' };
  }
  if (kode >= 200 && kode < 300) return { hasil: 'lolos', alasan: 'HTTP ' + kode };
  if (kode === 404 || kode === 410) return { hasil: 'rusak', alasan: 'link mati (HTTP ' + kode + ')' };
  // Marketplace sering menolak pengecekan otomatis (403/429), jadi ini bukan bukti link mati.
  return { hasil: 'manual', alasan: 'HTTP ' + kode };
}

// ------------------------------------------------------------ AG-08 Auditor

function jalankanAG08() { return kerjakan_('AG-08', audit_); }

function audit_() {
  const props = PropertiesService.getScriptProperties();
  const sekarang = format_(new Date(), 'yyyy-MM-dd HH:mm:ss');
  const sejak = props.getProperty('AG08_TERAKHIR') ||
    format_(new Date(Date.now() - 86400000), 'yyyy-MM-dd HH:mm:ss');
  const log = baca_('SYSTEM_LOG');
  const baru = log.filter(function (l) { return l.waktu >= sejak && l.waktu < sekarang && l.agent_id !== 'AG-08'; });
  const hitung = function (level) { return baru.filter(function (l) { return l.level === level; }).length; };
  const alert = [];

  const baris = baca_('OFFICE_CONFIG').map(function (a) {
    const milik = log.filter(function (l) { return l.agent_id === a.agent_id; });
    const terakhir = milik.slice(-BATAS_ERROR_BERUNTUN);
    if (a.status === 'ACTIVE' && terakhir.length === BATAS_ERROR_BERUNTUN &&
        terakhir.every(function (l) { return l.level === 'ERROR'; })) {
      alert.push(a.agent_id + ' gagal ' + BATAS_ERROR_BERUNTUN + ' kali beruntun, disarankan PAUSED.');
    }
    return a.agent_id + ' ' + a.nama + ': ' + a.status +
      (a.kuota_harian === '' ? '' : ', ' + terpakai_(a.agent_id, log) + '/' + a.kuota_harian + ' hari ini');
  });

  // Lonjakan: klik terbaru lebih dari 3 kali rata-rata sebelumnya dan minimal 50.
  const perSub = {};
  baca_('CASHIER_LEDGER').sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).forEach(function (r) {
    (perSub[r.sub_id] = perSub[r.sub_id] || []).push(Number(r.klik));
  });
  Object.keys(perSub).forEach(function (s) {
    const klik = perSub[s];
    const akhir = klik.pop();
    if (klik.length < 3 || akhir < 50) return;
    const rata = klik.reduce(function (a, b) { return a + b; }, 0) / klik.length;
    if (akhir > rata * 3) alert.push('Klik ' + s + ' melonjak: ' + akhir + ', biasanya ' + Math.round(rata) + '.');
  });

  const perStatus = {};
  baca_('CONTENT_QUEUE').forEach(function (c) { perStatus[c.status] = (perStatus[c.status] || 0) + 1; });
  const ringkasan = ['Laporan ' + sekarang.slice(0, 16)].concat(baris, [
    'Konten: ' + (Object.keys(perStatus).map(function (s) { return s + ' ' + perStatus[s]; }).join(', ') || 'kosong'),
    'Log baru: ' + hitung('ERROR') + ' ERROR, ' + hitung('WARN') + ' WARN',
  ], alert.map(function (a) { return 'ALERT: ' + a; })).join('\n');

  // Pengiriman ke Telegram ditambahkan pada tahap berikutnya. Untuk sekarang laporan ada di SYSTEM_LOG.
  tulisLog_('AG-08', alert.length ? 'WARN' : 'INFO', ringkasan);
  props.setProperty('AG08_TERAKHIR', sekarang);
  return { ok: true, ringkasan: ringkasan, alert: alert };
}

// ------------------------------------------- Pengecekan status, jam, dan kuota

/** Semua agen lewat sini: kunci dulu, cek izin kerja, lalu catat ERROR bila gagal. */
function kerjakan_(agen, kerja) {
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(30000)) return { ok: false, error: 'Kantor sedang sibuk, coba lagi' };
  try {
    const izin = cekIzin_(agen);
    if (izin.alasan) {
      logSekaliSehari_(agen, 'INFO', 'Berhenti: ' + izin.alasan);
      return { ok: false, error: izin.alasan };
    }
    return kerja(izin.sisa);
  } catch (err) {
    tulisLog_(agen, 'ERROR', 'Gagal: ' + err.message);
    return { ok: false, error: 'Terjadi kesalahan, lihat SYSTEM_LOG' };
  } finally {
    SpreadsheetApp.flush();
    kunci.releaseLock();
  }
}

function cekIzin_(agen) {
  const cfg = config_(agen);
  if (cfg.status !== 'ACTIVE') return { alasan: agen + ' berstatus ' + (cfg.status || 'kosong') + '.' };
  if (agen === 'AG-08') return { sisa: Infinity }; // laporan tetap jalan di luar jam kerja
  const mulai = menit_(cfg.jam_mulai);
  const selesai = menit_(cfg.jam_selesai);
  if (!(mulai < selesai)) throw new Error('jam_mulai harus lebih awal dari jam_selesai untuk ' + agen);
  const kini = menit_(format_(new Date(), 'HH:mm'));
  if (kini < mulai || kini >= selesai) return { alasan: 'di luar jam kerja.' };
  if (cfg.kuota_harian === '' || !Number.isInteger(cfg.kuota_harian) || cfg.kuota_harian < 0) {
    throw new Error('kuota_harian ' + agen + ' harus angka bulat');
  }
  // Kuota AG-05 adalah jumlah konten tayang per hari, dihitung saat memilih slot.
  const sisa = cfg.kuota_harian - (agen === 'AG-05' ? 0 : terpakai_(agen, baca_('SYSTEM_LOG')));
  if (sisa <= 0) return { alasan: 'kuota harian habis.' };
  return { sisa: sisa };
}

function terpakai_(agen, log) {
  const hari = format_(new Date(), 'yyyy-MM-dd');
  return log.reduce(function (n, l) {
    return l.agent_id === agen && l.waktu.slice(0, 10) === hari ? n + (Number(l.jumlah) || 0) : n;
  }, 0);
}

function config_(agen) {
  const cfg = baca_('OFFICE_CONFIG').filter(function (a) { return a.agent_id === agen; })[0];
  if (!cfg) throw new Error(agen + ' tidak ada di OFFICE_CONFIG');
  return cfg;
}

// ------------------------------------------------------------------- Bantuan

function angka_(tab, kolom) {
  return (tab === 'CASHIER_LEDGER' ? KOLOM_ANGKA_LEDGER : KOLOM_ANGKA).indexOf(kolom) >= 0;
}

function format_(tanggal, pola) { return Utilities.formatDate(tanggal, TZ, pola); }

function menit_(jam) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(jam));
  if (!m) throw new Error('Jam tidak valid: "' + jam + '", pakai format 08:00');
  return Number(m[1]) * 60 + Number(m[2]);
}

function teks_(v) { return v === undefined || v === null ? '' : String(v).trim(); }

function wajib_(item, kolom) {
  const v = teks_(item[kolom]);
  if (!v) throw new Tolak_(kolom + ' kosong');
  return v;
}

function pilih_(item, kolom, pilihan) {
  const v = wajib_(item, kolom);
  if (pilihan.indexOf(v) < 0) throw new Tolak_(kolom + ' harus ' + pilihan.join(' atau '));
  return v;
}

function sheet_(tab) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab);
  if (!sheet) throw new Error('Tab ' + tab + ' belum ada, jalankan "Siapkan kantor"');
  return sheet;
}

/** Semua baris sebagai objek. _baris adalah nomor baris di Sheets. */
function baca_(tab) {
  const sheet = sheet_(tab);
  const akhir = sheet.getLastRow();
  if (akhir < 2) return [];
  const kolom = TABS[tab];
  return sheet.getRange(2, 1, akhir - 1, kolom.length).getValues().map(function (nilai, i) {
    const r = { _baris: i + 2 };
    kolom.forEach(function (k, j) {
      let v = nilai[j];
      if (v instanceof Date) v = format_(v, /^jam_/.test(k) ? 'HH:mm' : k === 'tanggal' ? 'yyyy-MM-dd' :
        k === 'waktu' ? 'yyyy-MM-dd HH:mm:ss' : 'yyyy-MM-dd HH:mm');
      r[k] = angka_(tab, k) ? v : String(v);
    });
    return r;
  }).filter(function (r) { return r[kolom[0]] !== ''; });
}

function saring_(tab, kolom, nilai) {
  return baca_(tab).filter(function (r) { return nilai.indexOf(r[kolom]) >= 0; });
}

function cari_(tab, kolom, nilai) {
  const r = saring_(tab, kolom, [nilai])[0];
  if (!r) throw new Tolak_(nilai + ' tidak ditemukan');
  return r;
}

/** Teks dari luar tidak boleh berubah menjadi rumus Sheets. */
function aman_(v) { return typeof v === 'string' && /^[=+']/.test(v) ? "'" + v : v; }

function tambah_(tab, isi) {
  const nilai = TABS[tab].map(function (k) { return aman_(isi[k] === undefined ? '' : isi[k]); });
  const sheet = sheet_(tab);
  const baris = sheet.getLastRow() + 1;
  if (baris > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 200);
  sheet.getRange(baris, 1, 1, nilai.length).setValues([nilai]);
}

function ubah_(tab, baris, isi) {
  const sheet = sheet_(tab);
  Object.keys(isi).forEach(function (k) {
    sheet.getRange(baris, TABS[tab].indexOf(k) + 1).setValue(aman_(isi[k]));
  });
}

/** Pakai ID kiriman bila sah dan belum dipakai; bila kosong, buat ID berikutnya untuk hari ini. */
function idBaru_(awalan, daftar, kolom, usulan) {
  const ada = daftar.map(function (r) { return r[kolom]; });
  if (usulan) {
    if (!new RegExp('^' + awalan + '-\\d{8}-\\d{2,}$').test(usulan)) throw new Tolak_('format ' + kolom + ' salah: ' + usulan);
    if (ada.indexOf(usulan) >= 0) throw new Tolak_(kolom + ' sudah dipakai: ' + usulan);
    return usulan;
  }
  const dasar = awalan + '-' + format_(new Date(), 'yyyyMMdd') + '-';
  let n = 1;
  while (ada.indexOf(dasar + ('0' + n).slice(-Math.max(2, String(n).length))) >= 0) n++;
  return dasar + ('0' + n).slice(-Math.max(2, String(n).length));
}

/** Kolom catatan berisi satu baris per agen, misalnya "AG-04: brief ...". */
function catat_(catatan, agen, isi) {
  const lain = String(catatan).split('\n').filter(function (b) { return b && b.indexOf(agen + ': ') !== 0; });
  return lain.concat(agen + ': ' + String(isi).replace(/\s+/g, ' ')).join('\n');
}

function adaCatatan_(catatan, agen) {
  return String(catatan).split('\n').some(function (b) { return b.indexOf(agen + ': ') === 0; });
}

function tulisLog_(agen, level, pesan, jumlah) {
  tambah_('SYSTEM_LOG', {
    waktu: format_(new Date(), 'yyyy-MM-dd HH:mm:ss'), agent_id: agen, level: level, pesan: pesan, jumlah: jumlah || 0,
  });
}

/** Untuk pesan rutin dari jadwal per jam, supaya SYSTEM_LOG tidak penuh. */
function logSekaliSehari_(agen, level, pesan) {
  const hari = format_(new Date(), 'yyyy-MM-dd');
  const sudah = baca_('SYSTEM_LOG').some(function (l) {
    return l.agent_id === agen && l.pesan === pesan && l.waktu.slice(0, 10) === hari;
  });
  if (!sudah) tulisLog_(agen, level, pesan);
}
