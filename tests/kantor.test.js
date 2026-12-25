// Simulasi Google Sheets untuk menguji apps-script/Code.gs. Jalankan: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KODE = fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8');

function kantor(waktu = '2026-12-25T03:00:00Z') { // 10:00 WIB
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
  const ss = { setSpreadsheetTimeZone() {}, getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => (sheets[n] = buatSheet()) };
  const validasi = { requireValueInList: () => validasi, setAllowInvalid: () => validasi, build: () => ({}) };
  const pemicu = (fn) => { const t = { getHandlerFunction: () => fn, timeBased: () => t, everyHours: () => t,
    everyDays: () => t, atHour: () => t, inTimezone: () => t, create: () => triggers.push(t) }; return t; };
  const ctx = vm.createContext({
    Date: Tanggal,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, newDataValidation: () => validasi, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => t }) },
    ScriptApp: { getProjectTriggers: () => [...triggers], newTrigger: pemicu, deleteTrigger: (t) => triggers.splice(triggers.indexOf(t), 1) },
    UrlFetchApp: { fetch(u) { const r = http[u]; if (r instanceof Error) throw r; return { getResponseCode: () => r }; } },
    Utilities: {
      getUuid: () => require('node:crypto').randomUUID(),
      formatDate(d, tz, pola) {
        assert.equal(tz, 'Asia/Jakarta');
        const x = new Date(d.getTime() + 7 * 3600e3).toISOString();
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
  return { ctx, sheets, props, jam, http, triggers, baris, set, post, kirim };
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

test('siapkanKantor membuat 5 tab dan aman diulang', () => {
  const k = kantor();
  assert.deepEqual(Object.keys(k.sheets), ['OFFICE_CONFIG', 'PRODUCTS', 'CONTENT_QUEUE', 'CASHIER_LEDGER', 'SYSTEM_LOG']);
  const rahasia = k.props.WEBHOOK_SECRET;
  assert.equal(rahasia.length, 64);
  k.kirim('AG-01', kandidat(1));
  k.ctx.siapkanKantor();
  assert.equal(k.baris('OFFICE_CONFIG').length, 8);
  assert.equal(k.baris('PRODUCTS').length, 1);
  assert.equal(k.props.WEBHOOK_SECRET, rahasia);
  assert.ok(!JSON.stringify(Object.values(k.sheets).map((s) => s.isi)).includes(rahasia));
  k.ctx.pasangJadwalOtomatis(); k.ctx.pasangJadwalOtomatis();
  assert.equal(k.triggers.length, 3);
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
