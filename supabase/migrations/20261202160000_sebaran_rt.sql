-- v_sebaran_rt: active lansia counted per RT and priority for the temporary
-- infographic (PRD 5.7, issue #66). Only aggregates leave the database, and
-- the count stays correct beyond the API's 1000-row response limit.
create view public.v_sebaran_rt with (security_invoker = true) as
  select rt, prioritas, count(*)::int as jumlah
  from public.lansia
  where status = 'aktif'
  group by rt, prioritas;

-- [OWASP A01:2021] Same rule as the tables: browser roles get nothing.
revoke all on public.v_sebaran_rt from public, anon, authenticated;
grant select on public.v_sebaran_rt to service_role;
