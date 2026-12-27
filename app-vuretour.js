/* 11.00: Retourbonnen Versunie, alleen beheerder (betalenMag). S.vu (prive:vu) = { bonnen, fact: { factuurnr: { d, cr, r: [[pakbon, datum, soort, aantal (RETOUR min), 1 = RETOUR]] } }, neg, klant }.
   Scans: toestel (IndexedDB rb, vuscan:<nr>) + privé-opslag retour/vubon-<nr>.jpg. Facturen: workflow vu-mail zet pdf's uit facturen@ in retour/vu/<nr>.pdf + vu/lijst.json; de app leest ze zelf uit.
   Het retourbonnummer staat niet op de factuur: een bon wordt gekoppeld aan een RETOUR-pakbon op datum + aantallen. Scherm: sub 'vuretour', inhoud in #vuView (renderVu, na render()). Hergebruikt de hulpstukken van app-retour.js. */
const VU_A = [['9951', 'Container Versunie', 90], ['9952', 'Plank container', 25], ['9978', 'Krat groot bruin', 10], ['9954', 'Krat zwart leeg', 3.6], ['9967', 'Krat zwart + 12 Weerribben', 12], ['9949', 'Pot glas Weerribben', 0.7], ['9881', 'CBL krat (alle maten)', 3.86],
  ['9977', 'AGF klapkrat groen/zwart', 3.86], ['9962', 'Krat AGF blauw klein', 0.9], ['9969', 'Krat champignon blauw', 0.45], ['9866', 'Diepvriesbox', 45], ['9889', 'Diepvriescontainer', 350], ['9887', 'Koelelementen', 50], ['9963', 'Europallet', 0], ['9897', 'Isolatiehoes rolcontainer', 0],
  /* 11.03: alleen op de nieuwe Versunie-bon (4e veld = 1) */ ['9982', 'Krat + 12 puntflessen', 6.6, 1], ['9960', 'Krat AGF blauw hoog/middel/laag', 3.86, 1], ['9869', 'Krat + 20 puntfles ½ ltr', 6.5, 1], ['9899', 'Patéschaal met handvat', 10, 1], ['9860', 'Lasagnaschaal', 30, 1], ['9861', 'Patéschaal zonder handvat', 12.5, 1]];
const VU_P = Object.fromEntries(VU_A.map(([k, , p]) => [k, p]));
/* omschrijving op de factuur → soort van de bon (HEEN heeft andere codes; alle CBL-maten en AGF groen/zwart tellen samen) */
const VU_R = [[/diepvries ?container/, '9889'], [/element/, '9887'], [/diepvriesbox/, '9866'], [/plank/, '9952'], [/container/, '9951'], [/bruin/, '9978'], [/weerribben.*krat|krat.*weerribben/, '9967'], [/pot glas/, '9949'], [/cbl/, '9881'], [/champignon/, '9969'], [/agf.*(klein|blauw)/, '9962'], [/agf|klapkrat/, '9977'], [/krat.*3,60|krat zwart leeg/, '9954'], [/europallet/, '9963'], [/isolatiehoes/, '9897']];
/* 11.01: emballage herkennen aan het nummer links (RETOUR = nummer van de bon, HEEN = eigen nummer); AGF groen/zwart heeft alleen art.nr 9990xx. Onbekend nummer → tekst (gemarkeerd), anders 'onbekend' */
const VU_C = { 9901: '9951', 9902: '9952', 9922: '9978', 9904: '9954', 9875: '9881', 9876: '9881', 9877: '9881', 9879: '9881', 9880: '9881', 9890: '9889', 9888: '9887' }, VU_RT = new Set(VU_A.map(([a]) => a));
const vuSoort = o => (VU_R.find(([r]) => r.test(String(o).toLowerCase())) || [])[1] || null;
let VU = null, vuRij = [], vuZk = [], vuBezig = null; const vuUi = {};
const vuOpen = () => sub === 'vuretour' && !!rb$('#vuView'), vuDat = x => x ? x.split('-').reverse().join('-') : 'zonder datum', vuFout = s => s.st === 'verschil' || s.st === 'mist';
const vuBewaar = () => { S.vu = VU; bewaar(); }, vuInh = n => VU_A.filter(([a]) => +(n || {})[a]).map(([a, t]) => `${+n[a]} × ${esc(t)}`).join(' · ') || 'leeg';
function vuLaad() { VU = isObj(S.vu) ? S.vu : (S.vu = {}); VU.bonnen = Array.isArray(VU.bonnen) ? VU.bonnen.filter(isObj) : []; if (!isObj(VU.fact)) VU.fact = {}; return VU; }
/* RETOUR-regels per pakbon (aantallen positief) */
function vuPakbon() { const P = {}; for (const [fnr, f] of Object.entries(VU.fact)) for (const [pb, d, a, n, rt] of (f && f.r) || []) if (rt) { const p = P[pb] = P[pb] || { pb, d, fnr, n: {} }; p.n[a] = (p.n[a] || 0) - n; } return P; }
function vuSaldo() { const s = {}; let d0 = ''; for (const f of Object.values(VU.fact)) for (const [, d, a, n] of (f && f.r) || []) { s[a] = (s[a] || 0) + (+n || 0); if (d && (!d0 || d < d0)) d0 = d; } return { s, d0 }; }
/* regels die niet aan het nummer herkend zijn: [pakbon, datum, tekst, aantal, soort of ''] */
const vuLet = () => Object.values(VU.fact).flatMap(f => ((f && f.r) || []).filter(r => r[5]).map(r => [r[0], r[1], r[5], r[3], r[2]]).concat(((f && f.onb) || []).map(r => [...r, ''])));
const vuW = n => VU_A.reduce((t, [a, , p]) => t + (+(n || {})[a] || 0) * p, 0);
function vuSt(b, P) { const n = b.n || {}; if (!VU_A.some(([a]) => +n[a])) return { st: 'leeg', v: 0 }; const p = b.pb && P[b.pb];
  if (p) { const dif = VU_A.filter(([a]) => (+n[a] || 0) !== (p.n[a] || 0)).map(([a, t, pr]) => [t, +n[a] || 0, p.n[a] || 0, pr]); return { st: dif.length ? 'verschil' : 'ok', v: Math.round(dif.reduce((t, [, x, y, pr]) => t + (x - y) * pr, 0) * 100) / 100, dif, p }; }
  const max = Object.values(P).reduce((m, x) => x.d > m ? x.d : m, ''); return { st: b.d && max && rbC.diff(b.d, max) >= 7 ? 'mist' : 'wacht', v: Math.round(vuW(n) * 100) / 100 }; }
/* pakbonnen die bij een bon kunnen horen: hooguit 4 dagen ervan af, nog niet bij een andere bon; beste eerst */
function vuKand(b, P, bezet) { return Object.values(P).filter(p => !bezet.has(p.pb) && !(b.pbNee || []).includes(p.pb) && b.d && p.d && Math.abs(rbC.diff(b.d, p.d)) <= 4)
  .map(p => [p, Math.abs(rbC.diff(b.d, p.d)) * 3 + VU_A.reduce((t, [a]) => t + Math.abs((+(b.n || {})[a] || 0) - (p.n[a] || 0)), 0)]).sort((x, y) => x[1] - y[1]); }
function vuKoppel(P) { const bz = new Set(VU.bonnen.map(b => b.pb).filter(Boolean)); let w = 0;
  VU.bonnen.filter(b => !b.pb && b.d && VU_A.some(([a]) => +(b.n || {})[a])).sort((x, y) => x.d.localeCompare(y.d)).forEach(b => { const k = vuKand(b, P, bz)[0]; if (k && k[1] <= 40) { b.pb = k[0].pb; bz.add(b.pb); w = 1; } }); return w; }
/* weken (maandag) zonder weekfactuur tussen de eerste en de laatste */
function vuGat() { const ma = d => plusDagen(d, -((new Date(d + 'T12:00').getDay() + 6) % 7)), W = new Set(Object.values(VU.fact).filter(f => f && !f.cr && f.d).map(f => ma(f.d))), l = [...W].sort(), g = [];
  for (let x = l[0]; x && x < l[l.length - 1]; x = plusDagen(x, 7)) if (!W.has(x)) g.push(x); return g; }
