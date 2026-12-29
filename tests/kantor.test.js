// Simulasi Google Sheets untuk menguji apps-script/Code.gs. Jalankan: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KODE = fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8');

function kantor(waktu = '2026-12-25T03:00:00Z', luar = null) { // 10:00 WIB
  const sheets = {};
  const props = {};
  const jam = { t: Date.parse(waktu) };
  const http = {};
  const triggers = [];
  class Tanggal extends Date {
    constructor(...a) { super(...(a.length ? a : [jam.t])); }
    static now() { return jam.t; }
  }
  const buatSheet = () => {
    const isi = [];
    const s = { isi, maks: 10, format: {},
      getLastRow: () => isi.length, getMaxRows: () => s.maks,
      insertRowsAfter: (_, n) => { s.maks += n; }, setFrozenRows() {},
      deleteRow: (n) => isi.splice(n - 1, 1),
      getRange(b, k, nb = 1, nk = 1) {
        const g = {
          getValues: () => Array.from({ length: nb }, (_, i) =>
            Array.from({ length: nk }, (_, j) => isi[b - 1 + i]?.[k - 1 + j] ?? '')),
          setValues(v) {
            assert.ok(b + nb - 1 <= s.maks, 'di luar batas sheet');
            v.forEach((r, i) => r.forEach((x, j) => {
              assert.ok(!(typeof x === 'string' && x.startsWith('=')), 'rumus tertulis ke sheet');
              (isi[b - 1 + i] ??= [])[k - 1 + j] = typeof x === 'string' ? x.replace(/^'/, '') : x;
            }));
            return g;
          },
          setValue: (x) => g.setValues([[x]]),
          setFontWeight: () => g, setDataValidation: () => g,
          setNumberFormat(f) { s.format[k] = f; return g; },
        };
        return g;
      } };
    return s;
  };
  // Layar Google Sheets tiruan: jawab berisi jawaban prompt dan tombol menurut urutan.
  const layar = { jawab: [], pesan: [], dialog: [], menu: [], web: null };
  const buatMenu = () => { const m = { addItem: (t, f) => { layar.menu.push(f); return m; }, addSeparator: () => m, addSubMenu: () => m, addToUi() {} }; return m; };
  const ui = { ButtonSet: {}, Button: { OK: 'OK', YES: 'YES', NO: 'NO' }, createMenu: buatMenu,
    prompt(j, p) { layar.pesan.push(p); const a = layar.jawab.shift(); return { getSelectedButton: () => (a === undefined ? 'CANCEL' : 'OK'), getResponseText: () => a }; },
    alert(...a) { layar.pesan.push(a.slice(0, 2).join('\n')); return a.length > 2 && !/^(Kantor sudah|Setup belum)/.test(a[0]) ? layar.jawab.shift() ?? 'NO' : 'OK'; },
    showModalDialog: (o) => layar.dialog.push(o.h) };
  const ss = { toast() {}, setSpreadsheetTimeZone() {}, getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => (sheets[n] = buatSheet()) };
  const validasi = { requireValueInList: () => validasi, setAllowInvalid: () => validasi, build: () => ({}) };
  const pemicu = (fn) => { const t = { getHandlerFunction: () => fn, timeBased: () => t, everyMinutes: () => t,
    everyDays: () => t, atHour: () => t, inTimezone: () => t, create: () => triggers.push(t) }; return t; };
  // Google Drive tiruan: folder berisi folder dan dokumen.
  const drive = { folder: {}, doc: {}, tutup: false };
  const berkas = (i) => {
    const d = drive.doc[i];
    if (!d || drive.tutup) throw new Error('No item');
    const f = { getId: () => i, getName: () => d.nama, getMimeType: () => d.mime ?? 'application/vnd.google-apps.document', getSize: () => (d.isi ?? '').length,
      getLastUpdated: () => new Date(d.t), getBlob: () => ({ getDataAsString: () => d.isi }), setTrashed: (x) => { d.buang = x; },
      setName(n) { d.nama = n; return f; }, moveTo(x) { d.di = x; return f; } };
    return f;
  };
  const dokumen = (id) => { const d = drive.doc[id]; if (!d || d.buang || drive.tutup) throw new Error('No item');
    return { getId: () => id, getUrl: () => 'https://docs.google.com/document/d/' + id, getBody: () => ({ setText: (t) => { d.isi = t; d.t = jam.t; }, getText: () => d.isi }), saveAndClose() {} }; };
  const buatFolder = (nama, induk = null, id = 'folder-otomatis-' + String(Object.keys(drive.folder).length).padStart(8, '0')) => {
    const f = { getId: () => id, getName: () => nama, induk, getFiles() { const a = Object.entries(drive.doc).filter(([, d]) => d.di === f && !d.buang).map(([i]) => berkas(i)); return { hasNext: () => a.length > 0, next: () => a.shift() }; }, createFolder: (n) => buatFolder(n, id),
      };
    return (drive.folder[id] = f);
  };
  const ctx = vm.createContext({
    DriveApp: { createFolder: (n) => buatFolder(n), getFolderById(i) { if (drive.tutup || !drive.folder[i]) throw new Error('No item'); return drive.folder[i]; },
      getFileById: berkas },
    DocumentApp: { openById: dokumen, create(nama) { const id = 'doc' + Object.keys(drive.doc).length; drive.doc[id] = { nama, t: jam.t }; return dokumen(id); } },
    Date: Tanggal,
    HtmlService: { createHtmlOutput: (h) => { const o = { h, setWidth: () => o, setHeight: () => o }; return o; } },
    SpreadsheetApp: { getUi: () => ui, getActiveSpreadsheet: () => ss, newDataValidation: () => validasi, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null,
      setProperty: (k, v) => { assert.equal(typeof v, 'string'); props[k] = v; }, deleteProperty: (k) => { delete props[k]; },
      getProperties: () => ({ ...props }), setProperties: (o) => Object.assign(props, o) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => t }) },
    ScriptApp: { getService: () => ({ getUrl: () => layar.web }), getProjectTriggers: () => [...triggers], newTrigger: pemicu, deleteTrigger: (t) => triggers.splice(triggers.indexOf(t), 1) },
    UrlFetchApp: { fetch(u, o) {
      const r = typeof http[u] === 'function' || !luar ? http[u] : http[u] ?? luar(u, o);
      if (r instanceof Error) throw r;
      return { getResponseCode: () => r?.kode ?? r, getContentText: () => r.isi };
    } },
    Utilities: {
      parseCsv: (t, p) => t.split('\n').map((b) => b.split(p)),
      getUuid: () => require('node:crypto').randomUUID(),
      formatDate(d, tz, pola) {
        const geser = { 'Asia/Jakarta': 7, 'America/Los_Angeles': -8 }[tz];
        assert.ok(geser, tz);
        const x = new Date(d.getTime() + geser * 3600e3).toISOString();
        const m = { yyyy: x.slice(0, 4), MM: x.slice(5, 7), dd: x.slice(8, 10), HH: x.slice(11, 13), mm: x.slice(14, 16), ss: x.slice(17, 19) };
        return pola.replace(/yyyy|MM|dd|HH|mm|ss/g, (k) => m[k]);
      },
    },
  });
  vm.runInContext(KODE, ctx);
  ctx.siapkanKantor();
  const baris = (tab) => { const [h, ...r] = sheets[tab].isi; return r.map((v) => Object.fromEntries(h.map((k, i) => [k, v[i]]))); };
  const set = (tab, i, k, v) => { sheets[tab].isi[i + 1][sheets[tab].isi[0].indexOf(k)] = v; };
  const post = (isi) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ secret: props.WEBHOOK_SECRET, ...isi }) } }));
  const kirim = (agent_id, ...items) => post({ agent_id, aksi: 'tulis', items });
  return { ctx, sheets, props, jam, http, triggers, baris, set, post, kirim, drive, buatFolder, layar };
}

