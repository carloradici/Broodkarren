# 11.00: Versunie-facturen uit facturen@coopvogelenzang.nl in de afgeschermde opslag 'retour' zetten (vu/<factuurnr>.pdf + vu/lijst.json).
# Mailbox alleen in leesmodus (EXAMINE + BODY.PEEK): er wordt niets verplaatst, gewist of als gelezen gemarkeerd. Ook doorgestuurde mails als bijlage.
# Het logboek is openbaar: alleen aantallen, nooit namen, nummers of inhoud.
import email, email.utils, hashlib, imaplib, io, json, os, re, sys, urllib.request
from pypdf import PdfReader
REF = 'dmvutkvpnoeenybznskz'; SB = f'https://{REF}.supabase.co'; MAP = 'vu/'

def http(url, data=None, h={}, m=None):
    r = urllib.request.Request(url, data=data, headers=h, method=m)
    try:
        with urllib.request.urlopen(r, timeout=60) as x: return x.status, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()

c, b = http(f'https://api.supabase.com/v1/projects/{REF}/api-keys?reveal=true', h={'Authorization': 'Bearer ' + os.environ['T']})
if c != 200: sys.exit(f'::error::sleutel ophalen mislukt ({c})')
K = next((k['api_key'] for k in json.loads(b) if k.get('name') == 'service_role' or k.get('type') == 'secret'), None)
if not K: sys.exit('::error::geen serversleutel')
print('::add-mask::' + K)
H = {'Authorization': 'Bearer ' + K, 'apikey': K}
def haal(p):
    c, b = http(f'{SB}/storage/v1/object/authenticated/retour/{p}', h=H)
    if c == 200: return b
    if c in (400, 404): return None
    sys.exit(f'::error::opslag lezen mislukt ({c})')
def zet(p, b, t):
    c, _ = http(f'{SB}/storage/v1/object/retour/{p}', b, {**H, 'Content-Type': t, 'x-upsert': 'true'}, 'POST')
    if c >= 300: sys.exit(f'::error::opslaan mislukt ({c})')

# de opslag 'retour' kreeg eerst alleen foto's: pdf en json erbij toestaan (blijft privé, regels blijven gelijk)
c, b = http(f'{SB}/storage/v1/bucket/retour', h=H)
if c != 200: sys.exit(f'::error::opslag retour niet gevonden ({c})')
B = json.loads(b); mt = B.get('allowed_mime_types') or []
if mt and not {'application/pdf', 'application/json'} <= set(mt):
    c, _ = http(f'{SB}/storage/v1/bucket/retour', json.dumps({'public': False, 'file_size_limit': B.get('file_size_limit'), 'allowed_mime_types': sorted(set(mt) | {'application/pdf', 'application/json'})}).encode(), {**H, 'Content-Type': 'application/json'}, 'PUT')
    if c >= 300: sys.exit(f'::error::opslag aanpassen mislukt ({c})')
L = json.loads(haal(MAP + 'lijst.json') or b'{}'); L.setdefault('f', [])
if 'o' not in L: L['o'] = []; L['u'] = 0   # 11.03: één keer alles opnieuw langs voor niet-gelezen pdf's (facturen worden niet dubbel opgeslagen)
M = imaplib.IMAP4_SSL('imap.strato.de', 993); M.login('facturen@coopvogelenzang.nl', os.environ['WW'])
M.select('INBOX', readonly=True)
uv = M.response('UIDVALIDITY')[1][0].decode()
if L.get('uv') != uv: L['uv'], L['u'] = uv, 0
_, d = M.uid('search', None, f"UID {int(L['u']) + 1}:*")
uids = [int(x) for x in d[0].split() if int(x) > int(L['u'])]
nieuw = mails = leeg = 0
for u in uids:
    _, x = M.uid('fetch', str(u), '(BODY.PEEK[])')
    raw = next((p[1] for p in x if isinstance(p, tuple)), None)
    if not raw: continue
    mails += 1
    msg = email.message_from_bytes(raw)
    for part in msg.walk():
        n = (part.get_filename() or '').lower()
        if part.get_content_type() != 'application/pdf' and not n.endswith('.pdf'): continue
        pdf = part.get_payload(decode=True)
        if not pdf or not pdf.startswith(b'%PDF'): continue
        try: t = ''.join((pg.extract_text() or '') for pg in PdfReader(io.BytesIO(pdf)).pages[:2])
        except Exception: t = ''
        m = re.search(r'(?:Factuur|Credit ?nota)\s*(?:nummer|nr\.?)\s*:?\s*(\d{5,12})', t, re.I)
        if not m or 'versunie' not in t.lower():   # 11.03: niet leesbaar (bv. een scan): afgeschermd bewaren, de app laat hem zien
            leeg += 1; h = hashlib.sha1(pdf).hexdigest()[:12]
            if len(pdf) < 15e6 and not any(x['h'] == h for x in L['o']):
                zet(f'{MAP}onb/{h}.pdf', pdf, 'application/pdf'); d = email.utils.parsedate_to_datetime(msg['Date']) if msg['Date'] else None
                L['o'].append({'h': h, 'd': d.strftime('%Y-%m-%d') if d else ''})
            continue
        if m.group(1) in L['f']: continue
        zet(f'{MAP}{m.group(1)}.pdf', pdf, 'application/pdf'); L['f'].append(m.group(1)); nieuw += 1
    L['u'] = u
M.logout()
zet(MAP + 'lijst.json', json.dumps(L).encode(), 'application/json')
print(f'::notice::{mails} nieuwe mails bekeken, {nieuw} facturen opgeslagen, {leeg} pdf\'s zonder Versunie-factuurnummer, {len(L["f"])} in totaal')
