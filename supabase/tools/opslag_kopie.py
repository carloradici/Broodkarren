# Eén database, laatste stap: bestanden (pdfs, retour) van het oude Besteladvies-project naar de Winkelapp. Herhaalbaar, overschrijft niets. Print alleen aantallen.
import json, os, re, sys, urllib.request, urllib.parse
OUD, NIEUW = 'qgrexmttlceegavnkmkx', 'dmvutkvpnoeenybznskz'
def req(u, d=None, h={}, m=None):
    r = urllib.request.Request(u, d, h, method=m)
    try: x = urllib.request.urlopen(r, timeout=120); return x.status, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
def sleutel(p, t):
    c, b = req(f'https://api.supabase.com/v1/projects/{p}/api-keys?reveal=true', h={'Authorization': 'Bearer ' + t})
    k = next((k['api_key'] for k in json.loads(b) if k.get('name') == 'service_role' or k.get('type') == 'secret'), None) if c == 200 else None
    if not k: sys.exit(f'::error::geen sleutel ({c})')
    return k
def q(p, t, sql):
    c, b = req(f'https://api.supabase.com/v1/projects/{p}/database/query', json.dumps({'query': sql}).encode(), {'Authorization': 'Bearer ' + t, 'Content-Type': 'application/json'})
    if c >= 300: sys.exit(f'::error::{p} {c}')
    return json.loads(b or b'[]')
TB, TW = os.environ['TB'], os.environ['TW']; KO, KN = sleutel(OUD, TB), sleutel(NIEUW, TW)
ow = q(OUD, TB, "select id, naam, plaats from public.winkels"); pl = (ow[0]['plaats'] or ow[0]['naam'] or '').replace("'", '')
nw = q(NIEUW, TW, f"select id from public.winkels where naam ilike '%{pl}%' or plaats ilike '%{pl}%'")
if len(ow) != 1 or len(nw) != 1: sys.exit('::error::winkel niet eenduidig')
OW, NW = ow[0]['id'], nw[0]['id']
oud = q(OUD, TB, "select bucket_id b, name n, metadata->>'mimetype' m from storage.objects where bucket_id in ('pdfs','retour') order by 1,2")
er = {(r['b'], r['n']) for r in q(NIEUW, TW, "select bucket_id b, name n from storage.objects where bucket_id in ('pdfs','retour')")}
tel = {'gekopieerd': 0, 'stond er al': 0, 'mislukt': 0}
for o in oud:
    rest = o['n'].split('/', 1)[1] if o['n'].startswith(OW + '/') else o['n']
    if o['b'] == 'pdfs': doel = NW + '/' + rest
    else:
        nr = re.search(r'(\d{6,})', rest); doel = f'bon-{nr.group(1)}.jpg' if nr and rest.lower().endswith(('.jpg', '.jpeg')) else 'ba-oud/' + rest
        if (o['b'], doel) in er and not doel.startswith('ba-oud/'): tel['stond er al'] += 1; continue
    if (o['b'], doel) in er: tel['stond er al'] += 1; continue
    c, data = req(f'https://{OUD}.supabase.co/storage/v1/object/{o["b"]}/' + urllib.parse.quote(o['n']), h={'Authorization': 'Bearer ' + KO, 'apikey': KO})
    if c != 200: tel['mislukt'] += 1; continue
    c, _ = req(f'https://{NIEUW}.supabase.co/storage/v1/object/{o["b"]}/' + urllib.parse.quote(doel), data, {'Authorization': 'Bearer ' + KN, 'apikey': KN, 'Content-Type': o['m'] or 'application/octet-stream', 'x-upsert': 'false'}, 'POST')
    tel['gekopieerd' if c < 300 else 'mislukt'] += 1; er.add((o['b'], doel))
print(f"oud: {len(oud)} bestanden ·", ' · '.join(f'{k} {v}' for k, v in tel.items()))
if tel['mislukt']: sys.exit('::error::niet alles gekopieerd')