const kandidat = (n, x = {}) => ({ nama_produk: 'Keyboard ' + n, platform: 'Shopee Affiliate', sub_id: 'ag01_desk_0' + n,
  komisi_est: '5%', catatan_masalah: 'Kabel berantakan', ...x });
const lolos = (id) => ({ prod_id: id, status_kurasi: 'APPROVED_FOR_CONTENT' });
const draf = (id, jenis, judul) => ({ prod_id: id, jenis, judul_hook: judul, draf_teks: 'Cek di {{LINK}}' });
const P1 = 'PRD-20261225-01';
const C = (n) => 'CNT-20261225-0' + n;

function sampaiDraf(k, ...jenis) {
  k.kirim('AG-01', kandidat(1));
  k.kirim('AG-02', lolos(P1));
  k.kirim('AG-03', ...jenis.map((j, i) => draf(P1, j, 'Judul ' + i)));
  k.kirim('AG-04', ...jenis.map((_, i) => ({ content_id: C(i + 1), judul_hook: 'Hook ' + i, brief: 'Foto meja' })));
}

test('siapkanKantor membuat 6 tab dan aman diulang', () => {
  const k = kantor();
  assert.deepEqual(Object.keys(k.sheets), ['OFFICE_CONFIG', 'PRODUCTS', 'CONTENT_QUEUE', 'CASHIER_LEDGER', 'SYSTEM_LOG', 'TUGAS']);
  const rahasia = k.props.WEBHOOK_SECRET;
  assert.equal(rahasia.length, 64);
  k.kirim('AG-01', kandidat(1));
  k.ctx.siapkanKantor();
  assert.equal(k.baris('OFFICE_CONFIG').length, 8);
  assert.equal(k.baris('PRODUCTS').length, 1);
  assert.equal(k.props.WEBHOOK_SECRET, rahasia);
  assert.ok(!JSON.stringify(Object.values(k.sheets).map((s) => s.isi)).includes(rahasia));
  k.ctx.nyalakanKantor(); k.ctx.nyalakanKantor();
  assert.equal(k.triggers.length, 2);
  k.ctx.matikanKantor();
  assert.equal(k.triggers.length, 0);
});

test('kolom yang diubah pengguna tidak ditimpa', () => {
  const k = kantor();
  k.sheets.PRODUCTS.isi[0][0] = 'lain';
  assert.throws(() => k.ctx.siapkanKantor(), /berbeda dari skema/);
});

test('webhook menolak secret salah atau belum dipasang', () => {
  const k = kantor();
  assert.equal(k.post({ secret: 'salah', agent_id: 'AG-01', items: [kandidat(1)] }).ok, false);
  delete k.props.WEBHOOK_SECRET;
  assert.equal(JSON.parse(k.ctx.doPost({ postData: { contents: '{"agent_id":"AG-01","aksi":"baca"}' } })).ok, false);
  assert.equal(JSON.parse(k.ctx.doPost({ postData: { contents: 'bukan json' } })).ok, false);
  assert.equal(JSON.parse(k.ctx.doPost({ postData: { contents: 'null' } })).ok, false);
  assert.equal(k.baris('PRODUCTS').length, 0);
});

test('alur penuh AG-01 sampai READY', () => {
  const k = kantor();
  sampaiDraf(k, 'PROMO');
  const p = k.baris('PRODUCTS')[0];
  assert.equal(p.prod_id, P1);
  assert.equal(p.catatan_masalah, 'Kabel berantakan');
  assert.equal(k.ctx.jalankanAG05().dijadwalkan, 1);
  let c = k.baris('CONTENT_QUEUE')[0];
  assert.match(c.jadwal_tayang, /^2026-12-25 \d\d:\d\d$/);
  assert.equal(c.status, 'DRAFT');
  assert.equal(k.ctx.jalankanAG06().lolos, 0); // belum disetujui
  k.set('CONTENT_QUEUE', 0, 'status', 'APPROVED');
  assert.equal(k.ctx.jalankanAG06().menunggu_link, 1);
  k.set('PRODUCTS', 0, 'link_affiliate', 'https://s.shopee.co.id/abc');
  k.http['https://s.shopee.co.id/abc'] = 200;
  assert.equal(k.ctx.jalankanAG06().lolos, 1);
  c = k.baris('CONTENT_QUEUE')[0];
  assert.equal(c.status, 'READY');
  assert.equal(c.draf_teks, 'Cek di https://s.shopee.co.id/abc');
  assert.match(c.catatan, /AG-04: Foto meja\nAG-06: link lolos/);
});

test('AG-01 menolak duplikat dan sub_id salah, rumus jadi teks', () => {
  const k = kantor();
  k.kirim('AG-01', kandidat(1));
  const r = k.kirim('AG-01', kandidat(1), kandidat(2, { sub_id: 'desk-1' }), kandidat(3, { nama_produk: '=IMPORTXML("x")' }), null);
  assert.equal(r.diterima.length, 1);
  assert.equal(r.ditolak.length, 3);
  assert.equal(k.baris('PRODUCTS')[1].nama_produk, '=IMPORTXML("x")');
});

test('status PAUSED, jam kerja, dan kuota menghentikan agen', () => {
  const k = kantor();
  k.set('OFFICE_CONFIG', 0, 'kuota_harian', 2);
  assert.equal(k.kirim('AG-01', kandidat(1), kandidat(2), kandidat(3)).ditahan, 1);
  assert.match(k.kirim('AG-01', kandidat(4)).error, /kuota/);
  k.jam.t += 86400e3;
  assert.equal(k.kirim('AG-01', kandidat(4)).diterima.length, 1); // kuota baru esok hari
  k.set('OFFICE_CONFIG', 0, 'status', 'PAUSED');
  assert.match(k.kirim('AG-01', kandidat(5)).error, /PAUSED/);
  k.jam.t = Date.parse('2026-12-25T15:00:00Z'); // 22:00 WIB
  assert.match(k.ctx.jalankanAG05().error, /jam kerja/);
  k.ctx.jalankanAG05();
  assert.equal(k.baris('SYSTEM_LOG').filter((l) => /jam kerja/.test(l.pesan)).length, 1);
  assert.equal(k.ctx.jalankanAG08().ok, true); // AG-08 tetap jalan
});

