-- RW 03 Cempaka Putih Barat has 10 RT, not 8 (issue #131, client 10 Dec 2026).
-- Must match RT in src/lib/options.ts.
alter table public.lansia drop constraint lansia_rt_check;
alter table public.lansia
  add constraint lansia_rt_check check (rt ~ '^(0[1-9]|10)$');