/* 11.02: emballage tellen. VU.tel = [{ d, n }]; eerste telling = startpunt, daarna verwacht = vorige telling + heen − retour op de facturen ná die datum */
const vuNa = (d0, d1) => { const s = {}; for (const f of Object.values(VU.fact)) for (const [, d, a, n] of (f && f.r) || []) if (d > d0 && (!d1 || d <= d1)) s[a] = (s[a] || 0) + (+n || 0); return s; };
const vuVerw = (t, d1) => { const s = vuNa(t.d, d1), o = {}; VU_A.forEach(([a]) => { if (a in s || a in t.n) o[a] = (+t.n[a] || 0) + (s[a] || 0); }); return o; };
function vuTelHtml() { const T = Array.isArray(VU.tel) ? VU.tel : [], tl = T[T.length - 1], lf = Object.values(VU.fact).flatMap(f => ((f && f.r) || []).map(r => r[1])).filter(Boolean).sort().pop();
  if (!tl) return '<p class="small">Tel per soort wat er in de winkel staat. De eerste telling is het startpunt: wat Versunie daarvóór bracht of ophaalde weet de app niet. Vanaf de volgende telling zie je per soort of het klopt met de facturen.</p>';
  const vw = vuVerw(tl), vg = T[T.length - 2], pv = vg ? vuVerw(vg, tl.d) : null, ks = pv ? VU_A.filter(([a]) => a in tl.n && a in vg.n) : [];
  return `<p class="small">Laatste telling ${vuDat(tl.d)}${vg ? '' : ' (startpunt)'}${lf ? ` · facturen t/m ${vuDat(lf)}${lf < rbC.today() ? ': wat daarna kwam of ging telt nog niet mee' : ''}` : ''}</p>
    ${ks.length ? `<p class="small"><b>Geteld ${vuDat(tl.d)} tegen verwacht</b></p>${ks.map(([a, t]) => { const x = +tl.n[a] || 0, y = pv[a] || 0; return `<div class="rbrij"><span class="rbtx"><b>${esc(t)}</b><small>verwacht ${y} · geteld ${x}</small></span><b class="${x === y ? 'rbgoed' : 'rood'}">${x === y ? '✓' : (x > y ? '+' : '') + (x - y)}</b></div>`; }).join('')}` : ''}
    <p class="small"><b>Nu verwacht in de winkel</b></p><div class="rbtot">${VU_A.filter(([a]) => a in vw && a in tl.n).map(([a, t]) => `<div><b>${vw[a]}</b><small>${esc(t)}</small></div>`).join('')}</div>`; }
function vuTelForm(v) { const e = vuUi.tel;
  v.innerHTML = `<div class="blk form rbf"><h2>🧮 Emballage tellen</h2><p class="small">Tel wat er nu in de winkel staat, vol en leeg. Het liefst aan het eind van de dag, na levering en ophalen. Laat leeg wat je niet telt.</p><div class="f"><label>Datum</label><input id="vtD" type="date" value="${esc(e.d)}"></div>${VU_A.map(([a, t]) => `<div class="f"><label>${esc(t)}</label><input data-vt="${a}" type="text" inputmode="numeric" value="${a in e.n ? +e.n[a] : ''}"></div>`).join('')}</div>
    <button class="btn" id="vtSla" style="width:100%">Telling opslaan</button><div class="rbknop"><button class="btn sec" id="vtTerug">Annuleren</button></div>`;
  rb$('#vtTerug').onclick = () => { vuUi.tel = null; renderVu(); };
  rb$('#vtSla').onclick = () => { const d = rb$('#vtD').value, n = {}; v.querySelectorAll('[data-vt]').forEach(i => { if (i.value.trim() !== '') n[i.dataset.vt] = rbSom(i.value); }); if (!d) return toast('Kies de datum'); if (!Object.keys(n).length) return toast('Vul minstens één soort in');
    VU.tel = (Array.isArray(VU.tel) ? VU.tel : []).filter(t => t.d !== d).concat([{ d, n }]).sort((a, b) => a.d.localeCompare(b.d)); vuBewaar(); vuUi.tel = null; toast('✓ Telling opgeslagen'); renderVu(); window.scrollTo(0, 0); }; }
/* 11.02: in de bel (beheerder): bonnen te weinig gecrediteerd (nog niet nagekeken/geclaimd) en gecrediteerd retour zonder bon na 7 dagen */
function vuBel() { if (!isObj(S.vu) || !delen().includes('bestellen')) return []; vuLaad(); const P = vuPakbon(), l = [], nu = rbC.today(), bz = new Set(VU.bonnen.map(b => b.pb).filter(Boolean)),
    F = VU.bonnen.map(b => [b, vuSt(b, P)]).filter(([b, s]) => vuFout(s) && s.v > 0.005 && !b.vt && !b.cl), los = Object.values(P).filter(p => !bz.has(p.pb) && !(VU.neg || []).includes(p.pb) && p.d && rbC.diff(p.d, nu) >= 7);
  F.slice(0, 3).forEach(([b, s]) => l.push({ i: '🧾', t: `Versunie, bon ${b.nr}: ${rbEuro(s.v)} te weinig gecrediteerd`, a: 'vubon', v: b.nr }));
  if (F.length > 3) l.push({ i: '🧾', t: `Versunie: nog ${F.length - 3} bonnen te weinig gecrediteerd`, a: 'vubon', v: '' });
  los.slice(0, 2).forEach(p => l.push({ i: '🧾', t: `Versunie, pakbon ${p.pb} (${rbC.fmtDag(p.d)}): retour gecrediteerd, geen bon in de app`, a: 'vubon', v: 'pb:' + p.pb }));
  if (los.length > 2) l.push({ i: '🧾', t: `Versunie: nog ${los.length - 2} keer retour gecrediteerd zonder bon`, a: 'vubon', v: '' }); return l; }
/* weekfactuur of creditnota (pdf) uitlezen: alleen de emballageregels (HEEN/RETOUR) met pakbon en datum */
async function vuLeesPdf(buf) { const pdf = await (await rbPdf()).getDocument({ data: new Uint8Array(buf) }).promise, f = { r: [] }; let pb = '', pd = '';
  for (let i = 1; i <= pdf.numPages; i++) { const pg = await pdf.getPage(i), it = (await pg.getTextContent()).items.filter(x => x.str.trim()).sort((a, b) => b.transform[5] - a.transform[5]), rg = [];
    it.forEach(x => { const l = rg[rg.length - 1]; if (l && Math.abs(l.y - x.transform[5]) <= 2) l.x.push(x); else rg.push({ y: x.transform[5], x: [x] }); });
    for (const l of rg) { const t = l.x.sort((a, b) => a.transform[4] - b.transform[4]).map(x => x.str).join(' ').replace(/\s+/g, ' ').trim(); let m;
      if (/versunie/i.test(t)) f.vu = 1; if (/^credit ?nota\b/i.test(t)) f.cr = 1;
      if (!f.nr && (m = t.match(/(?:Factuur|Credit ?nota)\s*(?:nummer|nr\.?)\s*:?\s*(\d{5,12})/i))) f.nr = m[1];
      if (!f.d && (m = t.match(/(?:Factuur|Credit ?nota)datum\s*:?\s*(\d\d)[/-](\d\d)[/-](\d{4})/i))) f.d = `${m[3]}-${m[2]}-${m[1]}`;
      /* 11.03: controle: alle N-regels (ook flessen) opgeteld moeten gelijk zijn aan 'Emballage' onderaan de factuur */
      if ((m = t.match(/^Emballage\s+(-?[\d.]+,\d\d)$/))) f.et = vuGetal(m[1]);
      if (/^(?:\d{3,5}\s+)?\d{6}\s.*\s(-?[\d.]+,\d\d)\s+N$/.test(t)) f.eg = Math.round(((f.eg || 0) + vuGetal(t.match(/\s(-?[\d.]+,\d\d)\s+N$/)[1])) * 100) / 100;
      if ((m = t.match(/Pakbon\s+(\d+)\s*-\s*(\d\d)\/(\d\d)\/(\d{4})/))) { pb = m[1]; pd = `${m[4]}-${m[3]}-${m[2]}`; }
      /* emballage = regels met btw-code N: [bestelnr] art.nr omschrijving … aantal ST … bedrag N */
      else if (pb && (m = t.match(/^(?:(\d{3,5})\s+)?(\d{6})\s+(.+?)\s+(-?\d+)\s+(?:ST|KT|KR)\b.*\sN$/)) && !/^fles\b/i.test(m[3])) { const [, bn, art, oms] = m, n = +m[4];
        let a = VU_RT.has(bn) ? bn : VU_C[bn] || (/^9990\d\d$/.test(art) ? '9977' : null), rt = VU_RT.has(bn) ? 1 : 0, tk = '';
        if (!a) { a = vuSoort(oms); rt = /\bRET/i.test(oms) ? 1 : 0; tk = (bn || art) + ' ' + oms.replace(/\s+(HEE\w*|RET\w*)$/i, ''); }
        if (a) f.r.push(tk ? [pb, pd, a, n, rt, tk] : [pb, pd, a, n, rt]); else (f.onb = f.onb || []).push([pb, pd, (bn || art) + ' ' + oms, n]); }
      /* 11.77: artikelregels (btw-code niet N) voor de controle bij Levering in Bestellen */
      else if (pb && (m = t.match(/^(?:\d{3,5}\s+)?(\d{6})\s+(.+?)\s+(-?\d+)\s+[A-Z]{2}(?:\s+-?[\d.]+,\d{2,4})+\s+[A-MO-Z]$/))) { const o = (f.a = f.a || []).find(x => x[0] === pd && x[1] === m[1]); if (o) o[2] += +m[3]; else f.a.push([pd, m[1], +m[3], m[2].slice(0, 40)]); } }
    pg.cleanup(); }
  return f; }
