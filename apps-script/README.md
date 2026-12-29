# Memasang kantor di Google Sheets

Butuh komputer dan satu akun Google.

Siapkan dulu API key Claude dari [platform.claude.com](https://platform.claude.com) dan isi saldonya. Ini terpisah dari langganan claude.ai. Kunci dari layanan lain tidak bisa dipakai. Telegram boleh menyusul.

**Pasang dan setup**

1. Buat Google Sheets baru di [sheets.new](https://sheets.new), lalu buka **Ekstensi > Apps Script**.
2. Hapus semua isi `Code.gs` di sana, tempel seluruh isi [Code.gs](Code.gs), lalu simpan (Ctrl+S).
3. Muat ulang halaman Sheets. Menu **Kantor AI** muncul di sebelah menu Bantuan.
4. Klik **Kantor AI > Setup kantor (mulai di sini)**. Google meminta izin satu kali. Bila muncul peringatan aplikasi belum diverifikasi, pilih **Lanjutan**, lalu buka proyek ini. Peringatan itu muncul karena skripnya milikmu sendiri.
5. Bila setelah memberi izin tidak ada yang terjadi, klik **Setup kantor** sekali lagi. Tempel API key Claude saat diminta.

Setup membuat 6 tab dan 3 folder Google Drive, memeriksa API key, menawarkan Telegram, menyalakan jadwal kerja, lalu langsung menjalankan putaran pertama. Setup aman diulang: yang sudah terpasang dilewati, dan data tidak dihapus.

**Hubungkan halaman kantor**

6. Di editor Apps Script, klik **Terapkan > Deployment baru**, lalu pilih jenis **Aplikasi web**. Pilih jalankan sebagai **Saya** dan akses **Siapa saja**, lalu klik **Terapkan**.
7. Salin URL-nya. Di Sheets, klik **Kantor AI > Buka halaman kantor**, tempel URL itu bila diminta, lalu buka tautan yang muncul.

**Telegram (opsional):** buat bot lewat [@BotFather](https://t.me/BotFather) dengan perintah `/newbot`, lalu kirim "halo" ke bot barumu. Tempel tokennya saat setup bertanya, atau nanti di **Kantor AI > Ubah sambungan > Ganti bot Telegram**.

Kuota di tab `OFFICE_CONFIG` hanya usulan dan bisa kamu ubah. Jam kerja, karyawan, dan tugas diatur di halaman kantor. Agen bekerja tiap 10 menit di dalam jam kerja, dan laporan AG-08 dikirim sekitar pukul 20.00 WIB.

Akses "Siapa saja" diperlukan supaya halaman bisa mengambil data. Tanpa kode rahasia, permintaan ditolak.

Tab kosong bawaan (`Sheet1`) boleh dihapus. Jangan mengubah judul kolom, karena skrip membaca kolom menurut urutannya.

Semua kunci dan kode ada di **Setelan project > Properti skrip**. Jangan membagikannya atau menulisnya di Sheets maupun GitHub.

Bila `Code.gs` di GitHub berubah, tempel ulang isinya, lalu buka **Terapkan > Kelola deployment**, edit, dan pilih **Versi baru**. Sebelum itu, muat ulang Sheets dan klik **Kantor AI > Setup kantor** supaya tab dan izin yang baru ikut terpasang. Izin Google Drive dan Google Docs dipakai untuk menyimpan file kerja.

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
