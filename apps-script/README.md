# Memasang kantor di Google Sheets

Butuh komputer dan satu akun Google.

Siapkan dulu API key Gemini dari [Google AI Studio](https://aistudio.google.com/api-keys). Kuota gratisnya cukup untuk mulai, tanpa memasang penagihan. Kunci dari layanan lain tidak bisa dipakai. Telegram boleh menyusul.

**Pasang dan setup**

1. Buat Google Sheets baru di [sheets.new](https://sheets.new), lalu buka **Ekstensi > Apps Script**.
2. Hapus semua isi `Code.gs` di sana, tempel seluruh isi [Code.gs](Code.gs), lalu simpan (Ctrl+S).
3. Muat ulang halaman Sheets. Menu **Kantor AI** muncul di sebelah menu Bantuan.
4. Klik **Kantor AI > Setup kantor (mulai di sini)**. Google meminta izin satu kali. Bila muncul peringatan aplikasi belum diverifikasi, pilih **Lanjutan**, lalu buka proyek ini. Peringatan itu muncul karena skripnya milikmu sendiri.
5. Bila setelah memberi izin tidak ada yang terjadi, klik **Setup kantor** sekali lagi. Tempel API key Gemini saat diminta.

Setup membuat 6 tab dan 3 folder Google Drive, memeriksa API key, menawarkan Telegram, menyalakan jadwal kerja, lalu langsung menjalankan putaran pertama. Putaran itu bisa butuh beberapa menit. Setup aman diulang: yang sudah terpasang dilewati, dan data tidak dihapus.

**Hubungkan halaman kantor**

6. Di editor Apps Script, klik **Terapkan > Deployment baru**, lalu pilih jenis **Aplikasi web**. Pilih jalankan sebagai **Saya** dan akses **Siapa saja**, lalu klik **Terapkan**.
7. Salin URL aplikasi web yang muncul. URL itu juga ada di **Terapkan > Kelola deployment**.
8. Di Sheets, klik **Kantor AI > Buka halaman kantor**, tempel URL itu, lalu buka tautan yang muncul. Skrip mengecek URL-nya dulu dan memberi tahu bila salah.

**Telegram (opsional):** buat bot lewat [@BotFather](https://t.me/BotFather) dengan perintah `/newbot`, lalu kirim "halo" ke bot barumu. Tempel tokennya saat setup bertanya, atau nanti di **Kantor AI > Ubah sambungan > Ganti bot Telegram**.

Kuota di tab `OFFICE_CONFIG` hanya usulan dan bisa kamu ubah. Jam kerja, karyawan, dan tugas diatur di halaman kantor. Agen bekerja tiap 10 menit di dalam jam kerja, dan laporan AG-08 dikirim sekitar pukul 20.00 WIB.

Akses "Siapa saja" diperlukan supaya halaman bisa mengambil data. Tanpa kode rahasia, permintaan ditolak.

Tab kosong bawaan (`Sheet1`) boleh dihapus. Jangan mengubah judul kolom, karena skrip membaca kolom menurut urutannya.

Semua kunci dan kode ada di **Setelan project > Properti skrip**. Jangan membagikannya atau menulisnya di Sheets maupun GitHub.

Bila `Code.gs` di GitHub berubah, tempel ulang isinya, lalu buka **Terapkan > Kelola deployment**, edit, dan pilih **Versi baru**. Sebelum itu, muat ulang Sheets dan klik **Kantor AI > Setup kantor** supaya tab dan izin yang baru ikut terpasang. Izin Google Drive dan Google Docs dipakai untuk menyimpan file kerja.

## Kuota gratis Gemini

- **Model:** karyawan memakai `gemini-3.8-flash`. Bila kuotanya habis atau modelnya sibuk, mereka pindah ke `gemini-3.5-flash-lite` (`MODEL_AI` di `Code.gs`).
- **Batas Google:** Google tidak menjamin angka kuota gratis. Lihat angkamu di [AI Studio](https://aistudio.google.com/rate-limit). Bila semuanya habis, karyawan menunggu sampai Google mengisinya lagi sekitar pukul 14.00 atau 15.00 WIB.
- **Batas kantor per hari:** 10 permintaan untuk AG-01 sampai AG-04 (`MAKS_PANGGILAN_AI`), 1 untuk tiap karyawan rekrutan (`MAKS_PANGGILAN_TAMBAHAN`), dan 10 untuk papan tugas (`MAKS_TUGAS`).
- **Tanpa pencarian web:** [pencarian Google tidak termasuk kuota gratis](https://ai.google.dev/gemini-api/docs/pricing) model ini. AG-01 mengusulkan ide produk, dan catatannya ditandai "ide AI, belum dicek di web". Cek produk, harga, dan komisinya sendiri sebelum memasang link.
- **Data:** pada kuota gratis, [Google boleh memakai isi permintaan](https://ai.google.dev/gemini-api/terms) untuk mengembangkan layanannya, dan orang bisa membacanya. Yang dikirim adalah skill, tugas, isi folder `1. File mentah` dan `3. Sudah jadi`, serta ringkasan produk, konten, dan komisi. Jangan menaruh data pribadi atau rahasia di sana.
- **Penagihan:** bila kamu memasang penagihan di project Google-nya, permintaan yang sama menjadi berbayar.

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
