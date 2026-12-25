-- v51: antes, sem a chave do Resend, o envio ficava como "enviado" e o erro do e-mail nunca aparecia.
-- Agora fica visível em "Agendados e falhados". Requer o v14. Não apaga dados.
create or replace function public.processar_envios() returns void language plpgsql security definer set search_path=public as $$
declare e envios; chave text; lote jsonb; corpo text;
begin
 for e in select * from envios where estado='pendente' and quando<=now() for update skip locked loop
  begin
   insert into mensagens(de,para,texto,anexo,anexo_tipo)
    select e.autor,u.id,e.texto,e.anexo,e.anexo_tipo from auth.users u where u.id=any(e.para);
   update envios set estado='enviado' where id=e.id;
   if e.email then
    select decrypted_secret into chave from vault.decrypted_secrets where name='resend_key';
    if chave is null then update envios set estado='erro', erro='Entregue na área de membros, mas o e-mail NÃO saiu: falta a chave do Resend.' where id=e.id;
    else
     corpo := '<p>'||replace(replace(replace(e.texto,'&','&amp;'),'<','&lt;'),chr(10),'<br>')||'</p><p><a href="https://xirimbimbi.com/jornada/">Abrir na Jornada</a></p>';
     for lote in select jsonb_agg(j) from (
       select jsonb_build_object('from','Xirimbimbi <apoio@xirimbimbi.com>','to',jsonb_build_array(u.email),
        'subject','Tens uma nova mensagem','html',corpo) j, (row_number() over()-1)/100 g
       from auth.users u where u.id=any(e.para) and u.email is not null) t group by g loop
      perform net.http_post(url:='https://api.resend.com/emails/batch', body:=lote,
       headers:=jsonb_build_object('Authorization','Bearer '||chave,'Content-Type','application/json'));
     end loop;
    end if;
   end if;
  exception when others then update envios set estado='erro', erro=sqlerrm where id=e.id;
  end;
 end loop;
end $$;

select 'v51-aviso-email' as passo, 'OK' as estado;