const vuGetal = s => +String(s).replace(/\./g, '').replace(',', '.') || 0;
const vuFactZet = (nr, f) => { VU.fact[nr] = { d: f.d || '', cr: f.cr ? 1 : 0, v: 4, r: f.vu ? f.r : [], ...(f.vu && f.a ? { a: f.a } : {}), eg: f.eg || 0, ...(f.et !== undefined ? { et: f.et } : {}), ...(f.vu && f.onb ? { onb: f.onb } : {}) }; };
/* facturen waarvan de gelezen emballage niet gelijk is aan het totaal onderaan (zonder totaal: alleen als er wel emballage gelezen is) */
const vuNietCompleet = () => Object.entries(VU.fact).filter(([, f]) => f && f.v >= 3 && Math.abs((f.et ?? 0) - (f.eg || 0)) > 0.005);
async function vuFactIn(files) { let n = 0, al = 0, geen = 0; toast('Facturen lezen…');
  for (const fl of files) try { const f = await vuLeesPdf(await fl.arrayBuffer()); if (!f.vu || !f.nr) geen++; else if (VU.fact[f.nr] && VU.fact[f.nr].v >= 4) al++; else { vuFactZet(f.nr, f); n++; } } catch (e) { geen++; }
  if (n) { vuKoppel(vuPakbon()); vuBewaar(); } toast(`${n ? `✓ ${n} ${n === 1 ? 'factuur' : 'facturen'} ingelezen` : 'Niets nieuws'}${al ? ` · ${al} al ingelezen` : ''}${geen ? ` · ${geen} geen factuur van Versunie` : ''}`, 5000); if (vuOpen()) renderVu(); }
/* facturen die de nachtelijke taak uit facturen@ in de afgeschermde opslag zette */
async function vuHaal(hand) { if (vuHaal.bezig || rbLokaal() || !navigator.onLine || !db?.retourUrl) return hand && toast('Ophalen kan alleen online'); vuHaal.bezig = 1; let n = 0;
  try { const u = await db.retourUrl('vu/lijst.json'), j = u && await (await fetch(u)).json(), o0 = (j && Array.isArray(j.o) ? j.o : []).filter(x => x && /^[0-9a-f]{12}$/.test(x.h)).map(x => ({ h: x.h, d: String(x.d || '').slice(0, 10) })), nrs = (j && Array.isArray(j.f) ? j.f : []).map(String).filter(x => /^\d{5,12}$/.test(x) && (!VU.fact[x] || !(VU.fact[x].v >= 4))).slice(0, 40);
    for (const nr of nrs) { const x = await db.retourUrl(`vu/${nr}.pdf`); if (!x) continue; try { const b = await (await fetch(x)).arrayBuffer(); if (new TextDecoder().decode(b.slice(0, 4)) !== '%PDF') continue; vuFactZet(nr, await vuLeesPdf(b)); } catch (e) { VU.fact[nr] = { d: '', cr: 0, v: 4, r: [], fout: 1 }; } n++; }
    if (JSON.stringify(o0) !== JSON.stringify(VU.onbL || [])) { VU.onbL = o0; n = n || 0; vuBewaar(); }
    if (n) { vuKoppel(vuPakbon()); vuBewaar(); } if (hand || n) toast(n ? `✓ ${n} ${n === 1 ? 'factuur' : 'facturen'} uit facturen@ ingelezen` : 'Geen nieuwe facturen'); }
  catch (e) { if (hand) toast('Ophalen lukte niet: ' + e.message); }
  vuHaal.bezig = 0; if (n && vuOpen() && !vuUi.ed) renderVu(); else if (n && !document.activeElement?.matches?.('input,textarea,select')) render(); /* bel bijwerken */ }
/* 11.03: pdf's uit facturen@ die geen leesbare Versunie-factuur zijn (bv. gescand): bewaard in retour/vu/onb/<h>.pdf, hier te bekijken */
const vuOnbHtml = () => { const l = (VU.onbL || []).filter(x => !(VU.onbWeg || []).includes(x.h)); return l.length ? `<details class="rbmist"><summary><b>📄 Niet gelezen · ${l.length}</b></summary><p class="small">Deze pdf's kwamen binnen in facturen@ maar zijn geen leesbare Versunie-factuur (bijvoorbeeld een scan). Bekijk ze; tik ✕ als ze niet nodig zijn.</p>${l.map(x => `<div class="rbrij"><span class="rbtx"><b>Pdf ${x.d ? 'van ' + vuDat(x.d) : ''}</b></span><button class="btn sm" data-vuonb="${x.h}">Bekijken</button><button class="btn sm sec" data-vuonbx="${x.h}" aria-label="Weg">✕</button></div>`).join('')}</details>` : ''; };
async function vuOnbToon(h) { try { const u = await db.retourUrl(`vu/onb/${h}.pdf`); if (!u) return toast('Niet gevonden'); const pdf = await (await rbPdf()).getDocument({ data: new Uint8Array(await (await fetch(u)).arrayBuffer()) }).promise, im = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 4); i++) { const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 1400 / pg.getViewport({ scale: 1 }).width }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; im.push(c.toDataURL('image/jpeg', 0.7)); c.width = c.height = 0; }
    rbSheet(`<h2 style="margin:0 0 6px">📄 Niet gelezen pdf</h2>${im.map(x => `<img src="${x}" alt="" style="width:100%;margin-bottom:6px">`).join('')}${pdf.numPages > 4 ? `<p class="small">Nog ${pdf.numPages - 4} pagina's</p>` : ''}<button class="btn sec" data-x style="width:100%">Sluiten</button>`); } catch (e) { toast('Openen lukte niet: ' + e.message); } }
/* scans: bonnummer (gedrukt, 6 cijfers) lezen; datum en aantallen zijn met de hand geschreven, die vul je zelf in */
async function vuLeesScan(c) { const k = document.createElement('canvas'), z = Math.min(1, 1400 / c.width); k.width = c.width * z; k.height = c.height * z; k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); const r = { img: k.toDataURL('image/jpeg', 0.6), b: { n: {} } }; k.width = k.height = 0;
  try { if (!rbOcr) rbOcr = await tessKlaar(); const y0 = 0.38 * c.height, s = vuStuk(c, 0, y0, c.width, 0.28 * c.height, 1);
    await rbOcr.setParameters({ tessedit_pageseg_mode: '11' }); const d = (await rbOcr.recognize(s, {}, { text: true, blocks: true })).data; s.width = s.height = 0;
    const w = (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))).find(x => /retourbon/i.test(x.text)); let nr = ((d.text || '').match(/(?:№|N\W?[oº°2©])\W{0,3}(\d{6})(?!\d)/) || [])[1];
    /* het gestempelde nummer staat rechts van "Retourbon nr.": dat stuk 3× vergroot, zwart-wit, alleen cijfers */
    if (w && !nr) { const bb = w.bbox, lh = bb.y1 - bb.y0; await rbOcr.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789' });
      for (const [f, th] of [[3, 14], [3, 30], [3, 0], [2, 0]]) { const q = vuStuk(c, bb.x1, y0 + bb.y0 - lh * 0.6, 0.32 * c.width, lh * 2.2, f, th), x = (await rbOcr.recognize(q)).data.text.replace(/\D/g, ''); q.width = q.height = 0; if (x.length >= 6 && x.length <= 8) { nr = x.slice(-6); break; } } /* № wordt soms als cijfer gelezen: de laatste 6 */ }
    await rbOcr.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: '' }); if (nr) r.b.nr = nr; else r.fout = 'Bonnummer niet gevonden: vul het zelf in'; }
  catch (e) { r.fout = 'Tekst lezen lukte niet: vul het bonnummer zelf in'; if (rbOcr) rbOcr.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: '' }).catch(() => { }); } /* 11.03: aantallen laten lezen door de cijferlezer (op het toestel) */
  try { r.lz = await vcLees(c); for (const [a, z] of Object.entries(r.lz)) if (z.s) r.b.n[a] = +z.s; } catch (e) { r.lz = null; }
  return r; }
