-- Rolled-back test for 20261222090000_request_slots.sql. Run in one transaction.
begin;
create temp table results (name text, ok boolean);
grant insert on results to anon;

set local role anon;
do $$
declare
  a text := repeat('a', 64);
  b text := repeat('b', 64);
  allowed boolean;
  refused boolean := false;
begin
  -- Three feedback slots for one visitor, then the fourth is refused.
  for i in 1..3 loop
    allowed := public.take_request_slot('feedback', a);
    insert into results values ('feedback slot ' || i || ' allowed', allowed);
  end loop;
  insert into results values ('feedback 4th refused', not public.take_request_slot('feedback', a));
  -- Another visitor still gets one.
  insert into results values ('other visitor allowed', public.take_request_slot('feedback', b));
  -- Unknown bucket or a key that isn't a hash: refused.
  insert into results values ('unknown bucket refused', not public.take_request_slot('admin', a));
  insert into results values ('raw address refused', not public.take_request_slot('sign_in', '203.0.113.7'));
  -- The table itself can't be read or written through the API.
  begin
    perform 1 from public.request_slots;
  exception when insufficient_privilege then refused := true;
  end;
  insert into results values ('table not readable', refused);
  refused := false;
  begin
    insert into public.request_slots (bucket, key_hash) values ('sign_in', a);
  exception when insufficient_privilege then refused := true;
  end;
  insert into results values ('table not writable', refused);
end $$;
reset role;

select * from results;
select count(*) = 0 as all_passed from results where not ok;
rollback;
