# Client Meeting One-Pager

## 1) Ringkasan Produk

Aplikasi ini mendigitalisasi alur operasional apotek dari level crew sampai owner:

- input aktivitas harian dan performa,
- approval operasional oleh admin toko,
- monitoring dan evaluasi oleh super admin,
- visibilitas ringkasan bisnis untuk owner.

---

## 2) Ruang Lingkup Fitur Utama

- **Crew**: sales, attendance, grooming, leave, tukar shift.
- **Admin Toko**: verifikasi laporan, approval izin, approval tukar shift, monitoring cabang.
- **Owner**: dashboard dan laporan cabang milik owner.
- **Super Admin**: manajemen master data, KPI, appraisal, billing.

---

## 3) Status Kesiapan Saat Ini

- Fitur utama lintas role: **berjalan**
- Integritas data (constraint & guard): **aktif**
- Validasi fungsi prioritas tinggi: **hijau**
- Security hardening tabel/storage utama: **sudah diterapkan**

Catatan:
- Saat ini masih memakai mode auth sementara untuk menjaga stabilitas demo/operasional awal.
- Upgrade arsitektur auth production-grade sudah masuk roadmap berikutnya.

---

## 4) Nilai Bisnis yang Ditunjukkan di Demo

- Transparansi kinerja per cabang dan per individu.
- Proses approval operasional menjadi terstruktur.
- Data appraisal dan billing lebih cepat dikompilasi.
- Jejak data operasional lebih konsisten dan terukur.

---

## 5) Risiko yang Sudah Dikendalikan

- Akses data lintas role dibatasi.
- Bucket file sensitif sudah private.
- Input invalid kritikal dibatasi dengan constraint.
- UAT checklist dan functional checklist sudah dijalankan.

---

## 6) Next Step Setelah Meeting

1. Final sign-off dari stakeholder.
2. Freeze release candidate.
3. Implementasi upgrade auth production-grade.
4. Aktivasi monitoring pasca go-live.

---

## 7) Keputusan yang Diminta dari Meeting

- Setuju/tidak dengan scope release awal.
- Prioritas fitur tambahan pasca go-live.
- Target tanggal go-live dan owner PIC per area.