/* stuk van de scan, f× vergroot; f > 1 = grijs met meer contrast (voor het lichte gestempelde nummer) */
function vuStuk(c, x, y, w, h, f, thr = 14) { const k = document.createElement('canvas'); w = Math.min(w, c.width - x); k.width = w * f; k.height = h * f; const g = k.getContext('2d'); g.drawImage(c, x, y, w, h, 0, 0, k.width, k.height); /* 11.03: altijd grijs; vergroot = zwart-wit t.o.v. het papier, zodat ook het lichte stempelnummer zwart wordt */
  const im = g.getImageData(0, 0, k.width, k.height), d = im.data, W = k.width, H = k.height, gr = new Float32Array(W * H); for (let p = 0; p < W * H; p++) gr[p] = (d[p * 4] * 3 + d[p * 4 + 1] * 6 + d[p * 4 + 2]) / 10;
  const bg = f < 2 ? null : vcBox(vcMax(gr, W, H, 6 * f), W, H, 3); for (let p = 0; p < W * H; p++) d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = !bg ? gr[p] : thr ? (bg[p] - gr[p] > thr ? 0 : 255) : Math.max(0, Math.min(255, (gr[p] - 128) * 2.2 + 128)); g.putImageData(im, 0, 0); return k; }
async function vuUpload(files) { if (!files.length || vuBezig) return; const B = vuBezig = { n: 0, tot: 0 }, bron = [];
  try { for (const f of files) if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) { const d = await (await rbPdf()).getDocument({ data: await f.arrayBuffer() }).promise; bron.push(d); B.tot += d.numPages; } else { bron.push(f); B.tot++; } }
  catch (e) { vuBezig = null; return toast('Kon de scan niet openen: ' + e.message, 6000); }
  if (vuOpen()) renderVu(); const doe = async c => { vuRij.push(await vuLeesScan(c)); B.n++; rbIset('vurij', vuRij); const t = rb$('#vuVg'); if (t) t.textContent = `Scan ${B.n} van ${B.tot} gelezen`; };
  try { for (const d of bron) if (d.numPages) for (let i = 1; i <= d.numPages; i++) { const pg = await d.getPage(i), v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 2400 / v0.width }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; await doe(c); c.width = c.height = 0; pg.cleanup(); }
    else { const bm = await createImageBitmap(d), sc = Math.min(1, 2400 / bm.width), c = document.createElement('canvas'); c.width = bm.width * sc; c.height = bm.height * sc; c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close(); await doe(c); c.width = c.height = 0; } }
  catch (e) { toast('Inlezen gestopt: ' + e.message, 6000); }
  vuBezig = null; toast(`Klaar: ${vuRij.length} ${vuRij.length === 1 ? 'bon' : 'bonnen'} om in te vullen`, 5000); if (vuOpen() && !vuUi.ed) renderVu(); }
const vuPad = nr => 'vubon-' + String(nr).replace(/\D/g, '') + '.jpg';
const vuScan = async nr => { const x = await rbIget('vuscan:' + nr); if (x || rbLokaal() || !navigator.onLine || !db?.retourUrl) return x;
  try { const u = await db.retourUrl(vuPad(nr)), bl = u && await (await fetch(u)).blob(); if (!bl || !/^image\/(jpeg|png|webp)$/.test(bl.type)) return null; const d = await rbDataUrl(bl); rbIset('vuscan:' + nr, d); return d; } catch (e) { return null; } };
async function vuWolk() { if (vuWolk.bezig || rbLokaal() || !navigator.onLine || !db?.retourUp) return; vuWolk.bezig = 1; let w = 0;
  for (const b of VU.bonnen.filter(b => b.scan && !b.wolk && b.nr)) { const img = await rbIget('vuscan:' + b.nr); if (!img) continue; try { await db.retourUp(vuPad(b.nr), rbBlob(img)); b.wolk = 1; w = 1; } catch (e) { break; } }
  vuWolk.bezig = 0; if (w) vuBewaar(); }

