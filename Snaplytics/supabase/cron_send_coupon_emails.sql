-- Supabase pg_cron: Send coupon emails
-- Runs every 5 minutes. Calls Django API which sends emails via SMTP.
--
-- SETUP:
-- 1. Supabase Dashboard > Database > Extensions: enable "pg_cron" and "pg_net"
-- 2. Add to Django .env: CRON_SECRET=your-random-secret-here
-- 3. Replace placeholders below: DJANGO_BASE_URL and YOUR_CRON_SECRET
-- 4. Django must be publicly reachable (Supabase runs in the cloud)
--
-- Local testing: run "ngrok http 8000", use the ngrok URL as DJANGO_BASE_URL

-- Unschedule (run this first if updating an existing job):
-- select cron.unschedule('send-coupon-emails');

-- Schedule: every 5 minutes
select cron.schedule(
  'send-coupon-emails',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR-DJANGO-URL/api/cron/send-coupon-emails/',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer YOUR_CRON_SECRET"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  ) as request_id;
  $$
);
