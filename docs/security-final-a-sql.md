# Security Final-A SQL (Production Checklist)

Gunakan SQL ini untuk memastikan hardening yang sudah diuji bisa diterapkan konsisten di staging/production.

## 1) Harden RPC `verify_profile_password`

```sql
revoke execute on function public.verify_profile_password(text, text) from anon;
grant execute on function public.verify_profile_password(text, text) to authenticated;
grant execute on function public.verify_profile_password(text, text) to service_role;
```

```sql
create or replace function public.verify_profile_password(p_username text, p_password text)
returns table(id uuid, full_name text, username text, role text, branch_id uuid, is_active boolean)
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  return query
  select
    pr.id,
    pr.full_name,
    pr.username,
    pr.role::text,
    pr.branch_id,
    pr.is_active
  from public.profiles pr
  where
    pr.username = p_username
    and pr.is_active = true
    and pr.password = crypt(p_password, pr.password)
  limit 1;
end;
$function$;
```

## 2) Private bucket `attendance` + policy

```sql
update storage.buckets
set public = false
where id = 'attendance';
```

```sql
drop policy if exists attendance_select_policy on storage.objects;
drop policy if exists attendance_insert_policy on storage.objects;
drop policy if exists attendance_update_policy on storage.objects;
drop policy if exists attendance_delete_policy on storage.objects;
```

```sql
create policy attendance_select_policy
on storage.objects
for select
to authenticated
using (
  bucket_id = 'attendance'
  and (
    is_super_admin()
    or (is_admin_toko() and (storage.foldername(name))[1]::uuid = get_my_branch_id())
    or (is_owner() and (storage.foldername(name))[1]::uuid in (
      select b.id from public.branches b where b.owner_id = auth.uid()
    ))
    or (is_crew() and (storage.foldername(name))[2]::uuid = auth.uid())
  )
);
```

```sql
create policy attendance_insert_policy
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'attendance'
  and (
    is_super_admin()
    or (is_admin_toko() and (storage.foldername(name))[1]::uuid = get_my_branch_id())
    or (
      is_crew()
      and (storage.foldername(name))[1]::uuid = get_my_branch_id()
      and (storage.foldername(name))[2]::uuid = auth.uid()
    )
  )
);
```

```sql
create policy attendance_update_policy
on storage.objects
for update
to authenticated
using (
  bucket_id = 'attendance'
  and (is_super_admin() or owner = auth.uid())
)
with check (
  bucket_id = 'attendance'
  and (is_super_admin() or owner = auth.uid())
);
```

```sql
create policy attendance_delete_policy
on storage.objects
for delete
to authenticated
using (bucket_id = 'attendance' and is_super_admin());
```

## 3) Private bucket `grooming` + policy

```sql
update storage.buckets
set public = false
where id = 'grooming';
```

```sql
drop policy if exists grooming_select_policy on storage.objects;
drop policy if exists grooming_insert_policy on storage.objects;
drop policy if exists grooming_update_policy on storage.objects;
drop policy if exists grooming_delete_policy on storage.objects;
```

```sql
create policy grooming_select_policy
on storage.objects
for select
to authenticated
using (
  bucket_id = 'grooming'
  and (
    is_super_admin()
    or (is_admin_toko() and (storage.foldername(name))[1]::uuid = get_my_branch_id())
    or (is_owner() and (storage.foldername(name))[1]::uuid in (
      select b.id from public.branches b where b.owner_id = auth.uid()
    ))
    or (is_crew() and (storage.foldername(name))[2]::uuid = auth.uid())
  )
);
```

```sql
create policy grooming_insert_policy
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'grooming'
  and (
    is_super_admin()
    or (is_admin_toko() and (storage.foldername(name))[1]::uuid = get_my_branch_id())
    or (
      is_crew()
      and (storage.foldername(name))[1]::uuid = get_my_branch_id()
      and (storage.foldername(name))[2]::uuid = auth.uid()
    )
  )
);
```

```sql
create policy grooming_update_policy
on storage.objects
for update
to authenticated
using (
  bucket_id = 'grooming'
  and (is_super_admin() or owner = auth.uid())
)
with check (
  bucket_id = 'grooming'
  and (is_super_admin() or owner = auth.uid())
);
```

```sql
create policy grooming_delete_policy
on storage.objects
for delete
to authenticated
using (bucket_id = 'grooming' and is_super_admin());
```
