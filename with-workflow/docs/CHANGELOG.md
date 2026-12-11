# Changelog — Aplikasi Split Bill

Seluruh perubahan penting pada proyek ini dicatat secara kronologis di file ini.

---

## [1.1.0] - 2026-12-12

### Ditambahkan
- **Fitur Tracker Hutang Lintas Bill** (`src/components/DebtTrackerTab.tsx`, `src/utils/debtTracker.ts`, `src/types/debtTracker.ts`, `src/state/debtStorage.ts`):
  - Tombol **Simpan ke Tracker Hutang** pada ringkasan Split Bill untuk menyimpan daftar transfer (`settlements`) ke tracker.
  - Form **Tambah Hutang Manual** untuk mencatat hutang di luar split bill.
  - Dukungan **Tandai Lunas** sekali klik dan **Catat Cicilan** (pembayaran sebagian) lengkap dengan tanggal dan catatan opsional.
  - Panel **Ringkasan Per Orang** untuk melihat akumulasi sisa hutang, piutang, dan saldo bersih setiap orang.
  - Filter status (`Semua`, `Belum Lunas`, `Sebagian`, `Lunas`), pencarian nama/acara, tombol hapus catatan lunas, serta salin ringkasan hutang ke WhatsApp.
- **Navigasi Tab** pada `src/App.tsx` untuk berpindah antara **Split Bill** dan **Tracker Hutang** (dengan badge jumlah hutang yang belum lunas).
- **Utilitas Bersama** (`src/utils/id.ts`, `src/utils/clipboard.ts`) untuk menghindari duplikasi pembuatan ID dan salin clipboard.

### Diubah
- `src/components/SplitSummaryCard.tsx`: Menambahkan integrasi simpan ke tracker hutang dan menggunakan `copyTextToClipboard`.

---

## [1.0.0] - 2026-12-12

### Ditambahkan
- **Aplikasi Split Bill Sederhana** menggunakan Vite, React, TypeScript, dan Tailwind CSS v4:
  - Manajemen daftar peserta (`src/components/ParticipantManager.tsx`).
  - Pencatatan item pengeluaran dengan pembayar dan peserta terlibat (`src/components/ExpenseItemForm.tsx`, `src/components/ExpenseItemList.tsx`).
  - Pengaturan biaya tambahan opsional: Pajak, Service Charge, dan Tip dalam mode `%` atau `Rp` yang dibagi proporsional (`src/components/ExtraChargesForm.tsx`).
  - Kalkulasi pembagian rata per item dengan pembulatan Rupiah (IDR) tanpa desimal yang presisi (`src/utils/currency.ts`, `src/utils/calculateSplit.ts`).
  - Ringkasan "Siapa Bayar ke Siapa" dengan algoritma penyederhanaan transfer minimal dan tombol salin format WhatsApp (`src/components/SplitSummaryCard.tsx`, `src/utils/formatShareText.ts`).
  - Penyimpanan otomatis ke `localStorage` beserta tombol Reset (`src/state/storage.ts`).
  - Antarmuka Bahasa Indonesia dengan dukungan tema sistem otomatis (*Auto Light/Dark*).