test('AG-02 WARN bila mayoritas ditolak, alasan wajib saat REJECTED', () => {
  const k = kantor();
  k.kirim('AG-01', kandidat(1), kandidat(2));
  const tolak = (n, alasan) => ({ prod_id: 'PRD-20261225-0' + n, status_kurasi: 'REJECTED', alasan });
  assert.equal(k.kirim('AG-02', tolak(1)).ditolak.length, 1);
  k.kirim('AG-02', tolak(1, 'rating buruk'), tolak(2, 'dilarang'));
  assert.equal(k.baris('PRODUCTS')[0].catatan, 'AG-02: rating buruk');
  assert.ok(k.baris('SYSTEM_LOG').some((l) => l.level === 'WARN' && /2 dari 2/.test(l.pesan)));
});

test('AG-03 hanya untuk produk lolos dan tanpa link langsung; AG-04 bisa mengembalikan draf', () => {
  const k = kantor();
  k.kirim('AG-01', kandidat(1));
  assert.match(k.kirim('AG-03', draf(P1, 'PROMO', 'A')).ditolak[0].alasan, /belum lolos/);
  k.kirim('AG-02', lolos(P1));
  assert.match(k.kirim('AG-03', { ...draf(P1, 'PROMO', 'A'), draf_teks: 'https://x.co' }).ditolak[0].alasan, /link langsung/);
  k.kirim('AG-03', draf(P1, 'PROMO', 'A'));
  k.kirim('AG-04', { content_id: C(1), kembalikan: true, alasan: 'masalah kabur' });
  assert.equal(k.baris('CONTENT_QUEUE')[0].status, 'REVISI');
  k.kirim('AG-03', { ...draf(P1, 'PROMO', 'A baru'), content_id: C(1) });
  assert.equal(k.baris('CONTENT_QUEUE').length, 1);
  assert.equal(k.baris('CONTENT_QUEUE')[0].status, 'DRAFT');
  assert.equal(k.post({ agent_id: 'AG-04', aksi: 'baca' }).data.content_queue.length, 1);
});

test('AG-05 menjaga kuota per hari dan PROMO tidak berurutan', () => {
  for (let i = 0; i < 50; i++) {
    const k = kantor('2026-12-25T01:30:00Z'); // 08:30 WIB
    k.set('OFFICE_CONFIG', 4, 'kuota_harian', 2);
    sampaiDraf(k, 'PROMO', 'PROMO', 'EDUKASI', 'PROMO', 'PROMO');
    const r = k.ctx.jalankanAG05();
    assert.equal(r.dijadwalkan, 3);
    assert.equal(r.ditahan, 2);
    const urut = k.baris('CONTENT_QUEUE').filter((c) => /^\d/.test(c.jadwal_tayang)).sort((a, b) => a.jadwal_tayang < b.jadwal_tayang ? -1 : 1);
    assert.deepEqual(urut.map((c) => c.jenis), ['PROMO', 'EDUKASI', 'PROMO']);
    const hari = {};
    urut.forEach((c) => { const [h, j] = c.jadwal_tayang.split(' '); hari[h] = (hari[h] || 0) + 1; assert.ok(j >= '08:00' && j < '21:00'); });
    assert.ok(Math.max(...Object.values(hari)) <= 2);
    assert.equal(k.ctx.jalankanAG05().dijadwalkan, 0);
  }
});

test('AG-06 membedakan link mati, pengecekan ditolak, dan lolos manual', () => {
  const k = kantor();
  const L = 'https://s.shopee.co.id/abc';
  sampaiDraf(k, 'PROMO');
  k.set('PRODUCTS', 0, 'link_affiliate', L);
  k.set('CONTENT_QUEUE', 0, 'status', 'APPROVED');
  k.http[L] = 403;
  assert.equal(k.ctx.jalankanAG06().manual, 1);
  assert.equal(k.ctx.jalankanAG06().manual, 0); // tidak diulang tiap jam
  assert.equal(k.baris('CONTENT_QUEUE')[0].status, 'APPROVED');
  k.set('CONTENT_QUEUE', 0, 'status', 'READY');
  assert.equal(k.ctx.jalankanAG06().lolos, 1);
  assert.equal(k.baris('CONTENT_QUEUE')[0].draf_teks, 'Cek di ' + L);
  for (const [link, jawab] of [[L, 404], ['http://x.co/a', 200], ['https://mati.co/a', new Error('DNS error')]]) {
    k.http[link] = jawab;
    k.set('PRODUCTS', 0, 'link_affiliate', link);
    k.set('CONTENT_QUEUE', 0, 'status', 'APPROVED');
    k.ctx.jalankanAG06();
    assert.equal(k.baris('CONTENT_QUEUE')[0].status, 'BROKEN_LINK', link);
  }
  assert.match(k.ctx.jalankanAG08().alert.join(), /AG-06 gagal 3 kali/);
});

test('AG-07 memperbarui baris yang sama dan memberi WARN', () => {
  const k = kantor();
  k.kirim('AG-01', kandidat(1));
  const rekap = (x) => ({ tanggal: '2026-12-24', prod_id: P1, sub_id: 'ag01_desk_01', klik: 10, order: 1,
    komisi_est: 1000, komisi_approved: 0, status_payout: 'PENDING', ...x });
  k.kirim('AG-07', rekap());
  k.kirim('AG-07', rekap({ status_payout: 'APPROVED', komisi_approved: 500 }));
  assert.equal(k.baris('CASHIER_LEDGER').length, 1);
  assert.ok(k.baris('SYSTEM_LOG').some((l) => l.level === 'WARN' && /50% di bawah/.test(l.pesan)));
  assert.equal(k.kirim('AG-07', rekap({ sub_id: 'ag01_lain_01' })).ditolak.length, 1);
  assert.equal(k.kirim('AG-07', rekap({ klik: '10' })).ditolak.length, 1);
  k.kirim('AG-07', rekap({ tanggal: '2026-12-22', status_payout: 'REJECTED' }), rekap({ tanggal: '2026-12-23', status_payout: 'REJECTED' }));
  assert.ok(k.baris('SYSTEM_LOG').some((l) => /2 kali REJECTED/.test(l.pesan)));
  k.kirim('AG-07', rekap({ tanggal: '2026-12-25', klik: 500 }));
  assert.match(k.ctx.jalankanAG08().ringkasan, /Klik ag01_desk_01 melonjak: 500/);
});

// ---------------------------------------------- Gemini, Telegram, dan halaman

const DATA_JS = fs.readFileSync(path.join(__dirname, '../kantor/data.js'), 'utf8');
const json = (kode, isi) => ({ kode, isi: JSON.stringify(isi) });

