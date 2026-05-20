create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

select cron.unschedule(jobid)
from cron.job
where jobname = 'mmh-scheduled-emails';

select cron.schedule(
  'mmh-scheduled-emails',
  '*/15 * * * *',
  $$
  select
    net.http_post(
      url := (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'mmh_project_url'
        limit 1
      ) || '/functions/v1/scheduled-emails',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'mmh_anon_key'
          limit 1
        )
      ),
      body := '{}'::jsonb
    ) as request_id;
  $$
);
