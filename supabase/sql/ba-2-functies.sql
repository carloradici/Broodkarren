create or replace function ba.persoon(w uuid) returns jsonb language sql stable security definer set search_path = ba, public as $$
select g from ba.sessies s join public.app_data a on a.winkel = s.winkel_id and a.sleutel = 'beheer:gebruikers', jsonb_array_elements(coalesce(a.waarde->'lijst', '[]')) g
where s.uid = auth.uid() and s.winkel_id = w and s.tot > now() and g->>'id' = s.persoon and (g->>'rol' = 'admin' or coalesce(g->>'actief', '') <> 'false') and public.mag_winkel(w) limit 1 $$;
create or replace function ba.is_lid(w uuid) returns boolean language sql stable security definer set search_path = ba, public as $$ select ba.persoon(w) is not null $$;
create or replace function ba.is_lid_t(t text) returns boolean language sql stable security definer set search_path = ba, public as $$ select case when t ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then ba.is_lid(t::uuid) else false end $$;
create or replace function ba.is_beheerder(w uuid) returns boolean language sql stable security definer set search_path = ba, public as $$ select coalesce(ba.persoon(w)->>'rol' = 'admin', false) $$;
create or replace function ba.mag(w uuid, r text) returns boolean language sql stable security definer set search_path = ba, public as $$
select coalesce(p->>'rol' = 'admin' or p->'rechten'->>('ba_' || r) = 'true', false) from (select ba.persoon(w) p) x $$;
create or replace function ba.zet_wie() returns trigger language plpgsql security definer set search_path = ba, public as $$ begin new.wie := coalesce(ba.persoon(new.winkel_id)->>'naam', new.wie); return new; end $$;
create or replace function ba.zet_overdracht() returns trigger language plpgsql security definer set search_path = ba, public as $$
declare nm text := ba.persoon(new.winkel_id)->>'naam'; begin if tg_op = 'INSERT' then new.wie := coalesce(nm, new.wie); elsif new.klaar is distinct from old.klaar then new.klaar_door := coalesce(nm, new.klaar_door); end if; return new; end $$;
create or replace function ba.zet_rol() returns trigger language plpgsql security definer set search_path = ba, public as $$ begin new.rol := case when ba.mag(new.winkel_id, 'upload') then 'beheer' else 'medewerker' end; return new; end $$;
create or replace function ba.push_abo(w uuid, ep text, sub jsonb, uit jsonb) returns boolean language plpgsql security definer set search_path = ba, public as $$
declare p jsonb := ba.persoon(w); begin
if p is null or sub->>'endpoint' is distinct from ep or (ep !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' and ep !~ '^wa:[A-Za-z0-9_-]{1,64}:[A-Za-z0-9_-]{1,64}$') then return false; end if;
delete from push_abos where endpoint = ep; insert into push_abos (endpoint, winkel_id, sub, wie, uit, uid) values (ep, w, sub, 'p:' || (p->>'id'), coalesce(uit, '[]'), auth.uid()); return true; end $$;
create or replace function ba.uitloggen(w uuid) returns void language sql security definer set search_path = ba, public as $$ delete from ba.sessies where uid = auth.uid() and winkel_id = w $$;
create or replace function ba.sessie_maak(d uuid, w uuid, p text) returns void language sql security definer set search_path = ba, public as $$
insert into ba.sessies (uid, winkel_id, persoon, tot) values (d, w, p, now() + interval '12 hours') on conflict (uid, winkel_id) do update set persoon = excluded.persoon, tot = excluded.tot $$;
create or replace function ba.nieuwe_uploadsleutel(w uuid) returns text language plpgsql security definer set search_path = ba, public, extensions as $$
declare g text := encode(gen_random_bytes(24), 'hex'); begin if not ba.mag(w, 'upload') then raise exception 'geen recht'; end if;
insert into upload_sleutels (winkel_id, hash, hint, actief, aangemaakt, door, laatst) values (w, crypt(g, gen_salt('bf')), right(g, 4), true, now(), ba.persoon(w)->>'naam', null)
on conflict (winkel_id) do update set hash = excluded.hash, hint = excluded.hint, actief = true, aangemaakt = now(), door = excluded.door, laatst = null; return w::text || '.' || g; end $$;
create or replace function ba.check_uploadsleutel(w uuid, sleutel text) returns boolean language sql stable security definer set search_path = ba, public, extensions as $$
select coalesce((select actief and split_part(sleutel, '.', 1) = w::text and length(split_part(sleutel, '.', 2)) = 48 and hash = crypt(split_part(sleutel, '.', 2), hash) from upload_sleutels where winkel_id = w), false) $$;
create or replace function ba.uploadsleutel_status(w uuid) returns jsonb language sql stable security definer set search_path = ba, public as $$
select case when ba.mag(w, 'upload') then (select jsonb_build_object('actief', actief, 'hint', hint, 'aangemaakt', aangemaakt, 'door', door, 'laatst', laatst) from upload_sleutels where winkel_id = w) end $$;
create or replace function ba.trek_uploadsleutel_in(w uuid) returns void language plpgsql security definer set search_path = ba, public as $$
begin if not ba.mag(w, 'upload') then raise exception 'geen recht'; end if; update upload_sleutels set actief = false where winkel_id = w; end $$;
revoke all on all functions in schema ba from public, anon;
grant execute on function ba.persoon(uuid), ba.is_lid(uuid), ba.is_lid_t(text), ba.is_beheerder(uuid), ba.mag(uuid, text), ba.push_abo(uuid, text, jsonb, jsonb), ba.uitloggen(uuid), ba.nieuwe_uploadsleutel(uuid), ba.uploadsleutel_status(uuid), ba.trek_uploadsleutel_in(uuid) to authenticated;
grant execute on all functions in schema ba to service_role;
