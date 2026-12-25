-- 03. Troca O-TEU-EMAIL pelo e-mail que criaste em Authentication > Users.
insert into public.admins (user_id)
select id from auth.users where lower(email) = lower('O-TEU-EMAIL')
on conflict do nothing;
-- Confirmar (tem de aparecer 1 linha ou mais):
select u.email from public.admins a join auth.users u on u.id = a.user_id;
