-- Rolled-back test for 20261221120000_insert_rate_limits.sql. Run in one transaction.
begin;
create temp table results (name text, ok boolean);

-- 30 anonymous messages go in; the 31st inside 10 minutes is refused.
set local role anon;
do $$ begin
  for i in 1..30 loop
    insert into public.feedback (page, locale, message) values ('/test', 'en', 'rate test ' || i);
  end loop;
end $$;
reset role;
do $$
declare refused boolean := false;
begin
  begin
    set local role anon;
    insert into public.feedback (page, locale, message) values ('/test', 'en', 'one too many');
  exception when others then refused := true;
  end;
  reset role;
  insert into results values ('feedback 31st refused', refused);
end $$;

select * from results;
rollback;
