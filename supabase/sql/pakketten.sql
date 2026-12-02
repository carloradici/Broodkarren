-- 11.08: pakketten aanpasbaar door de aanbieder (herhaalbaar). Lezen: iedereen die is ingelogd, via pakketten(). Wijzigen: alleen de aanbieder, via pakket_zet().
create table if not exists public.pakket_def(id int primary key default 1 check (id = 1), data jsonb not null, t timestamptz not null default now());
alter table public.pakket_def enable row level security;
revoke all on public.pakket_def from anon, authenticated;
insert into public.pakket_def(id, data) values (1, '{"p":{"basis":[],"plus":["scan","push","rapport"],"compleet":["scan","push","rapport","advies","euro","cadeau","deeg"]},"buiten":[]}') on conflict (id) do nothing;
create or replace function public.pakketten() returns jsonb language sql stable security definer set search_path = public as $$ select data from public.pakket_def where id = 1 $$;
create or replace function public.pakket_zet(d jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare k text; f jsonb;
begin
  if auth.uid() is null or not exists (select 1 from jsonb_array_elements(coalesce(public.mijn_winkels(), '[]'::jsonb)) x where coalesce((x->>'aanbieder')::boolean, false)) then raise exception 'geen toegang'; end if;
  if jsonb_typeof(d) <> 'object' or jsonb_typeof(d->'p') <> 'object' or jsonb_typeof(coalesce(d->'buiten', '[]')) <> 'array' or length(d::text) > 4000 then raise exception 'ongeldig'; end if;
  for k, f in select * from jsonb_each(d->'p') loop
    if k not in ('basis', 'plus', 'compleet') or jsonb_typeof(f) <> 'array' or exists (select 1 from jsonb_array_elements(f) e where jsonb_typeof(e) <> 'string' or e #>> '{}' !~ '^[a-z]{2,20}$') then raise exception 'ongeldig'; end if;
  end loop;
  if exists (select 1 from jsonb_array_elements(coalesce(d->'buiten', '[]')) e where jsonb_typeof(e) <> 'string' or e #>> '{}' !~ '^[a-z]{2,20}$') then raise exception 'ongeldig'; end if;
  update public.pakket_def set data = jsonb_build_object('p', d->'p', 'buiten', coalesce(d->'buiten', '[]')), t = now() where id = 1;
  return public.pakketten();
end $$;
revoke all on function public.pakketten() from public, anon;
revoke all on function public.pakket_zet(jsonb) from public, anon;
grant execute on function public.pakketten() to authenticated;
grant execute on function public.pakket_zet(jsonb) to authenticated;