async function renderVu() {
  const v = rb$('#vuView'); if (!v) return; vuLaad(); if (vuUi.ed) return vuForm(v); if (vuUi.tel) return vuTelForm(v);
  if (!vuUi.start) { vuUi.start = 1; const r = await rbIget('vurij'); if (Array.isArray(r) && !vuRij.length) vuRij = r; const z = await rbIget('vuzk'); if (Array.isArray(z) && !vuZk.length) vuZk = z; setTimeout(() => { vuHaal(); vuWolk(); }, 1500); if (!vuOpen() || vuUi.ed) return; }
  if (vuUi.zk) return vuZkForm(v);
  const P = vuPakbon(); if (vuKoppel(P)) vuBewaar(); vuSplits(P);
  const B = VU.bonnen, ST = B.map(b => vuSt(b, P)), geld = rbGeld(), F = B.map((b, i) => [b, ST[i]]).filter(([, s]) => vuFout(s)), tegoed = F.reduce((t, [, s]) => t + Math.max(0, s.v), 0), teveel = F.reduce((t, [, s]) => t + Math.min(0, s.v), 0),
    wacht = ST.filter(s => s.st === 'wacht').length, nk = F.filter(([b, s]) => b.vt && s.v > 0.005).length, nF = Object.keys(VU.fact).length, fd = Object.values(VU.fact).map(f => f && f.d).filter(Boolean).sort(), bz = new Set(B.map(b => b.pb).filter(Boolean)),
    los = Object.values(P).filter(p => !bz.has(p.pb) && !(VU.neg || []).includes(p.pb)).sort((a, b) => b.d.localeCompare(a.d)), { s: sal, d0 } = vuSaldo(), gat = vuGat(), tl = {};
  F.forEach(([, s]) => (s.dif || []).forEach(([t, x, y]) => { if (x > y) tl[t] = (tl[t] || 0) + 1; })); const vaak = Object.entries(tl).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, x]) => `${esc(t)} ${x}×`).join(', ');
  const vol = ST.map((s, i) => i).sort((x, y) => (vuFout(ST[y]) - vuFout(ST[x])) || String(B[y].d || '').localeCompare(String(B[x].d || '')));
  v.innerHTML = `<div class="blk"><h2>Versunie</h2>${geld ? `<p class="rbsom">Nog te ontvangen <b>${rbEuro(tegoed)}</b></p>` : ''}
    <p class="small">${F.length ? `${F.length} ${F.length === 1 ? 'bon is' : 'bonnen zijn'} niet goed gecrediteerd` : '✓ Alle gecontroleerde bonnen kloppen'}${geld && teveel < 0 ? ` · ${rbEuro(-teveel)} te veel gecrediteerd` : ''}${wacht ? ` · ${wacht} nog niet op een ingelezen factuur` : ''}</p>
    ${geld && vaak ? `<p class="small">Vaakst niet goed gecrediteerd: <b>${vaak}</b></p>` : ''}${vcScore() ? `<p class="small">${vcScore()}</p>` : ''}
    ${geld && F.length ? `<button class="btn" id="vuClaim" style="width:100%;margin:6px 0">📄 Claimrapport voor Versunie${nk ? ` · ${nk} ${nk === 1 ? 'bon' : 'bonnen'}` : ''}</button><p class="small">${nk < F.length ? `Alleen nagekeken bonnen gaan mee: open een bon met ✕ en tik <b>✓ Bon klopt, Versunie fout</b>. ${F.length - nk} nog na te kijken.` : '✓ Alle foute bonnen zijn nagekeken'}</p>` : ''}
    <p class="small">${nF ? `${nF} ${nF === 1 ? 'factuur' : 'facturen'} ingelezen (${vuDat(fd[0])} t/m ${vuDat(fd[fd.length - 1])})` : 'Nog geen facturen ingelezen'} · nieuwe facturen uit facturen@ komen elke nacht vanzelf binnen</p>
    ${gat.length ? `<p class="small rood">⚠ Geen weekfactuur voor de week van ${gat.map(x => rbC.fmtDag(x)).join(', ')}: lees die nog in</p>` : ''}
    ${vuNietCompleet().map(([nr, f]) => `<p class="small rood">⚠ Factuur ${esc(nr)}: emballage niet compleet gelezen (gelezen ${rbEuro(f.eg || 0)}, factuur ${f.et === undefined ? 'geen totaal gevonden' : rbEuro(f.et)}). Geef het factuurnummer door.</p>`).join('')}
    ${Object.entries(VU.fact).filter(([, f]) => f && f.fout).map(([nr]) => `<p class="small rood">⚠ Factuur ${esc(nr)} kon niet gelezen worden</p>`).join('')}
    ${vuOnbHtml()}
    <div class="rbknop"><label class="btn sec">📥 Facturen inlezen<input type="file" id="vuFi" multiple accept=".pdf,application/pdf" class="hide"></label><button class="btn sec" id="vuHaal">☁️ Nu ophalen</button></div></div>
    ${(lt => lt.length ? `<details class="blk rbmist"><summary><b>⚠ Emballage met onbekend nummer · ${lt.length}</b></summary><p class="small">Dit nummer kent de app nog niet. Met een soort erachter is hij aan de tekst herkend en telt hij mee; zonder soort telt hij niet mee. Geef het nummer door, dan komt het vast in de lijst.</p>${lt.map(([pb, d, t, n, a]) => `<div class="rbrij"><span class="rbtx"><b>${esc(t)} · ${n}</b><small>pakbon ${esc(pb)} · ${rbC.fmtDag(d)} · ${a ? 'geteld als ' + esc((VU_A.find(x => x[0] === a) || [])[1] || a) : 'niet meegeteld'}</small></span></div>`).join('')}</details>` : '')(vuLet())}
    ${VU_A.some(([a]) => a in sal) ? `<div class="blk"><h2>Heen min retour</h2><p class="small">Volgens de facturen sinds ${vuDat(d0)}: hoeveel Versunie meer bracht dan ophaalde (min = meer opgehaald).</p><div class="rbtot">${VU_A.filter(([a]) => a in sal).map(([a, t]) => `<div><b>${sal[a]}</b><small>${esc(t)}</small></div>`).join('')}</div></div>` : ''}
    <div class="blk"><h2>🧮 Emballage tellen</h2>${vuTelHtml()}<button class="btn sec" id="vuTel" style="width:100%;margin-top:8px">🧮 ${(VU.tel || []).length ? 'Opnieuw tellen' : 'Eerste telling'}</button></div>
    ${los.length ? `<details class="blk rbmist"><summary><b>Op de factuur, geen bon · ${los.length}</b></summary><p class="small">Versunie heeft dit retour gecrediteerd, maar er hoort nog geen bon bij. Voeg de bon toe, of tik ✕ als je hem niet meer hebt.</p>${los.map(p => `<div class="rbrij"><span class="rbtx"><b>Pakbon ${esc(p.pb)} · ${rbC.fmtDag(p.d)}</b><small>${vuInh(p.n)}</small></span><button class="btn sm" data-vupb="${esc(p.pb)}">+ Bon</button><button class="btn sm sec" data-vuneg="${esc(p.pb)}" aria-label="Negeren">✕</button></div>`).join('')}</details>` : ''}
    ${vuBezig ? `<div class="blk rbvg"><b>Scans inlezen…</b><p class="small" id="vuVg">Scan ${vuBezig.n} van ${vuBezig.tot} gelezen</p></div>` : vuRij.length || vuZk.length ? `${vuZk.length ? `<button class="btn" id="vuZk" style="display:block;width:calc(100% - 32px);margin:14px 16px 0;background:var(--groen,#2e9d4f);border-color:var(--groen,#2e9d4f);color:#fff">✓ Klopt met de factuur · ${vuZk.length}</button>` : ''}${vuRij.length ? `<button class="btn" id="vuVerder" style="display:block;width:calc(100% - 32px);margin:14px 16px 0">✏️ Bonnen invullen (${vuRij.length})</button>` : ''}` : ''}
    <div class="rbknop"><label class="btn">📄 Scans uploaden<input type="file" id="vuUp" multiple accept=".pdf,image/*" class="hide"></label><button class="btn sec" id="vuNieuw">+ Zonder scan</button></div>
    <div class="blk"><h2>Bonnen · ${B.length}</h2>${vol.map(i => { const b = B[i], s = ST[i];
      return `<div class="rbrij ${s.st}" data-vub="${i}"><span class="rbok ${s.st === 'ok' || s.st === 'leeg' ? 'on' : vuFout(s) ? 'fout' : ''}">${s.st === 'ok' || s.st === 'leeg' ? '✓' : vuFout(s) ? '✕' : '⏳'}</span><span class="rbtx"><b>${esc(b.nr || 'zonder nummer')} · ${b.d ? rbC.fmtDag(b.d) : 'zonder datum'}</b><small>${vuInh(b.n)}</small>
        <small class="rbst">${s.st === 'ok' ? '✓ klopt' + (s.p ? ' · pakbon ' + esc(s.p.pb) : '') : s.st === 'verschil' ? (geld ? `${s.v > 0 ? rbEuro(s.v) + ' te weinig' : rbEuro(-s.v) + ' te veel'} gecrediteerd` : 'klopt niet met de factuur') : s.st === 'mist' ? `niet gecrediteerd${geld ? ' · ' + rbEuro(s.v) : ''}` : s.st === 'leeg' ? 'leeg' : 'nog niet op een factuur'}${b.vt && vuFout(s) ? ' · nagekeken' : ''}${b.cl ? ' · 📨 geclaimd ' + rbC.fmtDag(b.cl) : ''}</small></span></div>`; }).join('') || '<p class="small">Nog geen bonnen. Upload je scans.</p>'}</div>`;
  rb$('#vuFi').onchange = e => vuFactIn([...e.target.files]); rb$('#vuHaal').onclick = () => vuHaal(true); rb$('#vuUp').onchange = e => vuUpload([...e.target.files]);
  rb$('#vuNieuw').onclick = () => { vuUi.ed = { b: { n: {} }, i: -1 }; renderVu(); window.scrollTo(0, 0); };
  if (rb$('#vuClaim')) rb$('#vuClaim').onclick = vuClaim; rb$('#vuTel').onclick = () => { vuUi.tel = { d: rbC.today(), n: {} }; renderVu(); window.scrollTo(0, 0); };
  if (rb$('#vuZk')) rb$('#vuZk').onclick = () => { vuUi.zk = 1; renderVu(); window.scrollTo(0, 0); };
  if (rb$('#vuVerder')) rb$('#vuVerder').onclick = () => { vuUi.n = 0; vuUi.ed = Object.assign({ i: -1 }, vuRij[0], { b: Object.assign({ n: {} }, vuRij[0].b), rij: 1 }); renderVu(); window.scrollTo(0, 0); };
  v.querySelectorAll('[data-vupb]').forEach(x => x.onclick = () => { const p = P[x.dataset.vupb]; vuUi.ed = { b: { d: p.d, pb: p.pb, n: Object.assign({}, p.n) }, i: -1 }; renderVu(); window.scrollTo(0, 0); });
  v.querySelectorAll('[data-vuonb]').forEach(x => x.onclick = () => vuOnbToon(x.dataset.vuonb)); v.querySelectorAll('[data-vuonbx]').forEach(x => x.onclick = () => { (VU.onbWeg = VU.onbWeg || []).push(x.dataset.vuonbx); vuBewaar(); renderVu(); });
  v.querySelectorAll('[data-vuneg]').forEach(x => x.onclick = () => { (VU.neg = VU.neg || []).push(x.dataset.vuneg); vuBewaar(); renderVu(); });
  v.querySelectorAll('[data-vub]').forEach(x => x.onclick = async () => { const i = +x.dataset.vub, b = B[i]; vuUi.ed = { b: JSON.parse(JSON.stringify(b)), i, img: b.scan ? await vuScan(b.nr) : null }; renderVu(); window.scrollTo(0, 0); });
  if (vuUi.open) { const o = vuUi.open; vuUi.open = null; if (o.startsWith('pb:')) { const x = v.querySelector(`[data-vupb="${o.slice(3)}"]`); if (x) x.click(); } else { const i = B.findIndex(b => b.nr === o); if (i >= 0) v.querySelector(`[data-vub="${i}"]`).click(); } }
}

