# Dummy Data Template

Gunakan template ini untuk menyiapkan data demo yang realistis untuk meeting tim dan client.

---

## 1) Struktur Minimum Dataset Demo

- 1 akun `super_admin`
- 1 akun `owner`
- 2 akun `admin_toko` (masing-masing cabang)
- 4-6 akun `crew` (2-3 per cabang)
- 2 cabang aktif
- Data transaksi minimal 14 hari

---

## 2) Master Data

### Branches

- [ ] Cabang A (aktif)
- [ ] Cabang B (aktif)
- [ ] Masing-masing punya owner/admin/crew

### Profiles

- [ ] Semua role tersedia: `super_admin`, `owner`, `admin_toko`, `crew`
- [ ] Semua akun `is_active = true`
- [ ] Username unik dan mudah diingat untuk demo

### KPI and Products

- [ ] KPI target per cabang bulan aktif sudah terisi
- [ ] Produk fokus per cabang bulan aktif sudah terisi
- [ ] Bonus dan target value sudah masuk

---

## 3) Data Operasional (2-4 Minggu)

### Attendance

- [ ] Crew punya data clock-in/clock-out untuk beberapa hari
- [ ] Ada variasi: tepat waktu dan telat

### Grooming

- [ ] Tiap crew minimal 2 log grooming
- [ ] Gambar/file tersedia dan bisa ditampilkan

### Daily Reports & Sales

- [ ] Daily report approved tersedia untuk tiap cabang
- [ ] Daily product sales terkait report tersedia
- [ ] Omzet/nota punya variasi realistis

### Leave & Shift Exchange

- [ ] Ada request leave `pending`, `approved`, `rejected`
- [ ] Ada request tukar shift `pending` dan `approved`

### Reviews

- [ ] Peer review minimal beberapa entri
- [ ] Customer review minimal beberapa entri

### Monthly Appraisals & Billing

- [ ] Data appraisal bulan aktif tersedia
- [ ] Data billing summary bisa dihitung/tampil

---

## 4) Password Demo (Isi dan Jaga Kerahasiaan)

> Setelah meeting, reset lagi jika perlu.

- Super Admin: `________________`
- Owner: `________________`
- Admin Toko A: `________________`
- Admin Toko B: `________________`
- Crew 1: `________________`
- Crew 2: `________________`

---

## 5) Quick SQL Checklist (Opsional)

> Jalankan sesuai kebutuhan untuk cek jumlah data.

```sql
select role::text, count(*) from public.profiles group by role::text order by 1;
```

```sql
select branch_id, count(*) from public.daily_reports group by branch_id;
```

```sql
select branch_id, count(*) from public.addon_attendance group by branch_id;
```

```sql
select status, count(*) from public.leave_requests group by status;
```

```sql
select status, count(*) from public.shift_exchange_requests group by status;
```

---

## 6) Acceptance Kriteria Dummy Data Siap Demo

- [ ] Semua role bisa login
- [ ] Dashboard setiap role tidak kosong
- [ ] Alur create -> approve -> tampil report bisa ditunjukkan live
- [ ] Minimal 1 skenario validasi gagal bisa didemokan
