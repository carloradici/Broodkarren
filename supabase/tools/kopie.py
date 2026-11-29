# Eén database, stap 5: Bestellen-gegevens van het oude project (Besteladvies) naar schema ba in de Winkelapp-database.
# Herhaalbaar (upsert per primaire sleutel). Draait in .github/workflows/db-kopie.yml; tokens TB (oud) en TW (nieuw). Print alleen aantallen.
import json, os, sys, urllib.request
OUD, NIEUW = 'qgrexmttlceegavnkmkx', 'dmvutkvpnoeenybznskz'
TAB = 'acties activiteit agenda assortiment bestellingen boeken dagverkoop derving eigen_artikelen inkoop inout instellingen kassa kw_acties leeg levercheck notities overdracht prijs_ok schap_min schap_ok tafel_indeling tafels upload_log voorkeuren voorraad push_log'.split()
def q(p, sql):
    t = os.environ['TB' if p == OUD else 'TW']
    r = urllib.request.Request(f'https://api.supabase.com/v1/projects/{p}/database/query', json.dumps({'query': sql}).encode(), {'Authorization': 'Bearer ' + t, 'Content-Type': 'application/json'})
    try: return json.loads(urllib.request.urlopen(r, timeout=300).read() or b'[]')
    except urllib.error.HTTPError as e: sys.exit(f'::error::{p}: {e.code} {e.read()[:300]}')
ow = q(OUD, "select id, naam, plaats from public.winkels")
if len(ow) != 1: sys.exit('::error::oud project heeft niet precies één winkel')
pl = (ow[0]['plaats'] or ow[0]['naam'] or '').replace("'", "")
nw = q(NIEUW, f"select id from public.winkels where naam ilike '%{pl}%' or plaats ilike '%{pl}%'")
if len(nw) != 1: sys.exit(f'::error::nieuwe winkel niet eenduidig gevonden ({len(nw)})')
OW, NW = ow[0]['id'], nw[0]['id']
oud_mw = {m['id']: m for m in q(OUD, "select id, naam, email from public.medewerkers")}
nieuw_mw = q(NIEUW, f"select id, naam, rol from ba.medewerkers where winkel_id = '{NW}'")
naam_id = {(m['naam'] or '').strip().lower(): m['id'] for m in nieuw_mw}
admin = next((m['id'] for m in nieuw_mw if m['rol'] == 'beheerder'), None)
def wie(w):
    if w and w.startswith('mw:') and w[3:] in oud_mw: return 'mw:' + naam_id.get((oud_mw[w[3:]]['naam'] or '').strip().lower(), w[3:])
    if w and w.startswith('mail:') and admin: return 'mw:' + admin
    return w
if os.environ.get('TABELLEN'): TAB = [t for t in TAB if t in os.environ['TABELLEN'].split()]
for t in TAB:
    cols = [r['c'] for r in q(NIEUW, f"select column_name c from information_schema.columns where table_schema = 'ba' and table_name = '{t}' order by ordinal_position")]
    pk = [r['c'] for r in q(NIEUW, f"select a.attname c from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = 'ba.{t}'::regclass and i.indisprimary")]
    upd = ', '.join(f'"{c}" = excluded."{c}"' for c in cols if c not in pk) or None
    n, k, stap = 0, 0, 2 if t == 'dagverkoop' else 300
    while True:
        rows = q(OUD, f"select coalesce(json_agg(x), '[]') j from (select * from public.\"{t}\" order by {', '.join(pk)} limit {stap} offset {k}) x")[0]['j']
        if not rows: break
        for r in rows:
            if 'winkel_id' in r and r['winkel_id'] == OW: r['winkel_id'] = NW
            if t == 'voorkeuren': r['wie'] = wie(r.get('wie'))
        js = json.dumps(rows)
        if '$kopie$' in js: sys.exit('::error::onverwachte tekst in gegevens')
        lijst = ', '.join(f'"{c}"' for c in cols)
        q(NIEUW, f"insert into ba.\"{t}\" ({lijst}) select {lijst} from json_populate_recordset(null::ba.\"{t}\", $kopie${js}$kopie$::json) on conflict ({', '.join(pk)}) do " + (f"update set {upd}" if upd else "nothing"))
        n += len(rows); k += stap
    o = q(OUD, f"select count(*) n from public.\"{t}\"")[0]['n']; m = q(NIEUW, f"select count(*) n from ba.\"{t}\"")[0]['n']
    print(f"{t}: oud {o} · gekopieerd {n} · nieuw {m}" + ('' if m >= o else '  ⚠️'))
for t in ['activiteit', 'upload_log']: q(NIEUW, f"select setval(pg_get_serial_sequence('ba.{t}', 'id'), coalesce((select max(id) from ba.{t}), 1))")
print('::notice::kopie klaar')