/* 11.84: gelezen bon die zeker klopt = nummer gelezen, alle vakjes zeker gelezen, en precies één vrije RETOUR-pakbon met exact dezelfde aantallen */
function vuZeker(r, P, bz) { const n = r.b && r.b.n || {}; if (r.nz || r.fout || !r.b.nr || !r.lz || !Object.keys(n).length || VU.bonnen.some(b => b.nr === r.b.nr) || vuZk.some(x => x !== r && x.b.nr === r.b.nr)) return null;
  if (!Object.values(r.lz).every(z => z && z.c >= 0.98)) return null; const k = Object.values(P).filter(p => !bz.has(p.pb) && VU_A.every(([a]) => (+n[a] || 0) === (p.n[a] || 0))); return k.length === 1 ? k[0] : null; }
function vuSplits(P) { if (vuBezig || !vuRij.length) return; const bz = new Set(VU.bonnen.map(b => b.pb).concat(vuZk.map(r => r.pb)).filter(Boolean)); let w = 0;
  vuRij = vuRij.filter(r => { const p = vuZeker(r, P, bz); if (!p) return true; r.pb = p.pb; r.pd = p.d; bz.add(p.pb); vuZk.push(r); w = 1; return false; }); if (w) { rbIset('vurij', vuRij); rbIset('vuzk', vuZk); } }
async function vuZkSla(r) { const b = { nr: r.b.nr, d: r.pd, n: Object.assign({}, r.b.n), pb: r.pb }; if (r.img) { await rbIset('vuscan:' + b.nr, r.img); b.scan = 1; } if (r.lz) vcLeer(r.lz, b.n); VU.bonnen.push(b); vuZk = vuZk.filter(x => x !== r); }
function vuZkForm(v) { const geld = rbGeld();
  if (!vuZk.length) { vuUi.zk = 0; return renderVu(); }
  v.innerHTML = `<div class="blk"><h2>✓ Klopt met de factuur · ${vuZk.length}</h2><p class="small">Nummer en alle aantallen zijn zeker gelezen en zijn precies gelijk aan een retour op de factuur. Kijk alleen snel of de scan erbij past. Datum = datum van die retour op de factuur.</p></div>
    ${vuZk.map((r, i) => `<div class="blk vuzk"><div class="vuzkr">${r.img && rbFotoOk(r.img) ? `<img src="${r.img}" alt="Scan van de bon" data-zkimg="${i}">` : ''}<span class="rbtx"><b>${esc(r.b.nr)} · ${rbC.fmtDag(r.pd)}</b><small>${vuInh(r.b.n)}</small><small class="groen">✓ pakbon ${esc(r.pb)}${geld ? ' · ' + rbEuro(VU_A.reduce((t, [a]) => t + (+r.b.n[a] || 0) * (VU_P[a] || 0), 0)) : ''}</small></span></div>
      <div class="rbknop"><button class="btn" data-zok="${i}">✓ Klopt</button><button class="btn sec" data-zed="${i}">Aanpassen</button></div></div>`).join('')}
    <button class="btn" id="vuZkAl" style="display:block;width:calc(100% - 32px);margin:14px 16px 0">✓ Alle bonnen klopten, opslaan</button><div class="rbknop"><button class="btn sec" id="vuZkT">Terug</button></div>`;
  const klaar = () => { vuKoppel(vuPakbon()); vuBewaar(); rbIset('vuzk', vuZk); vuWolk(); renderVu(); };
  v.querySelectorAll('[data-zkimg]').forEach(x => x.onclick = () => x.classList.toggle('groot'));
  v.querySelectorAll('[data-zok]').forEach(x => x.onclick = async () => { const r = vuZk[+x.dataset.zok]; await vuZkSla(r); toast('✓ ' + r.b.nr + ' opgeslagen'); klaar(); });
  v.querySelectorAll('[data-zed]').forEach(x => x.onclick = () => { const r = vuZk.splice(+x.dataset.zed, 1)[0]; r.nz = 1; r.b.d = r.pd; vuRij.unshift(r); rbIset('vuzk', vuZk); rbIset('vurij', vuRij); vuUi.zk = 0; vuUi.n = 0; vuUi.ed = Object.assign({ i: -1 }, r, { b: Object.assign({ n: {} }, r.b), rij: 1 }); renderVu(); window.scrollTo(0, 0); });
  rb$('#vuZkAl').onclick = async () => { if (!await rbVraag('Alles opslaan?', `${vuZk.length} ${vuZk.length === 1 ? 'bon wordt' : 'bonnen worden'} opgeslagen en gekoppeld aan de factuur.`, 'Opslaan', 'Terug')) return; const n = vuZk.length; for (const r of [...vuZk]) await vuZkSla(r); toast(`✓ ${n} ${n === 1 ? 'bon' : 'bonnen'} opgeslagen`); klaar(); };
  rb$('#vuZkT').onclick = () => { vuUi.zk = 0; renderVu(); }; }
