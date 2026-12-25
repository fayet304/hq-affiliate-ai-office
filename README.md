# HQ - Affiliate AI Office

Kantor AI untuk afiliasi dengan 8 agen. Arsitektur: GitHub (skill agen), Google Sheets + Apps Script (data dan proses), dan Telegram (ruang kontrol).

**Status:** skill 8 agen dan Apps Script sudah tersimpan. Ikuti [panduan pasang](apps-script/README.md) untuk membuat 5 tab Google Sheets. Telegram dan otak AI untuk AG-01 sampai AG-04 belum disambungkan.

## 8 agen

| ID | Nama | Tugas | Skill |
| :--- | :--- | :--- | :--- |
| AG-01 | Scout | Riset masalah audiens dan kandidat produk | [SKILL.md](agents/AG-01-scout/SKILL.md) |
| AG-02 | Vetter | Memeriksa kelayakan produk | [SKILL.md](agents/AG-02-vetter/SKILL.md) |
| AG-03 | Copywriter | Menulis draf konten dan review | [SKILL.md](agents/AG-03-copywriter/SKILL.md) |
| AG-04 | Hook & Visual | Mengoptimalkan judul dan menyusun brief visual | [SKILL.md](agents/AG-04-hook-visual/SKILL.md) |
| AG-05 | Scheduler | Mengatur jadwal tayang dan kuota | [SKILL.md](agents/AG-05-scheduler/SKILL.md) |
| AG-06 | Link Guard | Memeriksa link afiliasi dan sub ID | [SKILL.md](agents/AG-06-link-guard/SKILL.md) |
| AG-07 | Cashier | Merekap klik, order, komisi, dan payout | [SKILL.md](agents/AG-07-cashier/SKILL.md) |
| AG-08 | Auditor | Memantau log dan mengirim laporan harian | [SKILL.md](agents/AG-08-auditor/SKILL.md) |

## Kantor 3D

`kantor/index.html` adalah simulasi kantor 3D dengan data contoh. Halaman yang sama bisa dibuka di [claude.ai](https://claude.ai/artifact/LRkAhTGUS6xjm1UfEtjjWG) (privat). Untuk membukanya dari repo ini, unduh folder `kantor/` lalu buka `index.html` di browser.

## Fokus perusahaan

Skill yang dipakai agen terdiri dari dua bagian: `agents/AG-XX-<nama>/SKILL.md` sebagai dasar, ditambah `arahan` agen itu di fokus yang sedang aktif.

- `fokus/aktif.json`: fokus yang sedang dipakai, sekarang `afiliasi`.
- `fokus/afiliasi.json`: fokus awal, tanpa arahan tambahan.
- `fokus/konten-video.json`: usulan arahan untuk konten video, belum dipakai.

Menu **Pengaturan skill** di halaman kantor mengubah pengaturan yang tersimpan di halaman itu, bukan file di repo ini. Setelah file di `agents/` atau `fokus/` berubah, jalankan `node kantor/build.mjs` untuk memperbarui `kantor/data.js`.

## 5 tab Google Sheets

Tab ini dibuat otomatis oleh [Apps Script](apps-script/Code.gs).

| Tab | Kolom |
| :--- | :--- |
| `OFFICE_CONFIG` | `agent_id`, `nama`, `status`, `jam_mulai`, `jam_selesai`, `kuota_harian` |
| `PRODUCTS` | `prod_id`, `nama_produk`, `platform`, `link_affiliate`, `sub_id`, `komisi_est`, `status_kurasi`, `catatan_masalah`, `catatan` |
| `CONTENT_QUEUE` | `content_id`, `prod_id`, `jenis`, `judul_hook`, `draf_teks`, `jadwal_tayang`, `status`, `catatan` |
| `CASHIER_LEDGER` | `tanggal`, `prod_id`, `sub_id`, `klik`, `order`, `komisi_est`, `komisi_approved`, `status_payout` |
| `SYSTEM_LOG` | `waktu`, `agent_id`, `level` (`INFO`, `WARN`, `ERROR`), `pesan`, `jumlah` |

## Alur status konten

`DRAFT` (AG-03) → jadwal diisi AG-05 → `APPROVED` atau `REJECTED` (kamu) → `READY` atau `BROKEN_LINK` (AG-06) → `POSTED` (kamu, setelah memposting).

AG-04 mengembalikan draf yang tidak jelas ke AG-03 dengan status `REVISI`.

## Aturan keamanan

API key, token, dan `WEBHOOK_SECRET` hanya disimpan di Script Properties pada Apps Script. Jangan menaruhnya di repo ini atau di sel Sheets.
