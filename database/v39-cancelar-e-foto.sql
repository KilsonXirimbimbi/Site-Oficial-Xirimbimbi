-- v39: cancelamento de Angola e foto de perfil privada. Correr no Supabase > SQL Editor, depois do v38.
create or replace function public.cancelar_acesso_angola() returns boolean
language plpgsql security definer set search_path = public as $$
declare mail text;
begin
  if auth.uid() is null then raise exception 'sem_sessao'; end if;
  update public.journey_entitlements set status = 'revoked'
   where user_id = auth.uid() and source = 'angola_order' and status = 'active';
  if not found then raise exception 'sem_acesso_angola'; end if;
  select email into mail from auth.users where id = auth.uid();
  insert into public.journey_support_requests (user_id, email, subject, message)
  values (auth.uid(), mail, 'Assinatura cancelada (Angola)', 'A pessoa cancelou a assinatura na área de membros. O acesso já foi retirado.');
  return true;
end $$;
revoke all on function public.cancelar_acesso_angola() from public, anon;
grant execute on function public.cancelar_acesso_angola() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg'];

drop policy if exists avatar_proprio on storage.objects;
create policy avatar_proprio on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