const data_tugas = (p) => /<tugas>\n([^]*)\n<\/tugas>/.exec(p.params.messages[0].content)?.[1];
/** Dunia luar tiruan: GitHub, Gemini, dan Telegram. */
function dunia() {
  // w.gemini(model, no) bisa mengganti jawaban model; w.saat() dipanggil selama Gemini bekerja.
  const w = { permintaan: [], coba: [], jawab: {}, stop: 'STOP', kirim: [], edit: [], update: [], tgGagal: false };
  w.fetch = (u, o) => {
    if (u.startsWith('https://raw.githubusercontent.com/')) return { kode: 200, isi: DATA_JS };
    // Hanya deployment ABC yang terbuka; alamat lain meminta login.
    if (u.startsWith('https://script.google.com/')) return /\/(ABC|XYZ)\//.test(u) ? { kode: 200, isi: w.web(o.payload) } : { kode: 200, isi: '<html>Masuk' };
    const g = /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/?([\w.-]*)(:generateContent|\?pageSize=1)$/.exec(u);
    if (g) {
      if (!/^kunci-(gemini|benar)$/.test(o.headers['x-goog-api-key'])) return json(400, { error: { message: 'API key not valid. Please pass a valid API key.' } });
      if (g[2] !== ':generateContent') return json(200, { models: [] });
      const isi = JSON.parse(o.payload);
      w.coba.push(g[1]);
      const lain = w.gemini && w.gemini(g[1]);
      if (lain) return lain;
      if (!isi.systemInstruction) return json(200, { candidates: [{ finishReason: 'STOP' }] });
      const params = { model: g[1], system: isi.systemInstruction.parts[0].text, messages: [{ content: isi.contents[0].parts[0].text }], isi };
      const p = { agen: /^# (AG-\d\d) /m.exec(params.system)?.[1] ?? 'AG-01', params };
      w.permintaan.push(p);
      w.saat?.(p);
      const data = JSON.parse(/<data>\n(.*)\n<\/data>/s.exec(params.messages[0].content)[1]);
      const teks = JSON.stringify({ items: (data_tugas(p) && w.tugas ? w.tugas : w.jawab[p.agen])(data) });
      return json(200, { candidates: [{ finishReason: w.stop, content: { parts: [{ text: 'berpikir', thought: true }, { text: teks.slice(0, 9) }, { text: teks.slice(9) }] } }] });
    }
    const t = /^https:\/\/api\.telegram\.org\/bot123:abc\/(\w+)$/.exec(u);
    if (t) {
      if (w.tgGagal) throw new Error('Address unavailable: ' + u);
      const isi = JSON.parse(o.payload);
      if (t[1] === 'getUpdates') return json(200, { ok: true, result: w.update.filter((x) => x.update_id >= (isi.offset ?? 0)) });
      (t[1] === 'sendMessage' ? w.kirim : w.edit).push(isi);
      return json(200, { ok: true, result: {} });
    }
    return u.startsWith('https://s.shopee.co.id/') ? 200 : 404;
  };
  w.jawab = {
    'AG-01': () => [{ nama_produk: 'Lampu', platform: 'Shopee', sub_id: 'ag01_desk_01', komisi_est: 'belum diketahui', catatan_masalah: 'Silau' }],
    'AG-02': (d) => d.produk.map((p) => ({ prod_id: p.prod_id, status_kurasi: 'APPROVED_FOR_CONTENT', alasan: 'Ulasan baik', komisi_est: '' })),
    'AG-03': (d) => d.produk_baru.flatMap((p) => [
      { content_id: '', prod_id: p.prod_id, jenis: 'EDUKASI', judul_hook: 'Kenapa silau', draf_teks: 'Atur arah lampu.' },
      { content_id: '', prod_id: p.prod_id, jenis: 'PROMO', judul_hook: 'Lampu lipat', draf_teks: 'Link afiliasi: {{LINK}}' }]),
    'AG-04': (d) => d.konten.map((c) => ({ content_id: c.content_id, judul_hook: c.judul_hook + '?', variasi_hook: ['a', 'b'], brief: 'Meja', kembalikan: false, alasan: '' })),
  };
  return w;
}
function menyala(waktu) {
  const w = dunia();
  const k = kantor(waktu, w.fetch);
  w.web = (isi) => k.ctx.doPost({ postData: { contents: isi } });
  Object.assign(k.props, { GEMINI_API_KEY: 'kunci-gemini', TELEGRAM_BOT_TOKEN: '123:abc', TELEGRAM_CHAT_ID: '77' });
  const putar = (n = 1) => { while (n--) { k.ctx.jalankanKantor(); k.jam.t += 600e3; } };
  let no = 0;
  const tekan = (data, chat = 77) => w.update.push({ update_id: ++no, callback_query: { data, message: { message_id: 5, text: 'isi', chat: { id: chat } } } });
  return { ...k, w, putar, tekan };
}

test('kantor menyala: riset sampai POSTED dengan Gemini dan Telegram', () => {
  const k = menyala('2026-12-25T01:00:00Z');
  k.set('OFFICE_CONFIG', 0, 'kuota_harian', 1);
  k.putar(10);
  assert.deepEqual(k.w.permintaan.map((p) => p.agen), ['AG-01', 'AG-02', 'AG-03', 'AG-04']);
  const minta = k.w.kirim.filter((m) => m.reply_markup);
  assert.equal(minta.length, 2);
  assert.match(minta[0].text, /Minta persetujuan CNT-20261225-01/);
  assert.equal(k.w.kirim.filter((m) => /Butuh link/.test(m.text)).length, 1);

  k.tekan('setuju|' + C(1), 99); // orang lain
  k.putar();
  assert.equal(k.baris('CONTENT_QUEUE')[0].status, 'DRAFT');
  k.tekan('setuju|' + C(1)); k.tekan('setuju|' + C(2));
  k.set('PRODUCTS', 0, 'link_affiliate', 'https://s.shopee.co.id/abc');
  k.putar();
  assert.deepEqual(k.baris('CONTENT_QUEUE').map((c) => c.status), ['READY', 'READY']);
  assert.equal(k.baris('CONTENT_QUEUE')[1].draf_teks, 'Link afiliasi: https://s.shopee.co.id/abc');
  assert.match(k.w.edit[0].text, /^Disetujui/);
  k.tekan('posting|' + C(1)); k.tekan('tolak|' + C(2));
  k.putar(2);
  assert.deepEqual(k.baris('CONTENT_QUEUE').map((c) => c.status), ['POSTED', 'READY']);
  assert.match(k.w.edit.at(-1).text, /^Tidak diubah, status sekarang READY/);
  assert.equal(k.w.kirim.filter((m) => /^Siap diposting/.test(m.text)).length, 2);
  const dok = Object.values(k.drive.doc);
  assert.deepEqual(dok.map((d) => d.di.getName()), ['3. Sudah jadi', '3. Sudah jadi']); // satu dokumen per konten, dipindah
  assert.match(dok[1].isi, /^Lampu lipat\?\n\nLink afiliasi: https:\/\/s\.shopee[\s\S]*AG-04: Meja/);
  assert.ok(!/TG-|FILE/.test(dok[1].isi));
  assert.ok(!k.baris('SYSTEM_LOG').some((l) => l.level === 'ERROR'), JSON.stringify(k.baris('SYSTEM_LOG')));
});

const penuh = (hari) => json(429, { error: { message: 'You exceeded your current quota', details: [{ violations: [{ quotaId: 'GenerateRequestsPer' + (hari ? 'Day' : 'Minute') + 'PerProjectPerModel-FreeTier' }] }] } });

test('permintaan Gemini memuat skill, fokus, dan skema, dan hasil tanpa web ditandai', () => {
  const k = menyala();
  k.w.saat = () => { k.selama = k.props['AI_AG-01']; k.w.saat = null; };
  k.putar();
  const p = k.w.permintaan[0].params;
  assert.equal(p.model, 'gemini-3.8-flash');
  assert.match(p.system, /# AG-01 Scout/);
  assert.match(p.system, /Proyek: Afiliasi/);
  assert.match(p.system, /tidak bisa membuka web/);
  assert.equal(p.isi.generationConfig.responseJsonSchema.additionalProperties, false);
  assert.ok(!('tools' in p.isi));
  assert.match(k.selama, /waktu/); // halaman melihat AG-01 sedang bekerja
  assert.equal(k.props['AI_AG-01'], undefined);
  assert.equal(k.baris('PRODUCTS')[0].catatan_masalah, 'Silau (ide AI, belum dicek di web)');
  assert.match(k.baris('PRODUCTS')[0].catatan, /belum dicek di web/);
});

test('batas panggilan Gemini per hari dan jawaban yang gagal', () => {
  const k = menyala();
  k.w.jawab['AG-01'] = () => [];
  k.putar(20);
  assert.equal(k.w.permintaan.length, 2);
  k.jam.t += 86400e3 - 12e6;
  k.w.stop = 'MAX_TOKENS';
  k.putar(4);
  assert.equal(k.w.permintaan.length, 4); // jawaban gagal tetap dihitung
  assert.ok(k.baris('SYSTEM_LOG').some((l) => l.level === 'ERROR' && /tidak lengkap \(MAX_TOKENS\)/.test(l.pesan)));
  assert.equal(k.baris('PRODUCTS').length, 0);

  const s = menyala();
  s.w.gemini = () => json(403, { error: { message: 'verifikasi dulu' } });
  s.putar(5);
  assert.equal(s.w.coba.length, 5); // model kedua tidak dicoba bila kuncinya yang bermasalah
  assert.equal(s.baris('SYSTEM_LOG').filter((l) => /verifikasi dulu/.test(l.pesan)).length, 1);

  const m = menyala();
  m.w.gemini = () => { throw new Error('Timeout'); };
  m.putar(5);
  assert.equal(m.w.coba.length, 4); // 2 permintaan, masing-masing 2 model
});

test('kuota gratis habis: pindah model, lalu menunggu sampai Google mengisinya lagi', () => {
  const k = menyala('2026-12-25T02:00:00Z');
  k.w.jawab['AG-01'] = () => [];
  k.w.gemini = (m) => (m === 'gemini-3.8-flash' ? penuh(true) : null);
  k.putar(2);
  assert.deepEqual(k.w.coba, ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite']);

  const j = menyala('2026-12-25T02:00:00Z');
  j.w.gemini = () => penuh(true);
  j.putar(5);
  assert.equal(j.w.coba.length, 2);
  assert.equal(j.baris('SYSTEM_LOG').filter((l) => l.level === 'ERROR' && /kuota/i.test(l.pesan)).length <= 2, true);
  j.w.gemini = null;
  j.jam.t = Date.parse('2026-12-25T08:05:00Z'); // tengah malam Pasifik sudah lewat
  j.putar();
  assert.ok(j.w.permintaan.length > 0);

  const n = menyala();
  n.w.gemini = () => penuh(false); // batas per menit: dicoba lagi pada putaran berikutnya
  n.putar(2);
  assert.equal(n.w.coba.length, 4);
});

test('token Telegram dan kunci tidak pernah masuk ke Sheets atau halaman', () => {
  const k = menyala();
  k.w.tgGagal = true;
  k.putar(2);
  k.ctx.jalankanAG08();
  const isi = JSON.stringify(Object.values(k.sheets).map((s) => s.isi)) +
    k.ctx.doPost({ postData: { contents: JSON.stringify({ kode: k.props.KUNCI_HALAMAN, aksi: 'kantor' }) } });
  for (const r of ['123:abc', 'kunci-gemini', k.props.WEBHOOK_SECRET, k.props.KUNCI_HALAMAN]) assert.ok(!isi.includes(r));
  assert.match(isi, /Telegram tidak bisa dihubungi/);
});

test('halaman GitHub membaca data dan mengganti fokus agen asli', () => {
  const k = menyala();
  const minta = (x) => JSON.parse(k.ctx.doPost({ postData: { contents: JSON.stringify({ kode: k.props.KUNCI_HALAMAN, ...x }) } }));
  const o = minta({ aksi: 'kantor' });
  assert.equal(o.tab.OFFICE_CONFIG.length, 8);
  assert.equal(minta({ kode: 'salah', aksi: 'kantor' }).ok, false);
  assert.equal(minta({ agent_id: 'AG-01', aksi: 'tulis', items: [kandidat(1)] }).tab.PRODUCTS.length, 0);
  assert.equal(minta({ aksi: 'simpan_pengaturan', pengaturan: { fokus: 'konten-video', F: [], K: [['AG-01', 'Skill uji']] } }).ok, true);
  k.putar();
  assert.match(k.w.permintaan[0].params.system, /^Skill uji[\s\S]*Proyek: Konten video[\s\S]*video pendek/);
  assert.equal(minta({ aksi: 'simpan_pengaturan', pengaturan: { fokus: 'afiliasi', F: [], K: [] } }).ok, true);
  assert.equal(k.props['SKILL:AG-01'], undefined);
  assert.equal(minta({ aksi: 'simpan_pengaturan', pengaturan: { fokus: 'x', F: [{ id: '../x' }], K: [] } }).ok, false);
});

const riset = { id: 'AG-09', nama: 'Rani', jabatan: 'Analis tren', tugas: 'Cari tren.', skill: 'Tulis ringkasan tren mingguan.' };
const P0 = { jam: ['08:00', '21:00'], berhenti: [], khusus: {} };
const halaman = (k) => (x) => JSON.parse(k.ctx.doPost({ postData: { contents: JSON.stringify({ kode: k.props.KUNCI_HALAMAN, ...x }) } }));
const atur = (k) => (p) => halaman(k)({ aksi: 'simpan_pengaturan', pengaturan: { fokus: 'afiliasi', F: [], K: [], T: [riset], P: P0, B: {}, ...p } });
const folderDoc = (k, nama) => Object.values(k.drive.doc).filter((d) => !d.buang && d.di?.getName() === nama);
const cfg = (k, id) => k.baris('OFFICE_CONFIG').find((a) => a.agent_id === id);

test('karyawan rekrutan membaca file mentah dan menaruh hasil di folder jadi', () => {
  const k = menyala();
  k.w.jawab['AG-01'] = () => [];
  k.w.jawab['AG-09'] = () => [{ judul: 'Tren minggu ini', isi: 'Lampu lipat naik.' }];
  k.buatFolder('Bahan', null, 'FolderPilihanKu_1234567890');
  const r = atur(k)({ B: { mentah: 'https://drive.google.com/drive/folders/FolderPilihanKu_1234567890?usp=sharing' } });
  assert.equal(r.folder.mentah, 'https://drive.google.com/drive/folders/FolderPilihanKu_1234567890');
  const di = k.drive.folder.FolderPilihanKu_1234567890;
  k.drive.doc.bahan = { nama: 'catatan.txt', isi: 'Ide: lampu', mime: 'text/plain', di, t: 1 };
  k.drive.doc.foto = { nama: 'foto.jpg', isi: 'xx', mime: 'image/jpeg', di, t: 2 };
  let kerja;
  k.w.saat = (p) => { if (p.agen === 'AG-09') [kerja] = folderDoc(k, '2. Sedang dikerjakan'); };
  k.putar(2);
  assert.match(kerja.isi, /Rani \(Analis tren\)[\s\S]*Cari tren\.[\s\S]*foto\.jpg\ncatatan\.txt/);
  k.putar(6);
  const minta = k.w.permintaan.filter((p) => p.agen === 'AG-09');
  assert.equal(minta.length, 1);
  assert.match(minta[0].params.system, /^# AG-09 Rani \(Analis tren\)\n\n## Tugas\nCari tren\.\n\n## Skill\nTulis ringkasan tren/);
  assert.match(minta[0].params.messages[0].content, /"isi":"Ide: lampu"/);
  assert.match(minta[0].params.messages[0].content, /foto\.jpg","isi":"\(isinya tidak bisa dibaca/);
  assert.equal(folderDoc(k, '2. Sedang dikerjakan').length, 0);
  assert.deepEqual(folderDoc(k, '3. Sudah jadi').map((d) => [d.nama, d.isi]), [['2026-12-25 Rani - Tren minggu ini', 'Lampu lipat naik.']]);
  assert.ok(!k.drive.doc.bahan.buang && k.drive.doc.bahan.di === di); // file mentahmu tidak disentuh
  assert.equal(halaman(k)({ aksi: 'kantor' }).pengaturan.T[0].nama, 'Rani');

  assert.match(atur(k)({ B: { jadi: 'bukan folder' } }).error, /tidak dikenali/);
  assert.match(atur(k)({ B: { jadi: 'x'.repeat(30) } }).error, /tidak bisa dibuka/);
  assert.match(atur(k)({ B: { jadi: 'FolderPilihanKu_1234567890', proses: 'FolderPilihanKu_1234567890' } }).error, /berbeda/);
  assert.match(atur(k)({ T: [{ ...riset, skill: ' ' }] }).error, /skill AG-09 kosong/);
  assert.match(atur(k)({ T: [{ ...riset, id: 'AG-01' }] }).error, /tidak sah/);
  assert.equal(atur(k)({ T: [] }).ok, true);
  assert.equal(k.baris('OFFICE_CONFIG').length, 8);
});

test('karyawan yang berhenti tidak bekerja, dan bisa direkrut lagi tanpa kehilangan skill', () => {
  const k = menyala();
  k.w.jawab['AG-01'] = () => [];
  k.w.jawab['AG-09'] = () => [];
  atur(k)({});
  k.putar();
  assert.deepEqual(k.w.permintaan.map((p) => p.agen), ['AG-01', 'AG-09']);
  assert.equal(atur(k)({ P: { ...P0, berhenti: ['AG-01', 'AG-08', 'AG-09'] } }).ok, true);
  k.putar(3);
  assert.equal(folderDoc(k, '2. Sedang dikerjakan').length, 0);
  assert.equal(k.w.permintaan.length, 2);
  assert.equal(k.ctx.jalankanAG08().ok, false);
  assert.ok(!k.baris('SYSTEM_LOG').some((l) => /diberhentikan/.test(l.pesan)));
  assert.equal(k.kirim('AG-01', kandidat(1)).ok, false);
  const o = halaman(k)({ aksi: 'kantor' });
  assert.deepEqual(o.pengaturan.P.berhenti, ['AG-01', 'AG-08', 'AG-09']);
  assert.equal(o.pengaturan.T[0].skill, riset.skill);
  k.set('OFFICE_CONFIG', 1, 'status', 'PAUSED');
  assert.equal(atur(k)({}).ok, true);
  assert.deepEqual(['AG-01', 'AG-02', 'AG-09'].map((a) => cfg(k, a).status), ['ACTIVE', 'PAUSED', 'ACTIVE']);
  k.jam.t += 86400e3;
  k.putar();
  assert.equal(k.w.permintaan.at(-1).agen, 'AG-09');
  const semua = k.baris('OFFICE_CONFIG').map((a) => a.agent_id);
  assert.match(atur(k)({ P: { ...P0, berhenti: semua } }).error, /paling sedikit 1/);
});

test('jam kerja tim, jam khusus, dan tim lebih dari 12 orang', () => {
  const k = menyala('2026-12-25T00:30:00Z'); // 07:30 WIB
  const T = Array.from({ length: 22 }, (_, i) => ({ ...riset, id: 'AG-' + String(i + 9).padStart(2, '0'), nama: 'K' + i }));
  for (const t of T) k.w.jawab[t.id] = () => [];
  k.w.jawab['AG-01'] = () => [];
  assert.equal(atur(k)({ T, P: { jam: ['09:00', '17:00'], berhenti: [], khusus: { 'AG-10': ['07:00', '12:00'] } } }).ok, true);
  assert.deepEqual(['AG-01', 'AG-10', 'AG-30', 'AG-08'].map((a) => cfg(k, a).jam_mulai), ['09:00', '07:00', '09:00', '']);
  k.putar();
  assert.deepEqual(k.w.permintaan.map((p) => p.agen), ['AG-10']);
  k.jam.t += 2 * 3600e3;
  k.putar();
  assert.equal(k.w.permintaan.length, 23); // AG-01 dan 22 rekrutan
  k.set('OFFICE_CONFIG', 0, 'jam_mulai', '6:00'); // diubah langsung di Sheets
  const { P } = halaman(k)({ aksi: 'kantor' }).pengaturan;
  assert.deepEqual(P, { jam: ['09:00', '17:00'], berhenti: [], khusus: { 'AG-01': ['06:00', '17:00'], 'AG-10': ['07:00', '12:00'] } });
  assert.match(atur(k)({ T: [...T, { ...riset, id: 'AG-31' }] }).error, /paling banyak 30/);
  assert.match(atur(k)({ P: { ...P0, jam: ['21:00', '08:00'] } }).error, /jam mulai harus lebih awal/);
});

test('tanpa AG-04 draf langsung dijadwalkan, dan konten yang ditolak tidak tertinggal di folder kerja', () => {
  const k = menyala('2026-12-25T01:00:00Z');
  k.set('OFFICE_CONFIG', 0, 'kuota_harian', 1);
  atur(k)({ T: [], P: { ...P0, berhenti: ['AG-04'] } });
  k.putar(8);
  assert.ok(k.baris('CONTENT_QUEUE').every((c) => /^2026/.test(c.jadwal_tayang)));
  assert.equal(folderDoc(k, '2. Sedang dikerjakan').length, 2);
  const jumlah = Object.keys(k.drive.doc).length;
  k.putar(2);
  assert.equal(Object.keys(k.drive.doc).length, jumlah);
  k.tekan('tolak|' + C(1));
  k.putar();
  assert.equal(folderDoc(k, '2. Sedang dikerjakan').length, 1);
});

test('fokus tim hanya berlaku untuk anggotanya', () => {
  const k = menyala();
  const F = JSON.parse(DATA_JS.slice(DATA_JS.indexOf('{'), DATA_JS.lastIndexOf('}') + 1)).fokus.find((f) => f.id === 'konten-video');
  const p = (tim, lain = []) => ({ aksi: 'simpan_pengaturan', pengaturan: { fokus: 'afiliasi', F: [{ ...F, tim }, { ...F, id: 'lain', tim: lain }], K: [] } });
  assert.match(halaman(k)(p(['AG-01'], ['AG-01'])).error, /dua tim/);
  assert.equal(halaman(k)(p(['AG-01'])).ok, true);
  k.putar(3);
  assert.match(k.w.permintaan[0].params.system, /Proyek: Konten video/);
  assert.match(k.w.permintaan[1].params.system, /Proyek: Afiliasi/);
});

test('Drive yang tertutup tidak menghabiskan Gemini dan tidak menghentikan laporan', () => {
  const k = menyala();
  k.w.jawab['AG-01'] = () => [];
  halaman(k)({ aksi: 'simpan_pengaturan', pengaturan: { fokus: 'afiliasi', F: [], K: [], T: [riset] } });
  k.drive.tutup = true;
  k.putar(4);
  assert.equal(k.w.permintaan.filter((p) => p.agen === 'AG-09').length, 0);
  assert.equal(k.baris('SYSTEM_LOG').filter((l) => l.agent_id === 'AG-09' && l.level === 'ERROR').length, 1);
  k.ctx.jalankanAG08();
  assert.ok(k.w.kirim.some((m) => /^Laporan/.test(m.text)));
});

test('papan tugas: tulis tugas, dikerjakan, revisi, batal, dan batas harian', () => {
  const k = menyala('2026-12-25T00:00:00Z'); // 07:00 WIB
  delete k.sheets.TUGAS; // kantor lama
  const minta = halaman(k);
  atur(k)({ P: { ...P0, berhenti: ['AG-01', 'AG-02', 'AG-03', 'AG-04'] } });
  k.w.jawab['AG-09'] = () => [];
  k.w.tugas = (d) => [{ judul: 'Ide', isi: d.hasil_sebelumnya ? 'Revisi dari ' + d.hasil_sebelumnya.isi : 'Hasil awal' }];
  const tambah = (x) => minta({ aksi: 'tugas_tambah', perintah: 'Buat 5 ide\nuntuk meja', untuk: ['AG-07', 'AG-09'], ...x });
  assert.match(tambah({ untuk: [] }).error, /pilih karyawan/);
  assert.match(tambah({ untuk: ['AG-01'] }).error, /aktif/);
  assert.match(tambah({ perintah: ' ' }).error, /kosong/);
  assert.equal(tambah().tugas.daftar.length, 2);
  k.putar();
  assert.match(k.baris('TUGAS')[0].catatan, /Menunggu jam kerja 08:00/);
  k.jam.t += 3600e3;
  const selama = [];
  k.w.saat = (p) => { if (data_tugas(p)) selama.push([k.baris('TUGAS').map((t) => t.status).join(), folderDoc(k, '2. Sedang dikerjakan').filter((d) => /Buat 5 ide/.test(d.isi)).length]); };
  k.putar();
  k.w.saat = null;
  assert.deepEqual(selama, [['DIKERJAKAN,MENUNGGU', 1], ['SELESAI,DIKERJAKAN', 1]]);
  const p = k.w.permintaan.find((x) => x.agen === 'AG-07' && data_tugas(x)).params;
  assert.match(p.system, /# AG-07[\s\S]*menyimpan hasilmu ke Google Drive/);
  const t = minta({ aksi: 'kantor' }).tugas;
  assert.deepEqual([t.terpakai, t.daftar[0].status, t.daftar[0].hasil, t.daftar[0].catatan], [2, 'SELESAI', 'Hasil awal', '']);
  assert.match(t.daftar[0].link, /^https:\/\/docs/);
  assert.equal(folderDoc(k, '3. Sudah jadi').length, 2);
  assert.ok(k.w.kirim.some((m) => /^Tugas selesai oleh Cashier/.test(m.text)));

  tambah({ untuk: ['AG-07'], perintah: 'Lebih pendek', revisi_dari: t.daftar[0].tugas_id });
  k.putar(2);
  assert.equal(k.baris('TUGAS')[2].hasil, 'Revisi dari Hasil awal');

  // Putaran yang terhenti di tengah jalan meninggalkan tugas DIKERJAKAN; putaran berikutnya mengulangnya.
  tambah({ untuk: ['AG-07'] });
  k.set('TUGAS', 3, 'status', 'DIKERJAKAN');
  k.putar();
  assert.equal(k.baris('TUGAS')[3].status, 'SELESAI');
  k.w.gemini = () => penuh(false);
  tambah({ untuk: ['AG-07'] });
  k.putar();
  assert.deepEqual([k.baris('TUGAS')[4].status, k.baris('TUGAS')[4].catatan], ['MENUNGGU', 'Gemini belum bisa bekerja: kuota Gemini sedang habis.']);
  k.w.gemini = null;
  const id = k.baris('TUGAS')[4].tugas_id;
  assert.equal(minta({ aksi: 'tugas_batal', tugas_id: id }).ok, true);
  assert.match(minta({ aksi: 'tugas_batal', tugas_id: id }).error, /sudah BATAL/);
  assert.equal(minta({ aksi: 'tugas_hapus', tugas_id: id }).tugas.daftar.length, 4);
  tambah({ untuk: ['AG-07'] });
  atur(k)({ P: { ...P0, berhenti: ['AG-01', 'AG-02', 'AG-03', 'AG-04', 'AG-07'] } });
  k.putar();
  assert.equal(k.baris('TUGAS')[4].status, 'MENUNGGU');
  assert.match(k.baris('TUGAS')[4].catatan, /BERHENTI/);
  k.w.tugas = () => [];
  for (let i = 0; i < 9; i++) tambah({ untuk: ['AG-09'] });
  k.putar(25);
  assert.equal(minta({ aksi: 'kantor' }).tugas.terpakai, 10);
  assert.ok(k.baris('TUGAS').some((x) => x.status === 'GAGAL' && /tidak menghasilkan/.test(x.catatan)));
  assert.ok(k.baris('TUGAS').some((x) => x.status === 'MENUNGGU' && /Batas 10 tugas/.test(x.catatan)));
  const gagal = k.baris('TUGAS').find((x) => x.status === 'GAGAL').tugas_id;
  assert.equal(minta({ aksi: 'tugas_ulang', tugas_id: gagal }).tugas.daftar.find((x) => x.tugas_id === gagal).status, 'MENUNGGU');
  assert.equal(folderDoc(k, '2. Sedang dikerjakan').length, 0);
});

test('setup: sekali jalan di Sheets baru, dan aman diulang', () => {
  const w = dunia();
  const k = kantor('2026-12-25T03:00:00Z', w.fetch);
  w.web = (isi) => k.ctx.doPost({ postData: { contents: isi } });
  for (const t of Object.keys(k.sheets)) delete k.sheets[t]; // Sheets kosong
  for (const p of Object.keys(k.props)) delete k.props[p];
  k.ctx.onOpen();
  for (const f of k.layar.menu) assert.equal(typeof k.ctx[f], 'function', f);
  w.update.push({ update_id: 4, message: { chat: { id: 77, type: 'private', first_name: 'Kai' }, text: 'halo' } });
  k.layar.jawab = ['sk-openai', 'kunci-salah', 'kunci-benar', 'YES', '123:abc', 'YES'];
  k.ctx.setup();
  assert.deepEqual(k.layar.jawab, []);
  assert.match(k.layar.pesan[1], /bukan API key Gemini/);
  assert.match(k.layar.pesan[2], /API key not valid/);
  assert.equal(k.props.GEMINI_API_KEY, 'kunci-benar');
  assert.equal(k.props.TELEGRAM_CHAT_ID, '77');
  assert.equal(Object.keys(k.sheets).length, 6);
  assert.equal(k.triggers.length, 2);
  assert.deepEqual(w.permintaan.map((p) => p.agen), ['AG-01', 'AG-02', 'AG-03', 'AG-04']); // langsung bekerja sampai draf jadi
  assert.match(k.layar.pesan.at(-1), /^Kantor sudah berjalan[^]*Drive: siap[^]*Gemini: terhubung[^]*Telegram: terhubung[^]*Deployment baru/);
  assert.equal(k.layar.dialog.length, 0);

  const kode = k.props.KUNCI_HALAMAN;
  k.layar.web = 'https://script.google.com/macros/s/UJI/exec'; // alamat dari getUrl() tidak dipakai
  k.props.ALAMAT_WEB = 'https://script.google.com/macros/s/ABC/exec';
  k.layar.pesan.length = 0;
  k.ctx.setup();
  assert.equal(k.layar.pesan.length, 1); // tidak bertanya apa pun lagi
  assert.equal(k.triggers.length, 2);
  assert.equal(k.baris('OFFICE_CONFIG').length, 8);
  assert.ok(k.layar.dialog[0].includes('kode=' + kode));
  assert.ok(!JSON.stringify(Object.values(k.sheets).map((s) => s.isi)).includes('kunci-benar'));
});

test('setup: tanpa kunci atau saldo tetap jelas, dan alamat web yang ditempel diingat', () => {
  const k = menyala();
  delete k.props.GEMINI_API_KEY;
  k.ctx.setup();
  assert.match(k.layar.pesan.at(-1), /^Setup belum lengkap[^]*Gemini: BELUM/);
  assert.equal(k.w.permintaan.length, 0);
  k.w.gemini = () => penuh(true);
  k.layar.jawab = ['kunci-benar'];
  k.ctx.setup();
  assert.ok(k.layar.pesan.some((p) => /Kuncinya benar[^]*kuota Gemini sedang habis/.test(p)));
  k.layar.jawab = ['https://script.google.com/macros/s/ABC/dev', 'https://script.google.com/macros/s/UJI/exec', 'https://script.google.com/macros/s/XYZ/exec'];
  k.layar.pesan.length = 0;
  k.ctx.hubungkanHalaman();
  k.ctx.hubungkanHalaman();
  assert.equal(k.layar.dialog.length, 2);
  assert.ok(k.layar.dialog[1].includes('XYZ'));
  assert.equal(k.layar.pesan.length, 3); // kali kedua tidak bertanya lagi
  assert.match(k.layar.pesan[1], /berakhiran \/exec/);
  assert.match(k.layar.pesan[2], /tidak bisa dibuka tanpa login[^]*Kelola deployment/);
  k.props.KUNCI_HALAMAN = 'x'; // alamat tersimpan yang tidak cocok lagi ditanyakan ulang
  k.w.web = () => JSON.stringify({ ok: false, error: 'Tidak diizinkan' });
  k.ctx.hubungkanHalaman();
  assert.match(k.layar.pesan.at(-1), /Tidak diizinkan/);
  assert.equal(k.layar.dialog.length, 2);
});

test('setup di atas pemasangan versi pertama tidak mengubah data', () => {
  const k = menyala('2026-12-25T01:00:00Z');
  k.putar(4);
  delete k.sheets.TUGAS;
  for (const p of ['FOLDER_OTOMATIS', 'FOLDER_mentah', 'FOLDER_proses', 'FOLDER_jadi']) delete k.props[p];
  k.triggers.length = 0;
  for (const f of ['jalankanAG05', 'jalankanAG06', 'jalankanAG08']) k.ctx.ScriptApp.newTrigger(f).create();
  const sebelum = JSON.stringify([k.baris('PRODUCTS').map((p) => p.prod_id), k.baris('OFFICE_CONFIG'), k.props.KUNCI_HALAMAN]);
  k.ctx.setup();
  assert.equal(JSON.stringify([k.baris('PRODUCTS').map((p) => p.prod_id), k.baris('OFFICE_CONFIG'), k.props.KUNCI_HALAMAN]), sebelum);
  assert.deepEqual(k.triggers.map((t) => t.getHandlerFunction()).sort(), ['jalankanAG08', 'jalankanKantor']);
  assert.ok(k.sheets.TUGAS && k.props.FOLDER_jadi);
});

test('impor laporan afiliasi ke AG-07', () => {
  const k = kantor();
  k.kirim('AG-01', kandidat(1));
  const h = k.ctx.imporLaporan('Tanggal\tsub_id\tklik\torder\tkomisi_est\n24/12/2026\tag01_desk_01\t1.200\t3\tRp15.000\n24/12/2026\tlain\t1\t1\t1\n25/12/2026\tag01_desk_01\t1,5\t3\t1');
  assert.match(h, /^1 baris disimpan\. Ditolak: baris 2 .*tidak ditemukan; baris 3 klik harus angka/);
  const r = k.baris('CASHIER_LEDGER')[0];
  assert.deepEqual([r.tanggal, r.klik, r.komisi_est, r.status_payout], ['2026-12-24', 1200, 15000, 'PENDING']);
  assert.match(k.ctx.imporLaporan('a,b\n1,2'), /Judul kolom belum ada/);
});

test('kantor/data.js sama dengan skill dan fokus di repo', () => {
  const ctx = { window: {} };
  vm.runInNewContext(DATA_JS, ctx);
  for (const d of fs.readdirSync(path.join(__dirname, '../agents'))) {
    assert.equal(ctx.window.KANTOR.skills[d.slice(0, 5)], fs.readFileSync(path.join(__dirname, '../agents', d, 'SKILL.md'), 'utf8'), d);
  }
});
