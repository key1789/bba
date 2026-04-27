# UAT and Go-Live Checklist

Dokumen ini dipakai sebagai checklist final sebelum aplikasi dipublikasikan.

---

## 1) UAT Matrix per Role

Isi status dengan: `PASS`, `FAIL`, atau `BLOCKED`.

### Crew

- [ ] Login berhasil sebagai `crew` (`PASS/FAIL`)
- [ ] Hanya melihat data cabang sendiri (`PASS/FAIL`)
- [ ] Clock-in upload selfie berhasil (`PASS/FAIL`)
- [ ] Clock-out berhasil (`PASS/FAIL`)
- [ ] Submit izin berhasil (`PASS/FAIL`)
- [ ] Submit tukar shift berhasil (`PASS/FAIL`)
- [ ] Tidak bisa akses route `admin`, `owner`, `bba/super_admin` (`PASS/FAIL`)

### Admin Toko

- [ ] Login berhasil sebagai `admin_toko` (`PASS/FAIL`)
- [ ] Hanya melihat data cabang sendiri (`PASS/FAIL`)
- [ ] Approval izin di cabang sendiri (`PASS/FAIL`)
- [ ] Approval tukar shift di cabang sendiri (`PASS/FAIL`)
- [ ] Tidak bisa ubah data lintas cabang (`PASS/FAIL`)
- [ ] Tidak bisa akses aksi khusus `super_admin` (`PASS/FAIL`)

### Owner

- [ ] Login berhasil sebagai `owner` (`PASS/FAIL`)
- [ ] Hanya melihat cabang miliknya (`PASS/FAIL`)
- [ ] Laporan owner tampil benar (`PASS/FAIL`)
- [ ] Tidak bisa write data operasional yang bukan hak owner (`PASS/FAIL`)

### Super Admin

- [ ] Login berhasil sebagai `super_admin` (`PASS/FAIL`)
- [ ] Bisa melihat seluruh cabang (`PASS/FAIL`)
- [ ] Bisa kelola master data strategis (`PASS/FAIL`)
- [ ] Aksi sensitif (create/update/delete) berjalan sesuai kebutuhan (`PASS/FAIL`)

---

## 2) Security Verification (Final)

- [ ] Semua tabel kritikal `rowsecurity = true`
- [ ] Tidak ada policy terbuka seperti `USING (true)` untuk role sensitif
- [ ] Role `anon` tidak punya akses write ke tabel bisnis
- [ ] RPC `verify_profile_password` tidak bisa dieksekusi role `anon`
- [ ] `verify_profile_password` menggunakan `SECURITY DEFINER` + `search_path` dipin
- [ ] Bucket `attendance` private
- [ ] Bucket `grooming` private
- [ ] Access image pakai signed URL (bukan public URL permanen)

---

## 3) Functional Regression Smoke

- [ ] Login/logout semua role normal
- [ ] Navigasi menu utama tiap role normal
- [ ] CRUD user/owner/cabang (sesuai role) normal
- [ ] Pengisian sales/report harian normal
- [ ] Proses appraisal bulanan normal
- [ ] Billing/reporting normal

---

## 4) Performance and Reliability

- [ ] Build production sukses
- [ ] Lint dan unit test sukses
- [ ] E2E smoke sukses
- [ ] Tidak ada error kritikal di console browser saat alur utama
- [ ] Data query utama tidak timeout pada trafik normal

---

## 5) Release Readiness

- [ ] Environment production sudah benar (`URL`, keys, redirect URL)
- [ ] Secret tidak hardcoded di repo
- [ ] Backup database terverifikasi
- [ ] Monitoring/logging error aktif
- [ ] Owner produk menyetujui release
- [ ] Rollback plan tersedia dan diuji

---

## 6) Rollback Plan (Template)

Jika terjadi insiden setelah release:

1. Aktifkan mode maintenance (jika tersedia)
2. Kembalikan frontend ke versi stabil terakhir
3. Rollback migration terakhir jika menyebabkan error data
4. Validasi login + fitur utama pasca rollback
5. Komunikasikan status ke user internal

---

## 7) Sign-Off

- QA Lead: ____________________ (Tanggal: __________)
- Product Owner: ______________ (Tanggal: __________)
- Tech Lead: __________________ (Tanggal: __________)
- Ops/DevOps: _________________ (Tanggal: __________)
