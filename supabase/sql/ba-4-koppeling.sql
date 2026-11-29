alter table ba.sessies add column if not exists medewerker_id text generated always as (persoon) stored;
create or replace view ba.medewerkers with (security_invoker = true) as
select g->>'id' id, g->>'naam' naam, case when g->>'rol' = 'admin' then 'beheerder' else 'medewerker' end rol,
 (select coalesce(jsonb_object_agg(substr(k, 4), v), '{}') from jsonb_each(case when jsonb_typeof(g->'rechten') = 'object' then g->'rechten' else '{}' end) e(k, v) where k like 'ba\_%') rechten,
 (coalesce(g->>'rol', '') = 'admin' or coalesce(g->>'actief', '') <> 'false') actief, true heeft_pin, null::text email, a.winkel winkel_id
from public.app_data a, jsonb_array_elements(coalesce(a.waarde->'lijst', '[]')) g where a.sleutel = 'beheer:gebruikers';
create or replace view ba.winkels as select w.id, w.naam, w.plaats from public.winkels w where auth.role() = 'service_role' or ba.is_lid(w.id);
grant select on ba.medewerkers, ba.winkels to authenticated, service_role;
create or replace function ba.mijn_winkels() returns jsonb language sql stable security definer set search_path = ba, public as $$
select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'naam', w.naam, 'plaats', w.plaats, 'rol', case when ba.is_beheerder(w.id) then 'beheer' else 'toestel' end)), '[]') from public.winkels w where ba.is_lid(w.id) $$;
drop function if exists ba.push_abo(uuid, text, jsonb, jsonb);
create or replace function ba.push_abo(w uuid, ep text, sub jsonb, wie text, uit jsonb) returns boolean language plpgsql security definer set search_path = ba, public as $$
declare p jsonb := ba.persoon(w); begin
if p is null or sub->>'endpoint' is distinct from ep or (ep !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' and ep !~ '^wa:[A-Za-z0-9_-]{1,64}:[A-Za-z0-9_-]{1,64}$') or (ep ~ '^wa:' and ep <> 'wa:' || w || ':' || (p->>'id')) then return false; end if;
delete from push_abos where endpoint = ep; insert into push_abos (endpoint, winkel_id, sub, wie, uit, uid) values (ep, w, sub, 'mw:' || (p->>'id'), coalesce(uit, '[]'), auth.uid()); return true; end $$;
drop function if exists ba.nieuwe_uploadsleutel(uuid);
create or replace function ba.nieuwe_uploadsleutel(w uuid, wie text) returns text language plpgsql security definer set search_path = ba, public, extensions as $$
declare g text := encode(gen_random_bytes(24), 'hex'); begin if not ba.mag(w, 'upload') then raise exception 'geen recht'; end if;
insert into upload_sleutels (winkel_id, hash, hint, actief, aangemaakt, door, laatst) values (w, crypt(g, gen_salt('bf')), right(g, 4), true, now(), ba.persoon(w)->>'naam', null)
on conflict (winkel_id) do update set hash = excluded.hash, hint = excluded.hint, actief = true, aangemaakt = now(), door = excluded.door, laatst = null; return w::text || '.' || g; end $$;
drop function if exists ba.uitloggen(uuid);
create or replace function ba.uitloggen(w uuid, los boolean default false) returns void language sql security definer set search_path = ba, public as $$ delete from ba.sessies where uid = auth.uid() and winkel_id = w $$;
create or replace function ba.vergrendel(w uuid) returns void language sql security definer set search_path = ba, public as $$ select null::void $$;
revoke all on all functions in schema ba from public, anon;
grant execute on function ba.persoon(uuid), ba.is_lid(uuid), ba.is_lid_t(text), ba.is_beheerder(uuid), ba.mag(uuid, text), ba.mijn_winkels(), ba.push_abo(uuid, text, jsonb, text, jsonb), ba.uitloggen(uuid, boolean), ba.vergrendel(uuid), ba.nieuwe_uploadsleutel(uuid, text), ba.uploadsleutel_status(uuid), ba.trek_uploadsleutel_in(uuid) to authenticated;
grant execute on all functions in schema ba to service_role;