function vuForm(v) {
  const e = vuUi.ed, b = e.b, n = b.n || (b.n = {}), geld = rbGeld();
  v.innerHTML = `${e.img && rbFotoOk(e.img) ? `<div class="rbscan"><img src="${e.img}" alt="Scan van de bon"></div><p class="small" style="text-align:center">Tik op de scan om in of uit te zoomen</p>` : ''}
    <div class="blk form rbf">${e.rij ? `<p class="small">Bon ${(vuUi.n || 0) + 1} van ${(vuUi.n || 0) + vuRij.length}</p>` : ''}${e.fout ? `<p class="small rood">⚠️ ${esc(e.fout)}</p>` : ''}
    <label class="rbnrl" for="vuNr">Retourbon nr.</label><input id="vuNr" class="rbnr" type="text" inputmode="numeric" value="${esc(b.nr || '')}" placeholder="636156">
    <div class="f"><label>Inname retourdatum</label><input id="vuDat" type="date" value="${esc(b.d || '')}"></div>${!b.d ? (d0 => d0 ? `<button class="btn sec sm" id="vuDatV" data-d="${d0}">Datum van de laatste retour op de factuur: ${rbC.fmtDag(d0)}</button>` : '')(Object.values(vuPakbon()).map(p => p.d).filter(Boolean).sort().pop()) : ''}
    ${(veld => VU_A.filter(x => !x[3] || +n[x[0]] || (e.lz && x[0] in e.lz)).map(veld).join('') + (VU_A.some(x => x[3] && !(+n[x[0]] || (e.lz && x[0] in e.lz))) ? `<details class="vuMeer"><summary class="small">Meer soorten (nieuwe Versunie-bon)</summary>${VU_A.filter(x => x[3] && !(+n[x[0]] || (e.lz && x[0] in e.lz))).map(veld).join('')}</details>` : ''))(([a, t, p]) => { const z = e.lz && e.lz[a];
      return `<div class="f"><label>${esc(t)}</label><input data-vf="${a}" type="text" inputmode="numeric" pattern="[0-9]*" placeholder=" " class="${z ? (z.c >= 0.98 ? 'vcz' : 'vct') : ''}" value="${+n[a] || ''}"><span class="rbis" data-vis="${a}"></span>${z && z.c < 0.98 ? '<small class="vctx">controleer</small>' : ''}</div>`; })}
    ${geld ? '<p class="rbtotaal">Totaal <b id="vuTot"></b></p>' : ''}<div class="f"><label>Opmerking</label><input id="vuOpm" type="text" value="${esc(b.opm || '')}"></div><div id="vuPb"></div></div>
    <button class="btn" id="vuSla" style="width:100%">${e.rij && vuRij.length > 1 ? 'Opslaan → volgende bon' : 'Opslaan'}</button>
    <div class="rbknop">${e.rij ? '<button class="btn sec" id="vuSkip">Overslaan</button>' : ''}<button class="btn sec" id="vuTerug">Annuleren</button>${e.i >= 0 ? '<button class="btn sec rood" id="vuDel">Verwijderen</button>' : ''}</div>`;
  const lees = () => { v.querySelectorAll('[data-vf]').forEach(i => { const s = +i.value.replace(/\D/g, '') || 0; if (s) n[i.dataset.vf] = s; else delete n[i.dataset.vf]; }); /* 11.03: één getal per soort, geen sommen */ b.nr = rb$('#vuNr').value.replace(/\D/g, ''); b.d = rb$('#vuDat').value; b.opm = rb$('#vuOpm').value.trim(); };
  /* pas ná het invullen zie je wat Versunie crediteerde, zodat je hun getal niet overneemt */
  const toon = () => { const p = b.pb && vuPakbon()[b.pb]; v.querySelectorAll('[data-vf]').forEach(i => { const a = i.dataset.vf, x = +i.value.replace(/\D/g, '') || 0, y = p ? p.n[a] || 0 : 0; rb$(`[data-vis="${a}"]`).innerHTML = (geld && x && VU_P[a] ? `<span class="vubd">${x} × ${rbEuro(VU_P[a])} = <b>${rbEuro(x * VU_P[a])}</b></span>` : '') + (p && i.value.trim() !== '' ? (x === y ? '<em class="rbgoed">✓</em>' : `<em class="rood">Versunie: ${y}</em>`) : '') + (p && i.value.trim() === '' && y ? `<em class="rood">Versunie: ${y}</em>` : ''); });
    if (rb$('#vuTot')) rb$('#vuTot').textContent = rbEuro([...v.querySelectorAll('[data-vf]')].reduce((t, i) => t + (+i.value.replace(/\D/g, '') || 0) * VU_P[i.dataset.vf], 0)); vuPbHtml(); };
  const vuPbHtml = () => { const P = vuPakbon(), p = b.pb && P[b.pb], o = VU.bonnen[e.i], s = e.i >= 0 && o ? vuSt(o, P) : null, bz = new Set(VU.bonnen.filter((x, j) => j !== e.i).map(x => x.pb).filter(Boolean)), k = vuKand(b, P, bz);
    rb$('#vuPb').innerHTML = (p ? `<p class="small">Op de factuur: <b>pakbon ${esc(p.pb)}</b> · ${rbC.fmtDag(p.d)} · factuur ${esc(p.fnr)}</p><button class="btn sec sm" id="vuOnt">Hoort er niet bij: ontkoppelen</button>` : `<p class="small">${k.length ? 'Nog niet aan een pakbon op de factuur gekoppeld.' : 'Geen pakbon op de ingelezen facturen rond deze datum.'}</p>${k.length ? `<button class="btn sec sm" id="vuKies">Kies de pakbon (${k.length})</button>` : ''}`)
      + (s && vuFout(s) && s.v > 0.005 && geld ? `<button class="btn ${o.vt ? 'sec' : ''}" id="vuVt" style="width:100%;margin-top:8px">${o.vt ? '✓ Nagekeken · tik om terug te zetten' : '✓ Bon klopt, Versunie fout'}</button><p class="small">${o.cl ? `📨 Geclaimd op ${rbC.fmtDag(o.cl)}` : 'Leg de scan naast de cijfers. Klopt de bon, tik dan hierboven: dan gaat hij mee in het claimrapport.'}</p>` : '');
    if (rb$('#vuOnt')) rb$('#vuOnt').onclick = () => { (b.pbNee = b.pbNee || []).push(b.pb); delete b.pb; toon(); };
    if (rb$('#vuKies')) rb$('#vuKies').onclick = () => rbSheet(`<h2 style="margin:0 0 6px">Welke pakbon hoort bij deze bon?</h2>${k.map(([q]) => `<div class="rbrij"><span class="rbtx"><b>Pakbon ${esc(q.pb)} · ${rbC.fmtDag(q.d)}</b><small>${vuInh(q.n)}</small></span><button class="btn sm" data-kpb="${esc(q.pb)}">Kies</button></div>`).join('')}<button class="btn sec" data-x style="width:100%;margin-top:8px">Annuleren</button>`, (ev, ov) => { const x = ev.target.closest('[data-kpb]'); if (x) { ov.remove(); b.pb = x.dataset.kpb; toon(); } });
    if (rb$('#vuVt')) rb$('#vuVt').onclick = () => { if (o.vt) delete o.vt; else o.vt = rbC.today(); vuBewaar(); toast(o.vt ? '✓ Nagekeken: gaat mee in het claimrapport' : 'Niet meer nagekeken'); vuPbHtml(); }; };
  v.querySelectorAll('[data-vf]').forEach(i => i.oninput = () => { i.classList.remove('vcz', 'vct'); i.parentElement.querySelector('.vctx')?.remove(); lees(); toon(); }); rb$('#vuDat').onchange = () => { lees(); toon(); }; if (rb$('#vuDatV')) rb$('#vuDatV').onclick = ev => { rb$('#vuDat').value = ev.target.dataset.d; ev.target.remove(); lees(); toon(); }; toon();
  if (rb$('.rbscan')) rb$('.rbscan').onclick = () => rb$('.rbscan').classList.toggle('groot');
  const klaar = () => { if (e.rij) { vuRij.shift(); vuUi.n = (vuUi.n || 0) + 1; rbIset('vurij', vuRij); } vuUi.ed = e.rij && vuRij.length ? Object.assign({ i: -1 }, vuRij[0], { b: Object.assign({ n: {} }, vuRij[0].b), rij: 1 }) : null; renderVu(); window.scrollTo(0, 0); };
  rb$('#vuTerug').onclick = () => { vuUi.ed = null; renderVu(); }; if (rb$('#vuSkip')) rb$('#vuSkip').onclick = klaar;
  if (rb$('#vuDel')) rb$('#vuDel').onclick = async () => { if (!await rbVraag('Bon verwijderen?', `${esc(b.nr || 'Deze bon')} verdwijnt uit de lijst.`, 'Verwijderen')) return; const o = VU.bonnen.splice(e.i, 1)[0]; if (o && o.nr) { rbIdel('vuscan:' + o.nr); if (o.wolk && db?.retourWeg) db.retourWeg(vuPad(o.nr)).catch(() => { }); } vuBewaar(); vuUi.ed = null; renderVu(); };
  rb$('#vuSla').onclick = async () => { lees(); if (!b.nr) return toast('Vul het retourbonnummer in'); let i = e.i; const j = VU.bonnen.findIndex((x, y) => y !== e.i && x.nr === b.nr);
    if (j >= 0) { if (!await rbVraag('Bon staat er al', `${esc(b.nr)} staat al in de lijst. Wat je nu invult komt ervoor in de plaats.`, 'Vervangen', 'Terug')) return; if (i >= 0) VU.bonnen.splice(i, 1); i = VU.bonnen.findIndex(x => x.nr === b.nr); }
    const o = i >= 0 ? VU.bonnen[i] : null; if (o) { for (const k of ['vt', 'cl']) if (o[k]) b[k] = o[k]; else delete b[k]; if (b.vt && JSON.stringify(o.n || {}) !== JSON.stringify(b.n)) delete b.vt; /* aantallen gewijzigd = opnieuw nakijken */
      if (o.nr !== b.nr) { delete b.wolk; if (o.scan && !e.img) { const x = await vuScan(o.nr); if (x) { e.img = x; rbIdel('vuscan:' + o.nr); if (o.wolk && db?.retourWeg) db.retourWeg(vuPad(o.nr)).catch(() => { }); } else delete b.scan; } } } if (e.img) { await rbIset('vuscan:' + b.nr, e.img); b.scan = 1; if (!o || o.nr !== b.nr) delete b.wolk; }
    if (e.lz) { vcLeer(e.lz, b.n); e.lz = null; }
    if (i >= 0) VU.bonnen[i] = b; else VU.bonnen.push(b); vuKoppel(vuPakbon()); vuBewaar(); toast('✓ ' + b.nr + ' opgeslagen'); klaar(); vuWolk(); };
}

