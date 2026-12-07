-- Infografik Data Lansia (PRD Revisi 1 §7.3, §7.5, issue #100). Only counts of
-- active lansia leave the database, never names or addresses.

-- Card A: one row, also when there is no active lansia.
create view public.v_ringkasan_lansia with (security_invoker = true) as
  select
    count(*)::int as total,
    count(*) filter (where prioritas = 'P1')::int as p1,
    count(*) filter (where prioritas = 'P2')::int as p2,
    count(*) filter (where status_tinggal = 'sendiri')::int as tinggal_sendiri
  from public.lansia
  where status = 'aktif';

-- Card C: one row per need, zero included.
create view public.v_kebutuhan with (security_invoker = true) as
  select n.kebutuhan, count(l.id)::int as jumlah
  from (values ('kesehatan'), ('pendampingan'), ('pangan'), ('sosial'), ('transportasi'), ('rumah')) as n(kebutuhan)
  left join public.lansia l
    on l.status = 'aktif'
    and case n.kebutuhan
      when 'kesehatan' then l.butuh_kesehatan
      when 'pendampingan' then l.butuh_pendampingan
      when 'pangan' then l.butuh_pangan
      when 'sosial' then l.butuh_sosial
      when 'transportasi' then l.butuh_transportasi
      when 'rumah' then l.butuh_rumah
    end
  group by n.kebutuhan;

-- [OWASP A01:2021] Same rule as the tables: browser roles get nothing.
revoke all on public.v_ringkasan_lansia from public, anon, authenticated;
revoke all on public.v_kebutuhan from public, anon, authenticated;
grant select on public.v_ringkasan_lansia to service_role;
grant select on public.v_kebutuhan to service_role;
