# Memasang kantor di Google Sheets

Butuh komputer dan satu akun Google.

1. Buat Google Sheets baru di [sheets.new](https://sheets.new), lalu beri nama, misalnya `HQ - Affiliate AI Office`.
2. Buka menu **Ekstensi > Apps Script**.
3. Hapus semua isi `Code.gs` di sana, tempel seluruh isi [Code.gs](Code.gs), lalu simpan (Ctrl+S).
4. Muat ulang halaman Sheets. Menu **Kantor AI** muncul di sebelah menu Bantuan.
5. Klik **Kantor AI > 1. Siapkan kantor**. Google meminta izin satu kali. Bila muncul peringatan aplikasi belum diverifikasi, pilih **Lanjutan**, lalu buka proyek ini. Peringatan itu muncul karena skripnya milikmu sendiri. Bila 6 tab belum muncul setelah memberi izin, klik menu itu sekali lagi.
6. Sesuaikan kuota di tab `OFFICE_CONFIG`. Angka awalnya hanya usulan. Jam kerja dan karyawan diatur di dasbor karyawan di halaman GitHub.
7. **Claude:** isi saldo dan buat API key di [platform.claude.com](https://platform.claude.com), lalu tempel di **Kantor AI > 2. Hubungkan Claude**. Ini terpisah dari langganan claude.ai.
8. **Telegram:** buat bot lewat [@BotFather](https://t.me/BotFather) dengan perintah `/newbot`, kirim "halo" ke bot barumu, lalu tempel tokennya di **Kantor AI > 3. Hubungkan Telegram**.
9. Klik **Kantor AI > 4. Nyalakan kantor**. Agen bekerja tiap 10 menit di dalam jam kerja, dan laporan AG-08 dikirim sekitar pukul 20.00 WIB.
10. **Halaman GitHub:** di editor Apps Script, klik **Terapkan > Deployment baru > Aplikasi web**. Pilih jalankan sebagai **Saya** dan akses **Siapa saja**. Salin URL-nya, tempel di **Kantor AI > 5. Hubungkan halaman GitHub**, lalu buka tautan yang muncul.

Akses "Siapa saja" diperlukan supaya halaman bisa mengambil data. Tanpa kode rahasia, permintaan ditolak.

Tab kosong bawaan (`Sheet1`) boleh dihapus. Jangan mengubah judul kolom, karena skrip membaca kolom menurut urutannya.

Semua kunci dan kode ada di **Setelan project > Properti skrip**. Jangan membagikannya atau menulisnya di Sheets maupun GitHub.

Bila `Code.gs` di GitHub berubah, tempel ulang isinya, lalu buka **Terapkan > Kelola deployment**, edit, dan pilih **Versi baru**. Bila versi barunya butuh izin tambahan, klik **Kantor AI > 1. Siapkan kantor** dulu supaya Google memintanya. Izin Google Drive dan Google Docs dipakai untuk menyimpan file kerja.

## Biaya Claude

AG-01 sampai AG-04 memakai model `claude-opus-5-6` lewat Message Batches, yang harganya setengah dari harga biasa. Jawaban biasanya datang pada putaran berikutnya, dan paling lama 24 jam. Permintaan AG-01 sampai AG-04 dibatasi 10 kali per hari (`MAKS_PANGGILAN_AI` di `Code.gs`). Tiap karyawan rekrutan menambah paling banyak 1 permintaan per hari (`MAKS_PANGGILAN_TAMBAHAN`). Papan tugas punya batas sendiri, 10 permintaan per hari (`MAKS_TUGAS`). Dasbor karyawan menunjukkan jumlahnya untuk timmu. Bila karyawan diberhentikan, permintaannya yang masih berjalan dibatalkan. Atur juga batas belanja di Console. Data yang dikirim ke model ini disimpan Anthropic selama 30 hari.

## Yang kamu kerjakan di Sheets

| Kapan | Tab | Lakukan |
| :--- | :--- | :--- |
| Produk berstatus `APPROVED_FOR_CONTENT` | `PRODUCTS` | Ganti `PENDING_LINK` dengan link affiliate asli |
| Konten `DRAFT` sudah punya `jadwal_tayang` | `CONTENT_QUEUE` | Tekan Setuju atau Tolak di Telegram, atau ubah `status` ke `APPROVED` atau `REJECTED` |
| Konten berstatus `BROKEN_LINK` | `PRODUCTS`, `CONTENT_QUEUE` | Perbaiki link, lalu ubah `status` ke `APPROVED` lagi |
| Catatan AG-06 meminta cek manual | `CONTENT_QUEUE` | Buka link itu. Bila benar, ubah `status` ke `READY`, dan AG-06 mengisi link ke draf pada putaran berikutnya |
| Konten `READY` tanpa `{{LINK}}` di draf | `CONTENT_QUEUE` | Posting sesuai jadwal, lalu tekan Sudah diposting di Telegram atau ubah `status` ke `POSTED` |
| Ada laporan komisi baru | menu Kantor AI | Klik **Impor laporan afiliasi (AG-07)** dan tempel tabelnya |

## Webhook untuk agen dari luar (opsional)

Kirim `POST` berisi JSON ke URL aplikasi web, dengan `WEBHOOK_SECRET`:

```json
{ "secret": "...", "agent_id": "AG-01", "aksi": "tulis", "items": [ { "...": "..." } ] }
```

Pakai `"aksi": "baca"` tanpa `items` untuk mengambil data yang dibutuhkan agen.

| Agen | Isi tiap item |
| :--- | :--- |
| AG-01 | `nama_produk`, `platform`, `sub_id`, `komisi_est`, opsional `prod_id`, `link_affiliate`, `catatan_masalah` |
| AG-02 | `prod_id`, `status_kurasi`, `alasan` (wajib bila `REJECTED`), opsional `komisi_est` |
| AG-03 | `prod_id`, `jenis`, `judul_hook`, `draf_teks`; sertakan `content_id` untuk memperbaiki draf `REVISI` |
| AG-04 | `content_id`, `judul_hook`, `brief`, opsional `variasi_hook`; atau `content_id`, `kembalikan: true`, `alasan` |
| AG-07 | `tanggal`, `prod_id`, `sub_id`, `klik`, `order`, `komisi_est`, `komisi_approved`, `status_payout` |

## Menguji perubahan

`node --test tests/*.test.js` menjalankan skrip ini dengan Google Sheets tiruan.
