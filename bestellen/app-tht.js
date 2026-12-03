/* ---------- 11.17: THT-controle (zoals Beep): per barcode de eerstvolgende THT, minimum dagen per categorie ---------- */
function thtAan() { try { return !INAPP || !parent.waHeeft || parent.waHeeft('tht'); } catch (e) { return true; } }
function thtMag() { return thtAan() && (isBeheer() || mag('tht')); }
const thtD = d => d ? Math.round((C.date(d) - C.date(C.today())) / 864e5) : null;
const THT_STD = { 'Baby': 30, 'Vers': 1, 'Bakproducten': 30, 'Bier': 30, 'Boter': 14, 'Brood': 14, 'Brood beleg': 30, 'Chips': 10, 'Chocolade': 30, 'Concerven': 30, 'Crackers en toast': 14, 'Diepvries': 30, 'Dierenvoeding': 30, 'Frisdrank': 14, 'Houdbare melk': 30, 'Kaas': 7, 'Koek': 7, 'Koffie': 30, 'Koffie toebehoren': 30, 'Kruiden': 60, 'Maaltijdmixen': 30, 'Medicijnen': 30, 'Nootjes': 14, 'Olie en azijn': 30, 'Ontbijtkoek': 7, 'Ontbijtgranen en muslie': 30, 'Pasta en noedels': 30, 'Premix': 30, 'Rijst': 60, 'Safe (Surinaams)': 30, 'Sappen en siropen': 30, 'Sauzen': 30, 'Snoep': 30, 'Soepen': 30, 'Sportvoeding': 30, 'Tortilla en taco': 30, 'Thee': 30, 'Uit assortiment': 30, 'Water': 30, 'Worsten': 14 }; // minimum dagen uit Beep (3-12-2026)
const thtMin = c => { const v = (S.thtCat[c] || {}).dagen; return v === undefined || v === null || v === '' ? (THT_STD[c] ?? 7) : +v; };
const thtFmt = d => { const x = C.date(d); return `${x.getDate()}-${x.getMonth() + 1}-${x.getFullYear()}`; };
function thtSt(r) { if (r.uit) return ''; if (!r.tht) return 'leeg'; const d = thtD(r.tht); return d < 0 ? 'over' : d <= thtMin(r.cat) ? (r.af ? 'af' : 'nu') : 'ok'; }
const thtAlle = () => Object.values(S.tht || {}).filter(r => !r.uit);
function thtTel() { const t = { over: 0, nu: 0, leeg: 0, af: 0 }; for (const r of thtAlle()) { const s = thtSt(r); if (s in t) t[s]++; } return t; }
const thtCats = () => [...new Set(Object.keys(S.thtCat || {}).concat(thtAlle().map(r => r.cat || 'Overig')))].sort((a, b) => a.localeCompare(b, 'nl'));
const THT_MND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
function thtVak(r) { const x = r.tht && C.date(r.tht), k = `${r.ean}:${r.foto || 'off'}`, u = thtU.get(k); return `<span class="thtv">${x ? `<b>${x.getDate()}</b>${THT_MND[x.getMonth()]}` : '?'}<img alt="" data-tf="${esc(k)}"${u ? ` src="${esc(u)}" class="ok"` : ''}>${r.af ? '<i class="thtaf">🏷️</i>' : ''}</span>`; }
function thtRij(r) { const s = thtSt(r), d = thtD(r.tht), x = r.tht && C.date(r.tht); return `<button class="thtrij ${s}" data-te="${esc(r.ean)}">${thtVak(r)}<span class="thtt"><span class="thtk"><span class="thtdt">${x ? `${x.getDate()} ${THT_MND[x.getMonth()]} ${x.getFullYear()} · ${d < 0 ? -d + ' d over' : d === 0 ? 'vandaag' : 'nog ' + d + ' d'}` : 'nog geen datum'}${r.af ? ' · 🏷️ afgeprijsd op ' + C.date(r.af).getDate() + ' ' + THT_MND[C.date(r.af).getMonth()] : ''}</span><span class="thtcat">${esc(r.cat || '')}</span></span><b>${esc(r.naam || r.ean)}</b><small>${esc(r.ean)}</small></span>${['over', 'nu', 'af'].includes(s) ? `<span class="thtvk${r.af ? ' aan' : ''}" role="checkbox" aria-checked="${!!r.af}" aria-label="Afgeprijsd">✓</span>` : ''}</button>`; }
function thtAfZet(ean) { const r = S.tht[ean]; if (!r) return; const af = r.af ? null : C.today(); write('tht', [Object.assign({}, r, { af })]); log('tht', `THT ${r.naam || ean}: ${af ? 'afgeprijsd' : 'niet meer afgeprijsd'}`); toast(af ? '🏷️ Afgeprijsd' : 'Afgeprijsd uit'); render(); }
async function thtFotoUrl(ean, v) { const k = `thtf:${ean}:${v}`; let b = await iget(k); if (!b && !DEMO) { try { const r = await fetch(`${SB_URL}/storage/v1/object/authenticated/pdfs/${W}/tht/${ean}.jpg?v=${v}`, { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + await token() } }); if (r.ok) { b = await r.blob(); iset(k, b); } } catch (e) { } } return b ? URL.createObjectURL(b) : null; }
/* 11.21/11.22: geen eigen foto = productfoto van Open Food Facts (alleen de barcode gaat naar buiten); één keer downloaden en op het toestel bewaren */
const thtU = new Map(), thtP = new Map(), thtRij0 = []; let thtRust = 0, thtBezig = 0;
const thtWacht = fn => new Promise(ok => { const go = async () => { thtBezig++; try { ok(await fn()); } catch (e) { ok(null); } finally { thtBezig--; const n = thtRij0.shift(); n && n(); } }; thtBezig < 4 ? go() : thtRij0.push(go); });
async function thtOffHaal(ean) { const k = 'thtoff:' + ean, c = await iget(k); if (c && c.b) return URL.createObjectURL(c.b); if (c && !c.u && Date.now() - c.t < 30 * 864e5) return null;
  let u = c && c.u; if (!u) { if (Date.now() < thtRust) return null; const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=image_front_small_url`); if (r.status === 429) { thtRust = Date.now() + 6e4; return null; } if (!r.ok && r.status !== 404) return null; u = ((await r.json()).product || {}).image_front_small_url || ''; if (!/^https:\/\/images\.openfoodfacts\.org\//.test(u)) { iset(k, { u: '', t: Date.now() }); return null; } }
  try { const f = await fetch(u); if (!f.ok) throw 0; const b = await f.blob(); if (!/^image\//.test(b.type)) throw 0; await iset(k, { u, b, t: Date.now() }); return URL.createObjectURL(b); } catch (e) { iset(k, { u, t: Date.now() }); return u; } }
function thtOff(ean) { if (!/^\d{8,14}$/.test(ean) || DEMO) return Promise.resolve(null); if (!thtP.has(ean)) thtP.set(ean, thtWacht(() => thtOffHaal(ean)).then(u => { if (!u) thtP.delete(ean); return u; })); return thtP.get(ean); }
let thtObs = null;
function thtFotos(el) { thtObs && thtObs.disconnect(); thtObs = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; const i = e.target; thtObs.unobserve(i); const k = i.dataset.tf, [ean, v] = k.split(':'); (v === 'off' ? thtOff(ean) : thtFotoUrl(ean, v)).then(u => { if (u) { thtU.set(k, u); i.src = u; i.classList.add('ok'); } }); }), { rootMargin: '300px' }); el.querySelectorAll('img[data-tf]:not(.ok)').forEach(i => thtObs.observe(i)); }
function thtVerklein(f) { return new Promise((ok, nee) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const m = 360, s = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : nee(new Error('foto')), 'image/jpeg', .72); }; im.onerror = () => nee(new Error('Foto niet te lezen')); im.src = u; }); }
async function thtFoto(r, f) {
  try { const b = await thtVerklein(f), v = Date.now(); await iset(`thtf:${r.ean}:${v}`, b);
    if (!DEMO) { const x = await fetch(`${SB_URL}/storage/v1/object/pdfs/${W}/tht/${r.ean}.jpg`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + await token(), 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: b }); if (!x.ok) throw new Error('uploaden lukt niet (' + x.status + ')'); }
    write('tht', [Object.assign({}, r, { foto: v })]); toast('Foto opgeslagen'); return v;
  } catch (e) { toast('Foto: ' + e.message, 4000); return null; }
}
function thtLijst() { const q = (ui.thtQ || '').toLowerCase(), l = thtAlle().filter(r => (!ui.thtC || (r.cat || 'Overig') === ui.thtC) && (!q || (r.naam || '').toLowerCase().includes(q) || r.ean.includes(q))).sort((a, b) => (a.tht || '9') < (b.tht || '9') ? -1 : (a.tht || '9') > (b.tht || '9') ? 1 : 0); return `<p class="small">${l.length} artikelen${l.length > 200 ? ', de eerste 200' : ''}</p><div class="list">${l.slice(0, 200).map(thtRij).join('')}</div>`; }
function thtRijen(el) { el.querySelectorAll('[data-te]').forEach(b => b.onclick = e => e.target.closest('.thtvk') ? thtAfZet(b.dataset.te) : thtSheet(b.dataset.te)); thtFotos(el); }
function renderTht() {
  const v = $('#view'), f = ui.thtF || 'nu', t = thtTel(), sorteer = l => l.sort((a, b) => (a.tht || '9') < (b.tht || '9') ? -1 : (a.tht || '9') > (b.tht || '9') ? 1 : 0);
  let h = `<div class="blk"><button class="btn" id="thScan" style="width:100%">📷 Scan een artikel</button><div class="segment licht" style="margin-top:10px"><button data-tf="nu" class="${f === 'nu' ? 'aan' : ''}">Actie${t.over + t.nu + t.leeg ? ' (' + (t.over + t.nu + t.leeg) + ')' : ''}</button><button data-tf="cat" class="${f === 'cat' ? 'aan' : ''}">Categorieën</button><button data-tf="alles" class="${f === 'alles' ? 'aan' : ''}">Alles</button></div></div>`;
  if (f === 'nu') {
    const g = { over: [], nu: [], leeg: [], af: [] }; for (const r of thtAlle()) { const s = thtSt(r); if (g[s]) g[s].push(r); }
    const blok = (k, kop, uit) => g[k].length ? `<div class="blk"><h2>${kop} (${g[k].length})</h2>${uit ? `<p class="small">${uit}</p>` : ''}<div class="list">${sorteer(g[k]).map(thtRij).join('')}</div></div>` : '';
    h += blok('over', '⛔ Over de datum', 'Haal weg uit het schap en tik op het artikel.') + blok('nu', '⚠️ Afprijzen of weghalen', 'Binnen het minimum aantal dagen van de categorie.') + blok('leeg', '❔ Nieuwe datum invullen', 'Scan het artikel en vul de THT van het schap in.') + blok('af', '🏷️ Afgeprijsd', '') + (g.over.length + g.nu.length + g.leeg.length + g.af.length ? '' : `<div class="blk"><p class="small">Niets over de datum of binnen de termijn. 👍${thtAlle().length ? '' : '<br>Nog geen artikelen: scan een artikel' + (isBeheer() ? ' of importeer de Beep-export bij Categorieën.' : '.')}</p></div>`);
  } else if (f === 'cat') {
    const n = {}; for (const r of thtAlle()) { const c = r.cat || 'Overig', x = n[c] = n[c] || { n: 0, a: 0 }; x.n++; if (['over', 'nu', 'leeg'].includes(thtSt(r))) x.a++; }
    const ronde = c => { const k = S.thtCat[c] || {}; return k.gc ? `gecontroleerd ${C.fmtDag(k.gc)}${k.door ? ' · ' + esc(k.door) : ''}` : 'nog niet gecontroleerd'; };
    const oud = c => { const k = S.thtCat[c] || {}; return k.gc || ''; };
    h += `<div class="blk"><h2>Categorieën</h2><p class="small">Bovenaan de categorie die het langst niet is gecontroleerd. Het getal is het minimum aantal dagen vóór de THT${isBeheer() || mag('instellingen') ? ' (tik om aan te passen)' : ''}.</p><div class="list">${thtCats().sort((a, b) => oud(a) < oud(b) ? -1 : oud(a) > oud(b) ? 1 : a.localeCompare(b, 'nl')).map(c => { const x = n[c] || { n: 0, a: 0 }; return `<div class="belrij thtcat2"><span class="ic"><button class="btn sm sec" data-tm="${esc(c)}">${thtMin(c)} d</button></span><button class="thtcn" data-tc="${esc(c)}"><b>${esc(c)}</b><small>${x.n} artikelen${x.a ? ' · <b class="rood">' + x.a + ' actie</b>' : ''} · ${ronde(c)}</small></button><button class="btn sm" data-tg="${esc(c)}">✓</button></div>`; }).join('')}</div></div>`;
    if (isBeheer()) h += `<div class="blk"><h2>Importeren uit Beep</h2><p class="small">Kies de Excel-export van Beep. Bestaande barcodes krijgen de datum, naam en categorie uit het bestand; de rest blijft staan.</p><label class="btn sec" style="display:block;text-align:center">📥 Beep-export kiezen<input type="file" id="thImp" accept=".xlsx,.xls" class="hide"></label></div>`;
  } else {
    h += `<div class="blk"><input type="search" id="thQ" placeholder="Zoek op naam of barcode" value="${esc(ui.thtQ || '')}" style="width:100%">${ui.thtC ? `<div class="chips2" style="margin-top:8px"><button type="button" class="aan" id="thCx">${esc(ui.thtC)} ✕</button></div>` : ''}<div id="thL">${thtLijst()}</div></div>`;
  }
  v.innerHTML = h; thtRijen(v);
  $('#thScan').onclick = () => scanStart(null, null, thtSheet);
  v.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { ui.thtF = b.dataset.tf; render(); });
  v.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => { ui.thtC = b.dataset.tc; ui.thtF = 'alles'; ui.thtQ = ''; render(); });
  v.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { const c = b.dataset.tg; write('tht_cat', [{ naam: c, dagen: thtMin(c), gc: C.today(), door: mijnNaam() }]); log('tht', `THT ${c} gecontroleerd`); toast(c + ' gecontroleerd'); render(); });
  v.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { if (!(isBeheer() || mag('instellingen'))) return toast('Alleen de beheerder past dit aan'); const c = b.dataset.tm, n = prompt(`Minimum aantal dagen vóór de THT voor ${c}`, thtMin(c)); if (n === null || !/^\d{1,3}$/.test(n.trim())) return; write('tht_cat', [Object.assign({}, S.thtCat[c] || {}, { naam: c, dagen: +n })]); render(); });
  const qi = $('#thQ'); if (qi) qi.oninput = () => { ui.thtQ = qi.value; const L = $('#thL'); L.innerHTML = thtLijst(); thtRijen(L); };
  const cx = $('#thCx'); if (cx) cx.onclick = () => { ui.thtC = ''; render(); };
  const im = $('#thImp'); if (im) im.onchange = () => im.files[0] && thtImport(im.files[0]);
}
function thtSheet(ean) {
  ean = String(ean || '').replace(/\D/g, ''); if (!ean) return;
  const r = S.tht[ean], a = vindCode(ean), nieuw = !r, eind = []; for (let i = 0; i < 8; i++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + i + 1, 0); eind.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); }
  const cats = thtCats(), cat = (r && r.cat) || ui.thtC || '';
  const ov = sheet(`${r ? `<label class="thtfoto${r.foto ? '' : ' leeg'}">${r.foto ? `<img alt="" data-tf="${esc(ean)}:${r.foto}">` : '<span>📷 Nog geen foto<br><small>Tik om een foto te maken</small></span>'}<input type="file" accept="image/*" capture="environment" id="thF" class="hide"></label>` : ''}<h2 style="margin:0">${nieuw ? 'Nieuw artikel' : esc(r.naam || ean)}</h2><p class="small">Barcode ${esc(ean)}${r && r.tht ? ' · nu THT ' + thtFmt(r.tht) : ''}${a ? ' · ' + esc(a.naam) : ''}</p><div class="form">
  ${nieuw ? `<label class="small">Naam</label><input type="text" id="thN" value="${esc(a ? a.naam : '')}" placeholder="Bijv. Remia hot saté saus">` : ''}
  <label class="small">Categorie</label><select id="thC">${cats.map(c => `<option${c === cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="*"${cats.length ? '' : ' selected'}>+ Nieuwe categorie</option></select><input type="text" id="thCn" placeholder="Naam nieuwe categorie" class="${cats.length ? 'hide' : ''}">
  <label class="small">Eerstvolgende THT in het schap</label><input type="date" id="thD" value="${r && r.tht && thtD(r.tht) >= 0 ? r.tht : ''}"><div class="chips2">${eind.map(d => `<button type="button" data-td="${d}">eind ${THT_MND[+d.slice(5, 7) - 1]}${d.slice(0, 4) !== C.today().slice(0, 4) ? ' ' + d.slice(2, 4) : ''}</button>`).join('')}</div>
  <button class="btn" id="thS">Opslaan</button>
  ${nieuw ? '' : `<label class="small">Weggehaald of afgeprijsd? Aantal${a ? '' : ' (niet gekoppeld aan het bestelboek: telt niet mee in derving)'}</label><input type="number" id="thA" inputmode="numeric" min="0" placeholder="Aantal (mag leeg)"><div class="row"><button class="btn sec" id="thW" style="flex:1">🗑️ Weg</button><button class="btn sec" id="thAf" style="flex:1">🏷️ Afgeprijsd</button></div><button class="btn sec" id="thU">Uit assortiment</button>`}
  <button class="btn sec" data-x>Annuleren</button></div>`);
  const $o = s => ov.querySelector(s), c = $o('#thC'); thtFotos(ov);
  const fi = $o('#thF'); if (fi) fi.onchange = async () => { if (!fi.files[0]) return; const v = await thtFoto(S.tht[ean], fi.files[0]); if (v) { const l = fi.parentNode; l.classList.remove('leeg'); l.querySelector('span')?.remove(); let i = l.querySelector('img'); if (!i) { i = document.createElement('img'); l.prepend(i); } (v === 'off' ? thtOff(ean) : thtFotoUrl(ean, v)).then(u => u && (i.src = u, i.classList.add('ok'))); render(); } };
  c.onchange = () => $o('#thCn').classList.toggle('hide', c.value !== '*');
  ov.querySelectorAll('[data-td]').forEach(b => b.onclick = () => { $o('#thD').value = b.dataset.td; ov.querySelectorAll('[data-td]').forEach(x => x.classList.toggle('aan', x === b)); });
  const basis = () => { const k = c.value === '*' ? $o('#thCn').value.replace(/[<>"'`]/g, '').trim() : c.value; if (!k) { toast('Kies of typ een categorie'); return null; } const n = nieuw ? $o('#thN').value.replace(/[<>"'`]/g, '').trim() : r.naam; if (!n) { toast('Typ de naam'); return null; } if (!S.thtCat[k]) write('tht_cat', [{ naam: k, dagen: THT_STD[k] ?? 7 }], true); return { ean, naam: n, cat: k, door: mijnNaam(), ts: new Date().toISOString(), uit: false }; };
  const klaar = (x, t) => { write('tht', [x]); log('tht', `THT ${x.naam}: ${t}`); ov.remove(); toast(t); render(); };
  $o('#thS').onclick = () => { const x = basis(); if (!x) return; const d = $o('#thD').value; if (!d) return toast('Vul de THT in'); if (thtD(d) < 0 && !confirm('Deze datum is al voorbij. Toch opslaan?')) return; klaar(Object.assign(x, { tht: d, af: null }), 'THT ' + thtFmt(d)); if (!S.tht[ean].foto) thtSheet(ean); };
  const derv = soort => { const n = C.num($o('#thA').value); if (a && n > 0 && a.bron && mag('tellen')) write('derving', [{ id: 'D' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), dag: C.today(), bron: a.bron, nr: a.nr, aantal: n, soort, door: mijnNaam() }], true); return n; };
  if (!nieuw) {
    $o('#thW').onclick = () => { const x = basis(); if (!x) return; const n = derv('weg'), d = $o('#thD').value; klaar(Object.assign(x, { tht: d && d !== r.tht ? d : null, af: null }), `${n > 0 ? n + ' weg' : 'Weggehaald'}${d && d !== r.tht ? ' · nieuwe THT ' + thtFmt(d) : ' · vul de nieuwe THT in'}`); };
    $o('#thAf').onclick = () => { const x = basis(); if (!x) return; const n = derv('af'); klaar(Object.assign(x, { tht: r.tht, af: C.today() }), `${n > 0 ? n + ' ' : ''}afgeprijsd`); };
    $o('#thU').onclick = () => { if (!confirm(`${r.naam} uit de THT-lijst halen?`)) return; klaar(Object.assign({}, r, { uit: true, door: mijnNaam(), ts: new Date().toISOString() }), 'Uit de lijst'); };
  }
}
async function thtImport(f) {
  try {
    const rows = await xlsxRijen(await f.arrayBuffer(), { type: 'array' }, { header: 1, raw: true, defval: null }), kop = (rows[0] || []).map(x => String(x || '').trim().toLowerCase());
    const k = n => kop.findIndex(x => n.includes(x)), iN = k(['name', 'naam']), iB = k(['barcode', 'ean']), iD = k(['expiration date', 'tht', 'houdbaar tot']), iC = k(['category', 'categorie']), iU = k(['added user', 'gebruiker']);
    if (iB < 0 || iD < 0) return toast('Dit lijkt geen Beep-export (kolom Barcode of Expiration Date ontbreekt)', 4500);
    const dag = v => { if (typeof v === 'number') return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10); const m = String(v || '').match(/(\d{4})-(\d\d)-(\d\d)|(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); return m ? (m[1] ? `${m[1]}-${m[2]}-${m[3]}` : `${m[6]}-${m[5].padStart(2, '0')}-${m[4].padStart(2, '0')}`) : null; };
    const sch = s => String(s || '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim(), uit = {}, ts = new Date().toISOString();
    for (const r of rows.slice(1)) { const ean = String(r[iB] ?? '').replace(/\D/g, ''), d = dag(r[iD]); if (!ean || !d) continue; const o = uit[ean]; if (o && o.tht <= d) continue; uit[ean] = { ean, naam: sch(r[iN]) || ean, cat: sch(r[iC]) || 'Overig', tht: d, af: null, uit: false, door: sch(r[iU]).replace(/@.*/, '') || 'Beep', ts }; }
    const l = Object.values(uit); if (!l.length) return toast('Geen regels met barcode en datum gevonden');
    const nieuweCat = [...new Set(l.map(x => x.cat))].filter(c => !S.thtCat[c]);
    if (!confirm(`${l.length} artikelen in ${new Set(l.map(x => x.cat)).size} categorieën importeren${nieuweCat.length ? ` (${nieuweCat.length} nieuwe categorieën, met de minimum dagen uit Beep)` : ''}?`)) return;
    if (nieuweCat.length) await write('tht_cat', nieuweCat.map(c => ({ naam: c, dagen: THT_STD[c] ?? 7 })), true);
    for (let i = 0; i < l.length; i += 500) await write('tht', l.slice(i, i + 500), true);
    log('tht', `Beep-export geïmporteerd: ${l.length} artikelen`); toast(`${l.length} artikelen geïmporteerd`, 3500); ui.thtF = 'nu'; render();
  } catch (e) { toast('Importeren lukt niet: ' + e.message, 5000); }
}
async function thtLaad() { if (!thtAan()) return; const [a, c] = await Promise.all([getAll(wq('tht?select=*')), rest(wq('tht_cat?select=*'))]); S.tht = {}; a.forEach(r => S.tht[r.ean] = r); S.thtCat = {}; c.forEach(r => S.thtCat[r.naam] = r); }
function thtLokaal(t, r) { if (t === 'tht') S.tht[r.ean] = Object.assign({}, S.tht[r.ean] || {}, r); else S.thtCat[r.naam] = Object.assign({}, S.thtCat[r.naam] || {}, r); }
