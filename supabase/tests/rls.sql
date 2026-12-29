-- RLS test (P0-04 done-when): user B must not see or write user A's rows.
-- Run against local Supabase:  psql "$DB_URL" -f supabase/tests/rls.sql
begin;
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b');

insert into public.items (user_id, image_hash, category, name)
values ('00000000-0000-0000-0000-00000000000a', 'h1', 'top', 'A''s top');

set local role authenticated;

-- As user B: sees nothing.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.items) <> 0 then
    raise exception 'RLS FAIL: user B can read user A items';
  end if;
  begin
    insert into public.items (user_id, image_hash, category, name)
    values ('00000000-0000-0000-0000-00000000000a', 'h2', 'top', 'sneaky');
    raise exception 'RLS FAIL: user B inserted a row for user A';
  exception when insufficient_privilege or check_violation then
    null; -- expected
  end;
end $$;

-- As user A: sees exactly their row.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.items) <> 1 then
    raise exception 'RLS FAIL: user A should see exactly 1 item';
  end if;
end $$;

rollback;
select 'RLS OK' as result;
