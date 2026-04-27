# Meeting Demo Runbook

Dokumen ini dipakai sebagai panduan presentasi live demo agar alur rapi, cepat, dan minim risiko.

---

## 1) Tujuan Demo

- Menunjukkan alur kerja aplikasi end-to-end per role.
- Menunjukkan bahwa data masuk, diproses, dan terbaca dengan benar.
- Menunjukkan kontrol akses dasar per role berjalan.

---

## 2) Pre-Flight Checklist (10 menit sebelum meeting)

- [ ] Aplikasi bisa dibuka dan login normal.
- [ ] Semua akun demo sudah dites 1x.
- [ ] Data dummy sudah terisi (minimal 2 cabang, beberapa user per role).
- [ ] Dashboard utama tiap role menampilkan data.
- [ ] Koneksi internet stabil.
- [ ] Browser tab tidak berantakan, logout dari akun sebelumnya.
- [ ] Siapkan fallback screenshot/video untuk fitur kritikal.

---

## 3) Akun Demo (Isi sebelum meeting)

- Super Admin: `________________`
- Owner: `________________`
- Admin Toko: `________________`
- Crew: `________________`

---

## 4) Agenda Demo per Menit (45 menit)

### Menit 0-5: Pembukaan

- Jelaskan masalah bisnis yang diselesaikan aplikasi.
- Jelaskan 4 role utama dan batas aksesnya.

### Menit 5-15: Super Admin

- Login sebagai `super_admin`.
- Tunjukkan:
  - manajemen user/owner/cabang,
  - pengaturan KPI & produk fokus,
  - appraisal/billing ringkas.
- Expected result:
  - semua modul strategis tampil dan bisa diakses.

### Menit 15-22: Admin Toko

- Login sebagai `admin_toko`.
- Tunjukkan:
  - verifikasi laporan harian,
  - approval izin,
  - approval tukar shift,
  - pantau attendance cabang.
- Expected result:
  - hanya data cabang sendiri yang terlihat.

### Menit 22-30: Crew

- Login sebagai `crew`.
- Tunjukkan:
  - input sales/report,
  - clock-in/clock-out,
  - submit grooming,
  - submit izin/tukar shift.
- Expected result:
  - aksi user berhasil, data tersimpan dan terbaca.

### Menit 30-36: Owner

- Login sebagai `owner`.
- Tunjukkan:
  - dashboard owner,
  - laporan performa cabang milik owner.
- Expected result:
  - owner hanya melihat cabang miliknya.

### Menit 36-40: Validasi Data Real-Time

- Kembali ke admin/super_admin.
- Tunjukkan data yang baru diinput crew sudah muncul.
- Tunjukkan status approval berubah sesuai aksi admin.

### Menit 40-45: Penutup

- Rangkum status readiness.
- Sampaikan roadmap perbaikan berikutnya.
- Buka Q&A.

---

## 5) Skenario Error yang Perlu Ditunjukkan (Opsional)

- Input invalid ditolak (contoh nilai tidak valid).
- Akses lintas role ditolak.
- Data duplikat tertentu ditolak oleh guard/constraint.

---

## 6) Backup Plan Saat Demo

- Jika live query lambat, gunakan screenshot backup.
- Jika akun login bermasalah, pakai akun cadangan role yang sama.
- Jika internet putus, lanjut presentasi via rekaman demo.

---

## 7) Kalimat Penutup yang Disarankan

"Saat ini sistem sudah stabil untuk alur bisnis utama per role, data integrity guard aktif, dan kontrol akses utama berjalan. Tahap berikutnya fokus ke finalisasi hardening auth production-grade dan monitoring pasca go-live."
