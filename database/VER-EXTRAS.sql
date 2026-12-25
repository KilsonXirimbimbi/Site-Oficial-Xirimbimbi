-- Só lê. Ficheiros (buckets) e tarefas agendadas. Correr uma consulta de cada vez.
select id, public, file_size_limit, allowed_mime_types from storage.buckets order by id;
-- select jobname, schedule, command from cron.job order by jobname;