async function vuClaim() {
  const P = vuPakbon(), A = VU.bonnen.map(b => [b, vuSt(b, P)]).filter(([, s]) => vuFout(s) && s.v > 0.005), L = A.filter(([b]) => b.vt), od = L.filter(([b]) => b.cl).length, som = L.reduce((t, [, s]) => t + s.v, 0);
  if (!L.length) return rbSheet(`<h2 style="margin:0">📄 Claimrapport</h2><p class="hulptekst">Kijk eerst de foute bonnen na: open een bon met ✕, leg de scan naast de cijfers en tik <b>✓ Bon klopt, Versunie fout</b>. Alleen nagekeken bonnen gaan mee.<br>Nog na te kijken: <b>${A.length}</b>.</p><button class="btn" data-x style="width:100%">Begrepen</button>`);
  rbSheet(`<h2 style="margin:0 0 6px">📄 Claimrapport voor Versunie</h2><p class="small"><b>${L.length}</b> ${L.length === 1 ? 'bon' : 'bonnen'} · <b>${rbEuro(som)}</b>${od ? ` · waarvan ${od} eerder geclaimd` : ''}${A.length > L.length ? `<br>${A.length - L.length} nog niet nagekeken: gaan niet mee` : ''}</p>
    <div class="f"><label>Klantnummer</label><input id="vcK" type="text" inputmode="numeric" value="${esc(VU.klant || '8924')}"></div><label class="belrij"><input type="checkbox" id="vcScan" checked style="width:24px;height:24px;flex:none"><span>Scans van de bonnen erbij</span></label>
    <button class="btn" id="vcGo" style="width:100%;margin-top:8px">Rapport maken en delen</button><button class="btn sec" data-x style="width:100%;margin-top:8px">Annuleren</button>`, async (ev, o) => {
    if (ev.target.id !== 'vcGo') return; const k = ev.target; VU.klant = o.querySelector('#vcK').value.replace(/\D/g, ''); k.disabled = true; k.textContent = 'Rapport maken…';
    try { const f = await vuClaimPdf(L, o.querySelector('#vcScan').checked); o.remove(); const mk = () => { const nu = rbC.today(); L.forEach(([b]) => b.cl = nu); vuBewaar(); if (vuOpen()) renderVu(); toast(`📨 ${L.length} ${L.length === 1 ? 'bon' : 'bonnen'} op geclaimd gezet`); };
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: f.name }); mk(); } catch (e) { if (e.name !== 'AbortError') toast('Delen lukte niet: ' + e.message); } return; }
      const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); mk(); }
    catch (e) { k.disabled = false; k.textContent = 'Rapport maken en delen'; toast('Rapport maken mislukt: ' + e.message, 6000); } });
}
async function vuClaimPdf(L, sc) {
  await laadPdf(); const { jsPDF } = window.jspdf, d = new jsPDF({ unit: 'mm', format: 'a4' }), M = 15, BR = 180; let y = M;
  const tx = (t, o = {}) => { const z = o.s || 10, r = d.splitTextToSize(String(t), BR); d.setFont('helvetica', o.b ? 'bold' : 'normal'); d.setFontSize(z); d.setTextColor(o.c || '#000000'); if (y + r.length * z * 0.42 > 297 - M) { d.addPage(); y = M; } d.text(r, M, y + z * 0.35); y += r.length * z * 0.42 + (o.na ?? 1.5); };
  const ds = L.map(([b]) => b.d).filter(Boolean).sort(), tot = L.reduce((t, [, s]) => t + s.v, 0);
  tx('Claim retouremballage Versunie', { s: 18, b: 1, na: 3 }); tx(`${winkelNaam()}${VU.klant ? ' · klantnummer ' + VU.klant : ''}`, { s: 11 });
  tx(`Datum ${vuDat(rbC.today())}${ds.length ? ` · retourbonnen van ${vuDat(ds[0])} t/m ${vuDat(ds[ds.length - 1])}` : ''}`, { s: 11, na: 4 });
  tx(`Te weinig gecrediteerd: ${rbEuro(tot)} (${L.length} ${L.length === 1 ? 'retourbon' : 'retourbonnen'})`, { s: 14, b: 1, na: 4 });
  for (const [b, s] of L) { tx(`Retourbon ${b.nr} · ${vuDat(b.d)} · ${s.p ? `pakbon ${s.p.pb} (factuur ${s.p.fnr})` : 'staat op geen enkele factuur'} · ${rbEuro(s.v)} te weinig`, { b: 1, na: 0.5 });
    tx(s.dif ? s.dif.map(([t, x, y2]) => `${t}: bon ${x}, gecrediteerd ${y2}`).join(' · ') : vuInh(b.n).replace(/&amp;/g, '&'), { c: '#444444', na: 3 }); }
  if (sc) for (const [b, s] of L) { const img = await vuScan(b.nr); if (!img) continue; d.addPage(); y = M; tx(`Retourbon ${b.nr} · ${vuDat(b.d)} · ${rbEuro(s.v)} te weinig`, { s: 12, b: 1, na: 3 });
    const im = new Image(); im.src = img; await im.decode(); let w = BR, h = BR * im.height / im.width; if (h > 297 - y - M) { h = 297 - y - M; w = h * im.width / im.height; } d.addImage(img, 'JPEG', M, y, w, h); }
  return new File([d.output('blob')], `Claim retouremballage Versunie ${winkelNaam()} ${rbC.today()}.pdf`, { type: 'application/pdf' });
}
/* 11.53: tik in een getalvakje = hele getal selecteren, typen vervangt het */
document.addEventListener('focusin',e=>{const t=e.target;if(t&&t.matches&&t.matches(':is(#vuView,#rbView) input[inputmode="numeric"]'))setTimeout(()=>{try{t.setSelectionRange(0,t.value.length)}catch(x){try{t.select()}catch(y){}}},0)});

/* 11.77: gefactureerde artikelen van Versunie per leverdatum, voor Bestellen › Levering (alleen wie facturen mag zien) */
window.waVuArt = dag => { try { if (!betalenMag()) return null; vuLaad(); const r = []; for (const [nr, f] of Object.entries(VU.fact)) if (f && !f.cr && Array.isArray(f.a)) for (const x of f.a) if (x[0] === dag) r.push({ f: nr, nr: x[1], n: x[2], oms: x[3] }); return r; } catch (e) { return null; } };
