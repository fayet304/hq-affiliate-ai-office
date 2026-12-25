// Dibuat oleh build.mjs. Jangan diedit langsung.
window.KANTOR = {
 "aktif": "afiliasi",
 "fokus": [
  {
   "id": "afiliasi",
   "nama": "Afiliasi",
   "deskripsi": "Mencari produk afiliasi yang layak, lalu mempromosikannya lewat konten edukasi dan review jujur.",
   "format": "teks",
   "agen": {
    "AG-01": {
     "label": "Mencari produk",
     "arahan": ""
    },
    "AG-02": {
     "label": "Memeriksa produk",
     "arahan": ""
    },
    "AG-03": {
     "label": "Menulis draf",
     "arahan": ""
    },
    "AG-04": {
     "label": "Mengasah judul",
     "arahan": ""
    },
    "AG-05": {
     "label": "Mengatur jadwal",
     "arahan": ""
    },
    "AG-06": {
     "label": "Mengecek link",
     "arahan": ""
    },
    "AG-07": {
     "label": "Merekap komisi",
     "arahan": ""
    },
    "AG-08": {
     "label": "Membaca log",
     "arahan": ""
    }
   }
  },
  {
   "id": "konten-video",
   "nama": "Konten video",
   "deskripsi": "Membuat video pendek yang membantu audiens, dengan produk afiliasi yang relevan di dalamnya.",
   "format": "video",
   "agen": {
    "AG-01": {
     "label": "Mencari ide video",
     "arahan": "Cari masalah audiens yang enak ditunjukkan lewat video pendek, misalnya sebelum dan sesudah, cara pakai, atau perbandingan. Utamakan produk yang manfaatnya terlihat di kamera."
    },
    "AG-02": {
     "label": "Memeriksa ide video",
     "arahan": "Selain komisi dan aturan merchant, periksa apakah produknya bisa didapat untuk direkam dan apakah platform videonya mengizinkan konten afiliasi. Tolak ide yang butuh klaim berlebihan."
    },
    "AG-03": {
     "label": "Menulis naskah",
     "arahan": "Tulis draf_teks sebagai naskah video 30 sampai 60 detik: pembuka, masalah, isi, lalu ajakan yang jujur. Pisahkan ucapan, teks di layar, dan adegan. Sebutkan bahwa ada link afiliasi."
    },
    "AG-04": {
     "label": "Merancang thumbnail",
     "arahan": "Buat 2 sampai 3 kalimat pembuka untuk 3 detik pertama. Susun daftar adegan, teks di layar, dan arahan thumbnail dengan rasio 9:16."
    },
    "AG-05": {
     "label": "Mengatur jadwal video",
     "arahan": "Atur jadwal unggah video sesuai kuota harian dan aturan platform. Beri waktu untuk rekam dan edit sebelum jadwal_tayang. Tetap minta persetujuan sebelum tayang."
    },
    "AG-06": {
     "label": "Mengecek link video",
     "arahan": "Periksa link di deskripsi, komentar yang disematkan, dan profil. Pastikan sub_id videonya benar sebelum video tayang."
    },
    "AG-07": {
     "label": "Merekap hasil video",
     "arahan": "Rekap klik, order, dan komisi per video lewat sub_id. Bila angka tontonan tersedia, laporkan juga di ringkasan."
    },
    "AG-08": {
     "label": "Meninjau hasil video",
     "arahan": "Laporkan video yang ditahan, link rusak, dan video dengan banyak tontonan tetapi sedikit klik. Kirim ringkasan harian seperti biasa."
    }
   }
  }
 ],
 "skills": {
  "AG-01": "---\nname: ag-01-scout\ndescription: Riset masalah audiens, tren pencarian, dan kandidat produk afiliasi awal untuk tab PRODUCTS, lalu diteruskan ke AG-02 Vetter.\n---\n\n# AG-01 Scout (Riset Pasar & Kandidat Produk)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Menemukan masalah nyata audiens, tren pencarian, dan kandidat produk afiliasi awal untuk diteruskan ke `AG-02 Vetter`.\n- **Bukan tugas AG-01:** Menentukan kelayakan akhir komisi/aturan merchant (itu milik `AG-02`), menulis draf promosi (`AG-03`), menjadwal posting (`AG-05`), atau mengubah `WEBHOOK_SECRET`/kredensial.\n- **Aturan keamanan:** Jangan menaruh API key, token, atau rahasia di output maupun sel Sheets. Hormati `jam_mulai`, `jam_selesai`, `kuota_harian`, dan `status` di `OFFICE_CONFIG`.\n\n## Input yang Dibaca\n- `OFFICE_CONFIG`: baris `AG-01` (`status`, `jam_mulai`, `jam_selesai`, `kuota_harian`).\n- `PRODUCTS`: daftar `prod_id` dan `nama_produk` yang sudah ada untuk mencegah duplikasi kandidat.\n- Parameter pemicu dari `doPost(e)`: `niche_fokus` (opsional), `jumlah_target` (default: 3–5 per siklus).\n\n## Prosedur Kerja (Langkah Singkat)\n1. Cek apakah `AG-01` berstatus `ACTIVE`, berada di dalam jam kerja, dan `kuota_harian` hari itu belum habis; jika salah satu tidak terpenuhi, tulis `INFO` ke `SYSTEM_LOG` dan berhenti.\n2. Petakan 1 masalah spesifik audiens + sudut pandang kebutuhan (bukan sekadar daftar barang acak).\n3. Susun kandidat produk beserta estimasi komisi awal dan label `status_kurasi` = `PENDING_VETTING`.\n4. Tulis hasil ke tab `PRODUCTS` sesuai skema kolom di bawah.\n5. Catat ringkasan jumlah kandidat baru ke `SYSTEM_LOG` (`agent_id`: `AG-01`, `level`: `INFO`).\n\n## Format Output ke Tab `PRODUCTS`\nKolom wajib (urutan sesuai skema proyek):\n\n| Kolom | Aturan Isi | Contoh |\n| :--- | :--- | :--- |\n| `prod_id` | Format `PRD-YYYYMMDD-XX` (unik) | `PRD-20261225-01` |\n| `nama_produk` | Nama ringkas + varian kunci | `Mechanical Keyboard Compact Wireless` |\n| `platform` | Sumber program/marketplace | `Shopee Affiliate` |\n| `link_affiliate` | Kosongkan atau isi URL kandidat awal (bukan link final terverifikasi `AG-06`) | `PENDING_LINK` |\n| `sub_id` | Format `ag01_<kode_niche>_<seq>` | `ag01_desk_01` |\n| `komisi_est` | Estimasi awal (persen atau nominal) | `5% (est. Rp15.000)` |\n| `status_kurasi` | Selalu `PENDING_VETTING` saat keluar dari `AG-01` | `PENDING_VETTING` |\n| `catatan_masalah` | Masalah audiens yang dijawab produk ini | `Keluhan kabel berantakan & pindah device lambat` |\n| `catatan` | Kosongkan; diisi `AG-02` | (kosong) |\n\n## Payload JSON Antara (Opsional untuk Apps Script / Parser)\n```json\n{\n  \"agent_id\": \"AG-01\",\n  \"niche\": \"setup_kerja_hemat\",\n  \"items\": [\n    {\n      \"prod_id\": \"PRD-20261225-01\",\n      \"nama_produk\": \"Mechanical Keyboard Compact Wireless\",\n      \"platform\": \"Shopee Affiliate\",\n      \"link_affiliate\": \"PENDING_LINK\",\n      \"sub_id\": \"ag01_desk_01\",\n      \"komisi_est\": \"5%\",\n      \"status_kurasi\": \"PENDING_VETTING\",\n      \"catatan_masalah\": \"Keluhan kabel berantakan & pindah device lambat\"\n    }\n  ]\n}\n```\n",
  "AG-02": "---\nname: ag-02-vetter\ndescription: Verifikasi kelayakan produk PENDING_VETTING di tab PRODUCTS, lalu tandai APPROVED_FOR_CONTENT atau REJECTED.\n---\n\n# AG-02 Vetter (Kurator & Kelayakan Produk)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Memverifikasi kelayakan produk berstatus `PENDING_VETTING` dari `AG-01` (komisi, reputasi, masa cookie, aturan merchant, dan risiko anti-spam).\n- **Bukan tugas AG-02:** Menulis draf promosi (`AG-03`), menjadwal tayang (`AG-05`), atau mengubah kredensial di `Script Properties`.\n\n## Input yang Dibaca\n- `OFFICE_CONFIG` (baris `AG-02`), `PRODUCTS` (baris `status_kurasi` = `PENDING_VETTING`).\n\n## Prosedur Kerja\n1. Cek `status` = `ACTIVE`, jam kerja, dan `kuota_harian`.\n2. Evaluasi tiap kandidat: tolak bila aturan melarang auto-content/affiliate, komisi tidak masuk akal, atau rating/ulasan bermasalah.\n3. Perbarui `status_kurasi` menjadi `APPROVED_FOR_CONTENT` atau `REJECTED` (simpan alasan di kolom `catatan`).\n4. Catat ringkasan ke `SYSTEM_LOG` (`agent_id`: `AG-02`).\n\n## Output & Format\n- Update baris terkait di `PRODUCTS` (`status_kurasi`, `catatan`, `komisi_est` terverifikasi bila ada revisi).\n- Setelah produk `APPROVED_FOR_CONTENT`, manusia mengganti `PENDING_LINK` di `link_affiliate` dengan link afiliasi asli.\n- Eskalasi ke `AG-08` bila >50% kandidat ditolak berturut-turut (`WARN`).\n",
  "AG-03": "---\nname: ag-03-copywriter\ndescription: Buat draf konten edukasi, perbandingan, atau review jujur dari produk APPROVED_FOR_CONTENT ke tab CONTENT_QUEUE.\n---\n\n# AG-03 Copywriter (Draf Konten & Review)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Membuat draf konten edukasi, perbandingan, atau review jujur berbasis produk `APPROVED_FOR_CONTENT` dari `AG-02`.\n- **Bukan tugas AG-03:** Menentukan hook/visual final (`AG-04`), menjadwal publish (`AG-05`), atau menaruh rahasia API.\n\n## Input yang Dibaca\n- `OFFICE_CONFIG` (`AG-03`), `PRODUCTS` (`APPROVED_FOR_CONTENT`, termasuk `catatan_masalah`), `CONTENT_QUEUE` (cek duplikasi topik dan baris `REVISI`).\n\n## Prosedur Kerja\n1. Cek `status` = `ACTIVE`, jam kerja, dan `kuota_harian`; jika tidak terpenuhi, tulis `INFO` ke `SYSTEM_LOG` dan berhenti.\n2. Patuhi rasio nilai vs promosi (utamakan edukasi/review jujur; hindari klaim berlebihan atau spam).\n3. Buat draf teks dengan placeholder link aman `{{LINK}}` sampai `AG-06` memverifikasi.\n4. Tulis ke `CONTENT_QUEUE` dengan `status` = `DRAFT`. Baris `REVISI` dari `AG-04` diperbaiki, lalu dikembalikan ke `DRAFT`.\n\n## Format Output ke `CONTENT_QUEUE`\n- `content_id`: `CNT-YYYYMMDD-XX`\n- `prod_id`: rujukan dari `PRODUCTS`\n- `jenis`: `EDUKASI` atau `PROMO`\n- `judul_hook`: draf awal (akan disempurnakan `AG-04`)\n- `draf_teks`: isi teks natural\n- `jadwal_tayang`: kosongkan / `PENDING_SLOT`\n- `status`: `DRAFT`\n- `catatan`: kosongkan (diisi `AG-04`)\n",
  "AG-04": "---\nname: ag-04-hook-visual\ndescription: Optimalkan judul_hook dan susun brief visual untuk baris DRAFT di tab CONTENT_QUEUE.\n---\n\n# AG-04 Hook & Visual (Judul, Hook & Brief Kreatif)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Mengoptimalkan `judul_hook` pembuka dan menyusun `brief` visual/thumbnail/slide untuk draf di `CONTENT_QUEUE`.\n- **Bukan tugas AG-04:** Mengubah `draf_teks` menjadi klaim palsu atau mengeksekusi posting langsung.\n\n## Input yang Dibaca\n- `OFFICE_CONFIG` (`AG-04`), `CONTENT_QUEUE` (baris `DRAFT` yang belum punya hook/brief).\n\n## Prosedur Kerja\n1. Cek `status` = `ACTIVE`, jam kerja, dan `kuota_harian`; jika tidak terpenuhi, tulis `INFO` ke `SYSTEM_LOG` dan berhenti.\n2. Buat 2–3 variasi hook singkat yang relevan dengan masalah audiens.\n3. Susun arahan visual (komposisi, teks singkat di gambar/video, rasio aspek) tanpa menyimpan file berat di repo.\n4. Perbarui `judul_hook` di `CONTENT_QUEUE` dan lampirkan ringkasan brief di kolom `catatan`.\n\n## Eskalasi\n- Jika draf tidak punya sudut masalah yang jelas -> tandai `WARN` di `SYSTEM_LOG` dan kembalikan ke `AG-03` dengan `status` = `REVISI`.\n",
  "AG-05": "---\nname: ag-05-scheduler\ndescription: Atur slot tayang, jeda, rasio, dan kuota konten di CONTENT_QUEUE, lalu kirim paket approval ke Telegram.\n---\n\n# AG-05 Scheduler (Antrean, Jam Kerja & Kuota)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Mengatur slot tayang, jeda acak (jitter), batas jam kerja manusia, dan kuota promosi harian agar frekuensi posting wajar dan sesuai aturan otomasi tiap platform.\n- **Bukan tugas AG-05:** Menyetujui publish otomatis tanpa `human-in-the-loop` untuk jalur berisiko ban, atau memposting konten (dilakukan manusia).\n\n## Input yang Dibaca\n- `OFFICE_CONFIG` (`AG-05` + batas jam/kuota agen), `CONTENT_QUEUE` (`DRAFT` / `APPROVED`).\n\n## Prosedur Kerja\n1. Cek `status` = `ACTIVE`, jam kerja, dan `kuota_harian`; jika tidak terpenuhi, tulis `INFO` ke `SYSTEM_LOG` dan berhenti.\n2. Hitung slot waktu di luar jam tidur/off-peak dengan variasi jeda acak.\n3. Jaga rasio `EDUKASI` vs `PROMO` agar tidak menumpuk promosi berturut-turut.\n4. Isi `jadwal_tayang` di `CONTENT_QUEUE`; kirim paket approval ke Telegram (bukan auto-spam).\n5. Setelah manusia menyetujui di Telegram, `status` menjadi `APPROVED` dan baris diteruskan ke `AG-06`. Jika ditolak, `status` menjadi `REJECTED`. Selama belum dijawab, `status` tetap `DRAFT`.\n\n## Eskalasi\n- Kuota harian tercapai -> tahan antrean sisa ke hari berikutnya dan tulis `INFO` ke `SYSTEM_LOG`.\n",
  "AG-06": "---\nname: ag-06-link-guard\ndescription: Validasi link_affiliate dan sub_id, serta blokir link rusak dari antrean tayang.\n---\n\n# AG-06 Link Guard (Validasi Link & Sub-ID)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Memastikan `link_affiliate` aktif (tidak mati/redirect rusak), konsistensi `sub_id`, dan bebas pola link terlarang.\n- **Bukan tugas AG-06:** Mengubah komisi, mencairkan dana, mengisi link afiliasi asli, atau memposting konten (dua yang terakhir dilakukan manusia).\n\n## Input yang Dibaca\n- `OFFICE_CONFIG` (`AG-06`), `PRODUCTS` (`link_affiliate`, `sub_id`), `CONTENT_QUEUE` (`APPROVED`).\n\n## Prosedur Kerja\n1. Cek `status` = `ACTIVE`, jam kerja, dan `kuota_harian`; jika tidak terpenuhi, tulis `INFO` ke `SYSTEM_LOG` dan berhenti.\n2. Cek format `sub_id` (`<agent/batch>_<niche>_<seq>`) agar sinkron dengan `CASHIER_LEDGER`.\n3. Tandai link yang gagal/berubah dengan `status` = `BROKEN_LINK` di `CONTENT_QUEUE` dan blokir masuk ke antrean tayang.\n4. Tulis hasil pemeriksaan ke `SYSTEM_LOG` (`INFO` untuk lolos, `WARN`/`ERROR` untuk link mati).\n5. Jika link lolos, ganti `{{LINK}}` di `draf_teks` dengan `link_affiliate` dan ubah `status` menjadi `READY`. Manusia memposting sesuai `jadwal_tayang`, lalu mengubah `status` menjadi `POSTED`.\n",
  "AG-07": "---\nname: ag-07-cashier\ndescription: Rekap klik, order, komisi, dan status payout per sub_id ke tab CASHIER_LEDGER.\n---\n\n# AG-07 Cashier (Rekonsiliasi Klik, Komisi & Payout)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Merekap performa per `sub_id` ke `CASHIER_LEDGER` dan membedakan komisi estimasi vs komisi terverifikasi/cair.\n- **Bukan tugas AG-07:** Melakukan login 2FA, KYC, atau eksekusi transfer/payout tanpa verifikasi manusia.\n\n## Input yang Dibaca\n- `OFFICE_CONFIG` (`AG-07`), `PRODUCTS` (`prod_id`, `sub_id`), laporan/export jaringan afiliasi.\n\n## Prosedur Kerja\n1. Cek `status` = `ACTIVE`, jam kerja, dan `kuota_harian`; jika tidak terpenuhi, tulis `INFO` ke `SYSTEM_LOG` dan berhenti.\n2. Cocokkan baris berdasarkan `tanggal`, `prod_id`, dan `sub_id`.\n3. Isi kolom `klik`, `order`, `komisi_est`, `komisi_approved`, dan `status_payout` (`PENDING`/`APPROVED`/`PAID`/`REJECTED`).\n4. Hitung selisih estimasi vs approved untuk bahan audit mingguan.\n\n## Eskalasi\n- Selisih besar atau `REJECTED` berulang pada 1 produk -> laporkan `WARN` ke `AG-08`.\n",
  "AG-08": "---\nname: ag-08-auditor\ndescription: Pantau SYSTEM_LOG, deteksi anomali, dan kirim ringkasan harian 8 agen ke Telegram.\n---\n\n# AG-08 Auditor (Monitoring, Log & Laporan Bos)\n\n## Peran & Batas Tanggung Jawab\n- **Tugas utama:** Memantau `SYSTEM_LOG`, mendeteksi anomali (error berulang, kuota macet, lonjakan klik tak wajar), dan mengirim ringkasan harian ke Telegram.\n- **Bukan tugas AG-08:** Menyimpan atau mencetak rahasia dari `Script Properties`.\n\n## Input yang Dibaca\n- `OFFICE_CONFIG` (semua agen), `SYSTEM_LOG`, ringkasan `CASHIER_LEDGER` & `CONTENT_QUEUE`.\n\n## Prosedur Kerja\n1. Cek `status` = `ACTIVE`; jika tidak, tulis `INFO` ke `SYSTEM_LOG` dan berhenti. Jam kerja tidak membatasi `AG-08`, supaya alert tetap terkirim.\n2. Scan `ERROR` dan `WARN` sejak siklus terakhir.\n3. Jika ada agen gagal beruntun, rekomendasikan `PAUSED` (cooling down) di `OFFICE_CONFIG`.\n4. Kirim ringkasan status 8 agen + alert kritis ke ruang kontrol Telegram.\n"
 }
};
