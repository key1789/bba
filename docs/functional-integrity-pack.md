# Functional Integrity Pack (Mode Opsi 1)

Tujuan dokumen ini adalah menjaga kualitas data dan kestabilan fungsi aplikasi saat masih memakai mode sementara (temporary unblock).

---

## A) SQL Constraint Guard (Jalankan di SQL Editor)

> Jalankan per blok. Jika ada error "already exists", bisa diabaikan atau cek nama constraint/index.

### 1) Attendance: cegah absen ganda per hari

```sql
create unique index if not exists uq_addon_attendance_crew_date
on public.addon_attendance (crew_id, date);
```

```sql
alter table public.addon_attendance
  add constraint chk_addon_attendance_late_minutes_non_negative
  check (late_minutes is null or late_minutes >= 0);
```

### 2) Grooming: cegah log ganda per crew per hari

```sql
create unique index if not exists uq_addon_grooming_crew_date
on public.addon_grooming_logs (crew_id, date);
```

### 3) Customer review: rating harus valid

```sql
alter table public.addon_customer_reviews
  add constraint chk_addon_customer_reviews_rating_range
  check (rating between 1 and 5);
```

### 4) Peer review: score harus valid

```sql
alter table public.addon_peer_reviews
  add constraint chk_addon_peer_reviews_score_range
  check (score between 1 and 5);
```

### 5) Daily report: omzet & nota tidak boleh negatif

```sql
alter table public.daily_reports
  add constraint chk_daily_reports_omzet_non_negative
  check (omzet_amount is null or omzet_amount >= 0);
```

```sql
alter table public.daily_reports
  add constraint chk_daily_reports_nota_non_negative
  check (nota_count is null or nota_count >= 0);
```

### 6) Daily product sales: qty tidak boleh negatif

```sql
alter table public.daily_product_sales
  add constraint chk_daily_product_sales_qty_non_negative
  check (qty_sold >= 0);
```

### 7) Leave request: tanggal akhir >= tanggal awal

```sql
alter table public.leave_requests
  add constraint chk_leave_requests_date_order
  check (end_date >= start_date);
```

### 8) Master profile: username unik (abaikan null/empty)

```sql
create unique index if not exists uq_profiles_username_lower
on public.profiles (lower(username))
where username is not null and btrim(username) <> '';
```

---

## B) Skenario Uji Fungsional Prioritas Tinggi

Isi status dengan `PASS` / `FAIL` dan catat bug jika gagal.

### 1) Crew - Shift dan Attendance

- [ ] Crew clock-in 1x per hari berhasil.
- [ ] Crew clock-in kedua di hari sama ditolak (harus gagal).
- [ ] Crew clock-out sebelum clock-in ditolak.
- [ ] Crew tidak bisa edit attendance milik user lain.

### 2) Crew - Sales dan Report

- [ ] Submit daily report dengan omzet/nota valid berhasil.
- [ ] Submit omzet negatif gagal.
- [ ] Submit qty produk negatif gagal.
- [ ] Double submit report yang sama tidak membuat data duplikat tidak valid.

### 3) Crew - Izin dan Tukar Shift

- [ ] Submit leave dengan rentang tanggal valid berhasil.
- [ ] Submit leave dengan `end_date < start_date` gagal.
- [ ] Submit tukar shift dengan jadwal valid berhasil.
- [ ] Tukar shift tanpa jadwal pasangan gagal.

### 4) Admin Toko

- [ ] Melihat data cabang sendiri berhasil.
- [ ] Tidak bisa memproses data cabang lain.
- [ ] Approval leave/tukar shift memperbarui status dengan benar.
- [ ] Edit user cabang sendiri berjalan tanpa merusak role/user lain.

### 5) Owner

- [ ] Hanya bisa melihat laporan cabang milik sendiri.
- [ ] Tidak bisa update data operasional harian.

### 6) Super Admin

- [ ] Bisa akses dashboard global.
- [ ] CRUD master data sukses.
- [ ] Perubahan data tidak menimbulkan conflict antar modul.

---

## C) Query Validasi Cepat Setelah Uji

### Cek duplikasi attendance per crew per hari

```sql
select crew_id, date, count(*) as cnt
from public.addon_attendance
group by crew_id, date
having count(*) > 1;
```

### Cek nilai review di luar batas

```sql
select * from public.addon_customer_reviews where rating not between 1 and 5;
```

```sql
select * from public.addon_peer_reviews where score not between 1 and 5;
```

### Cek leave date invalid

```sql
select * from public.leave_requests where end_date < start_date;
```

### Cek angka negatif yang tidak semestinya

```sql
select * from public.daily_reports where omzet_amount < 0 or nota_count < 0;
```

```sql
select * from public.daily_product_sales where qty_sold < 0;
```

---

## D) Definition of Done (Fase Fungsi Stabil)

- Semua constraint SQL berhasil dibuat.
- Semua skenario prioritas tinggi minimal 1 kali run.
- Tidak ada data invalid dari query validasi cepat.
- Bug kritis (data corruption / akses lintas role) = 0.
