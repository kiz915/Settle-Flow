-- 0005_revoke_anon_rpc_execute.sql
-- Restrict SECURITY DEFINER command RPCs so anonymous callers cannot invoke them

revoke execute on function public.create_organization(text, text, text, char, text) from public, anon;
grant execute on function public.create_organization(text, text, text, char, text) to authenticated;

revoke execute on function public.create_invoice_draft(uuid, uuid, text, char, numeric, numeric, numeric, date, date, text, text) from public, anon;
grant execute on function public.create_invoice_draft(uuid, uuid, text, char, numeric, numeric, numeric, date, date, text, text) to authenticated;

revoke execute on function public.request_invoice_validation(uuid, uuid) from public, anon;
grant execute on function public.request_invoice_validation(uuid, uuid) to authenticated;

revoke execute on function public.decide_approval(uuid, uuid, text, text) from public, anon;
grant execute on function public.decide_approval(uuid, uuid, text, text) to authenticated;
