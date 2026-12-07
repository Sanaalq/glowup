-- Diagnostic only: changes nothing, prints what actually exists.
-- Run in Supabase → SQL Editor and send back the result table.
select 'table_exists' as check, count(*)::text as value
from information_schema.tables where table_schema='public' and table_name='state'
union all
select 'rls_enabled', coalesce((select relrowsecurity::text from pg_class where relname='state' and relnamespace='public'::regnamespace), 'no table')
union all
select 'policy_count', coalesce((select count(*)::text from pg_policies where schemaname='public' and tablename='state'), '0')
union all
select 'grant_authenticated', coalesce((select string_agg(privilege_type, ',' order by privilege_type) from information_schema.role_table_grants where table_schema='public' and table_name='state' and grantee='authenticated'), 'NONE')
union all
select 'grant_anon', coalesce((select string_agg(privilege_type, ',' order by privilege_type) from information_schema.role_table_grants where table_schema='public' and table_name='state' and grantee='anon'), 'NONE')
union all
select 'bucket_photos', coalesce((select count(*)::text from storage.buckets where id='photos'), '0')
union all
select 'bucket_count_total', (select count(*)::text from storage.buckets)
union all
select 'storage_policy', coalesce((select count(*)::text from pg_policies where schemaname='storage' and tablename='objects' and policyname='own photos'), '0')
union all
select 'project_ref', current_setting('request.jwt.claims', true);