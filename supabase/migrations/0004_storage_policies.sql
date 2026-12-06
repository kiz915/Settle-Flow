-- 0004_storage_policies.sql
-- Private storage bucket and UUID-validated organization folder policies

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'settleflow-private',
  'settleflow-private',
  false,
  26214400,
  array['application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do nothing;

create policy "org members can read private files"
on storage.objects
for select to authenticated
using (
  bucket_id = 'settleflow-private'
  and case
    when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.is_org_member(split_part(name, '/', 1)::uuid)
    else false
  end
);

create policy "finance roles can upload private files"
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'settleflow-private'
  and case
    when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.has_org_role(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','finance_manager','ar_specialist']::public.org_role[]
    )
    else false
  end
);

create policy "finance roles can delete private files"
on storage.objects
for delete to authenticated
using (
  bucket_id = 'settleflow-private'
  and case
    when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.has_org_role(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','finance_manager']::public.org_role[]
    )
    else false
  end
);
