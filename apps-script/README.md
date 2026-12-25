# Memasang kantor di Google Sheets

Butuh komputer dan satu akun Google.

1. Buat Google Sheets baru di [sheets.new](https://sheets.new), lalu beri nama, misalnya `HQ - Affiliate AI Office`.
2. Buka menu **Ekstensi > Apps Script**.
3. Hapus semua isi `Code.gs` di sana, tempel seluruh isi [Code.gs](Code.gs), lalu simpan (Ctrl+S).
4. Muat ulang halaman Sheets. Menu **Kantor AI** muncul di sebelah menu Bantuan.
5. Klik **Kantor AI > 1. Siapkan kantor**. Google meminta izin satu kali. Bila muncul peringatan aplikasi belum diverifikasi, pilih **Lanjutan**, lalu buka proyek ini. Peringatan itu muncul karena skripnya milikmu sendiri. Bila kantornya belum terisi setelah memberi izin, klik menu itu sekali lagi.
6. Pastikan 5 tab muncul, `OFFICE_CONFIG` berisi 8 agen, dan `SYSTEM_LOG` memuat "Kantor siap".
7. Sesuaikan jam kerja dan kuota di `OFFICE_CONFIG`. Angka awalnya hanya usulan.
8. Klik **Kantor AI > 2. Pasang jadwal otomatis**. AG-05 dan AG-06 berjalan tiap jam, dan AG-08 sekitar pukul 20.00 WIB.

Tab kosong bawaan (`Sheet1`) boleh dihapus. Jangan mengubah judul kolom, karena skrip membaca kolom menurut urutannya.

`WEBHOOK_SECRET` dibuat otomatis di **Setelan project > Properti skrip**. Jangan membagikannya. Belum perlu melakukan **Deploy** sampai otak AI untuk AG-01 sampai AG-04 dipilih.

## Yang kamu kerjakan di Sheets

| Kapan | Tab | Lakukan |
| :--- | :--- | :--- |
| Produk berstatus `APPROVED_FOR_CONTENT` | `PRODUCTS` | Ganti `PENDING_LINK` dengan link affiliate asli |
| Konten `DRAFT` sudah punya `jadwal_tayang` | `CONTENT_QUEUE` | Ubah `status` ke `APPROVED` atau `REJECTED` (nanti lewat Telegram) |
| Konten berstatus `BROKEN_LINK` | `PRODUCTS`, `CONTENT_QUEUE` | Perbaiki link, lalu ubah `status` ke `APPROVED` lagi |
| Catatan AG-06 meminta cek manual | `CONTENT_QUEUE` | Buka link itu. Bila benar, ubah `status` ke `READY`, dan AG-06 mengisi link ke draf pada putaran berikutnya |
| Konten `READY` tanpa `{{LINK}}` di draf | `CONTENT_QUEUE` | Posting sesuai jadwal, lalu ubah `status` ke `POSTED` |

## Format webhook

Agen AI mengirim `POST` berisi JSON ke alamat web app:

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
