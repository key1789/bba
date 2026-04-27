# Security Step 1B - RLS and Access Checklist

Dokumen ini dipakai untuk verifikasi backend Supabase sebelum go public.

## 1) Inventory tabel kritikal

Tabel yang saat ini dipakai frontend dan wajib punya policy ketat:

- `profiles`
- `branches`
- `monthly_appraisals`
- `daily_reports`
- `employee_schedules`
- `kpi_targets`
- `branch_active_products`
- `focus_products`
- `daily_product_sales`
- `addon_attendance`
- `addon_grooming_logs`
- `addon_peer_reviews`
- `addon_customer_reviews`
- `leave_requests`
- `shift_exchange_requests`

Storage bucket yang wajib diaudit:

- `attendance`

RPC yang wajib diaudit:

- `verify_profile_password`

## 2) Verifikasi cepat RLS aktif

Jalankan di SQL Editor Supabase:

```sql
select
  schemaname,
  tablename,
  rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'profiles',
    'branches',
    'monthly_appraisals',
    'daily_reports',
    'employee_schedules',
    'kpi_targets',
    'branch_active_products',
    'focus_products',
    'daily_product_sales',
    'addon_attendance',
    'addon_grooming_logs',
    'addon_peer_reviews',
    'addon_customer_reviews',
    'leave_requests',
    'shift_exchange_requests'
  )
order by tablename;
```

Kriteria lulus: semua tabel `rowsecurity = true`.

## 3) Verifikasi policy per tabel

Jalankan:

```sql
select
  schemaname,
  tablename,
  policyname,
  cmd,
  permissive,
  roles,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'profiles',
    'branches',
    'monthly_appraisals',
    'daily_reports',
    'employee_schedules',
    'kpi_targets',
    'branch_active_products',
    'focus_products',
    'daily_product_sales',
    'addon_attendance',
    'addon_grooming_logs',
    'addon_peer_reviews',
    'addon_customer_reviews',
    'leave_requests',
    'shift_exchange_requests'
  )
order by tablename, policyname;
```

Kriteria lulus minimum:

- Crew hanya bisa baca/tulis data milik sendiri (`crew_id = auth.uid()`).
- Admin toko hanya bisa akses data di `branch_id` miliknya.
- Owner hanya bisa baca data cabang yang dimiliki.
- BBA/Super admin boleh baca luas, tetapi write sensitif tetap dibatasi.
- Tidak ada policy `USING (true)` atau `WITH CHECK (true)` untuk role `anon`.

## 4) Verifikasi grant privilege

Jalankan:

```sql
select
  table_schema,
  table_name,
  privilege_type,
  grantee
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in (
    'profiles',
    'branches',
    'monthly_appraisals',
    'daily_reports',
    'employee_schedules',
    'kpi_targets',
    'branch_active_products',
    'focus_products',
    'daily_product_sales',
    'addon_attendance',
    'addon_grooming_logs',
    'addon_peer_reviews',
    'addon_customer_reviews',
    'leave_requests',
    'shift_exchange_requests'
  )
order by table_name, grantee, privilege_type;
```

Kriteria lulus:

- Role `anon` tidak punya write (`INSERT/UPDATE/DELETE`) di tabel bisnis.
- Write hanya untuk `authenticated` dan tetap dipagari RLS.

## 5) Verifikasi function/RPC keamanan

Untuk `verify_profile_password`:

- Harus `SECURITY DEFINER` jika membaca hash internal.
- Search path function harus dipin (`set search_path`).
- Hanya `authenticated` yang boleh execute.
- Return value jangan pernah mengembalikan hash password.

Contoh cek:

```sql
select
  n.nspname as schema_name,
  p.proname as function_name,
  p.prosecdef as is_security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'verify_profile_password';
```

## 6) Verifikasi storage bucket attendance

Checklist:

- Bucket `attendance` harus private.
- Akses file via signed URL, bukan public URL permanen.
- Path object harus scoped per cabang/user.

## 7) Gap saat ini di repo (wajib dibenahi)

- Folder migration SQL belum ada di repo, jadi policy backend tidak ter-audit lewat version control.
- Semua policy + function SQL perlu diexport ke migration dan disimpan di repository.
- Tambahkan proses release: perubahan RLS wajib melalui migration PR, bukan edit manual di dashboard.

## 8) Definition of done Step 1B

- Semua tabel kritikal RLS aktif.
- Policy per role tervalidasi dan didokumentasi.
- RPC `verify_profile_password` lolos audit.
- Bucket attendance private + signed URL strategy disetujui.
- Migrations SQL sudah masuk repo.
