# HQ - Affiliate AI Office

Kantor AI untuk afiliasi, dengan 8 agen bawaan dan tim yang bisa kamu rekrut sendiri. Arsitektur: GitHub (skill agen), Google Sheets + Apps Script (data dan proses), dan Telegram (ruang kontrol).

**[Buka kantor 3D](https://fayet304.github.io/hq-affiliate-ai-office/)**

Halaman itu menampilkan simulasi sampai kamu menghubungkannya ke Google Sheets milikmu. Ikuti [panduan pasang](apps-script/README.md) untuk menyalakan agen yang asli.

## 8 agen bawaan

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

`kantor/index.html` tampil lewat GitHub Pages. Sebelum terhubung, gerakan dan datanya contoh. Setelah terhubung, gerakan mengikuti `SYSTEM_LOG`, dan kelima tab menampilkan isi Google Sheets.

Tombol **Nyalakan suara** membuat para agen berbicara dalam bahasa Indonesia dengan suara bawaan browser, tanpa biaya. Teksnya juga tampil di **Percakapan terakhir**.

## Dasbor karyawan

Tombol **Dasbor karyawan** di halaman kantor berisi lima bagian:

1. **Nama proyek.** Satu proyek utama untuk semua karyawan, ditambah proyek lain dengan tim pilihan.
2. **Karyawan.** Rekrut dengan nama, role, tugas, dan skill, atau berhentikan siapa pun, termasuk 8 agen bawaan. Paling banyak 30 karyawan aktif. Karyawan baru masuk lewat pintu dan mendapat meja, dan yang berhenti pulang. Skill dan hasil kerja yang berhenti tetap tersimpan, jadi ia bisa direkrut lagi.
3. **Jam kerja.** Satu jam untuk seluruh tim, dan jam khusus untuk karyawan tertentu.
4. **Tujuan tim dibentuk.**
5. **Tempat file.** Tiga folder Google Drive, dibuat otomatis di `HQ - File kerja` bila tidak diisi:

| Folder | Isi |
| :--- | :--- |
| `1. File mentah` | Bahan darimu. Karyawan rekrutan membaca 5 file terbaru berupa teks, CSV, Google Docs, atau Google Sheets. Gambar, video, dan PDF hanya terbaca namanya. |
| `2. Sedang dikerjakan` | Draf konten dan catatan tugas yang belum selesai. Dokumen konten mengikuti isi Sheets, jadi ubah drafnya di Sheets. |
| `3. Sudah jadi` | Konten yang linknya lolos, laporan harian, dan hasil karyawan rekrutan. |

Setelah terhubung ke Google Sheets, tiap karyawan rekrutan mengerjakan tugasnya sekali sehari lewat Gemini dan bisa melanjutkan hasil rekannya di folder `3. Sudah jadi`. AG-05 sampai AG-08 bekerja dengan aturan tetap di Apps Script, jadi mengubah skill mereka belum mengubah cara kerjanya.

## Papan tugas

Tombol **Beri tugas** mengirim tugas langsung ke satu atau beberapa karyawan, termasuk AG-05 sampai AG-08. Tugas dikerjakan Gemini dengan skill karyawan itu, di dalam jam kerjanya, satu per satu. Hasilnya berupa Google Docs di folder `3. Sudah jadi`, dan juga dikirim ke Telegram bila terhubung. Di daftar tugas kamu bisa melihat status dan hasil, meminta revisi, membatalkan, atau mengulang.

Karyawan tidak bisa membuka web, login, memposting, atau mengubah data Sheets lewat papan tugas. Tiap karyawan yang dipilih memakai 1 permintaan Gemini, paling banyak 10 per hari untuk seluruh kantor (`MAKS_TUGAS` di `Code.gs`). Tugas rutin mereka tetap berjalan.

## Proyek (fokus)

Skill yang dipakai agen terdiri dari dua bagian: `agents/AG-XX-<nama>/SKILL.md` sebagai dasar, ditambah `arahan` agen itu di proyek yang sedang aktif. Di repo, proyek disebut fokus.

- `fokus/aktif.json`: fokus yang sedang dipakai, sekarang `afiliasi`.
- `fokus/afiliasi.json`: fokus awal, tanpa arahan tambahan.
- `fokus/konten-video.json`: usulan arahan untuk konten video, belum dipakai.

Agen membaca skill dan fokus dari repo ini. Bila halaman kantor sudah terhubung, **Dasbor karyawan** menyimpan perubahan di Apps Script dan mengalahkan isi repo untuk agen itu. File di repo tidak berubah.

Setelah file di `agents/` atau `fokus/` berubah di `main`, GitHub Actions menyusun ulang `kantor/data.js`.

## 6 tab Google Sheets

Tab ini dibuat otomatis oleh [Apps Script](apps-script/Code.gs).

| Tab | Kolom |
| :--- | :--- |
| `OFFICE_CONFIG` | `agent_id`, `nama`, `status`, `jam_mulai`, `jam_selesai`, `kuota_harian` |
| `PRODUCTS` | `prod_id`, `nama_produk`, `platform`, `link_affiliate`, `sub_id`, `komisi_est`, `status_kurasi`, `catatan_masalah`, `catatan` |
| `CONTENT_QUEUE` | `content_id`, `prod_id`, `jenis`, `judul_hook`, `draf_teks`, `jadwal_tayang`, `status`, `catatan` |
| `CASHIER_LEDGER` | `tanggal`, `prod_id`, `sub_id`, `klik`, `order`, `komisi_est`, `komisi_approved`, `status_payout` |
| `SYSTEM_LOG` | `waktu`, `agent_id`, `level` (`INFO`, `WARN`, `ERROR`), `pesan`, `jumlah` |
| `TUGAS` | `tugas_id`, `agent_id`, `perintah`, `status`, `dibuat`, `selesai`, `judul_hasil`, `hasil`, `link`, `catatan`, `revisi_dari` |

## Alur status konten

`DRAFT` (AG-03) → jadwal diisi AG-05 → `APPROVED` atau `REJECTED` (kamu) → `READY` atau `BROKEN_LINK` (AG-06) → `POSTED` (kamu, setelah memposting).

AG-04 mengembalikan draf yang tidak jelas ke AG-03 dengan status `REVISI`.

## Aturan keamanan

API key, token, dan `WEBHOOK_SECRET` hanya disimpan di Script Properties pada Apps Script. Jangan menaruhnya di repo ini atau di sel Sheets.
