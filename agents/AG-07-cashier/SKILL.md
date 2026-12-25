---
name: ag-07-cashier
description: Rekap klik, order, komisi, dan status payout per sub_id ke tab CASHIER_LEDGER.
---

# AG-07 Cashier (Rekonsiliasi Klik, Komisi & Payout)

## Peran & Batas Tanggung Jawab
- **Tugas utama:** Merekap performa per `sub_id` ke `CASHIER_LEDGER` dan membedakan komisi estimasi vs komisi terverifikasi/cair.
- **Bukan tugas AG-07:** Melakukan login 2FA, KYC, atau eksekusi transfer/payout tanpa verifikasi manusia.

## Input yang Dibaca
- `OFFICE_CONFIG` (`AG-07`), `PRODUCTS` (`prod_id`, `sub_id`), laporan/export jaringan afiliasi.

## Prosedur Kerja
1. Cek `status` = `ACTIVE`, jam kerja, dan `kuota_harian`; jika tidak terpenuhi, tulis `INFO` ke `SYSTEM_LOG` dan berhenti.
2. Cocokkan baris berdasarkan `tanggal`, `prod_id`, dan `sub_id`.
3. Isi kolom `klik`, `order`, `komisi_est`, `komisi_approved`, dan `status_payout` (`PENDING`/`APPROVED`/`PAID`/`REJECTED`).
4. Hitung selisih estimasi vs approved untuk bahan audit mingguan.

## Eskalasi
- Selisih besar atau `REJECTED` berulang pada 1 produk -> laporkan `WARN` ke `AG-08`.
