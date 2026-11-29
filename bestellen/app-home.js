/* ---------- weergave ---------- */
// Inklapbaar blok; open/dicht wordt onthouden tot de app sluit
const klap = (k, kop, inh) => `<details class="klap" data-k="${esc(k)}" ${(ui.klap || {})[k] ? 'open' : ''}><summary>${kop}</summary>${inh}</details>`;
document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.klap')) (ui.klap = ui.klap || {})[d.dataset.k] = d.open; }, true);
// 1.69: nooit verder scrollen dan de pagina lang is (anders gaat de onderste balk op de iPhone zweven)
const maxY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
const rechtZetten = () => { if (window.scrollY > maxY()) window.scrollTo(0, maxY()); else if (window.scrollY > 0) window.scrollTo(0, window.scrollY); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(rechtZetten, 300); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => setTimeout(rechtZetten, 100));
function render(soft) {
  if (!M) return; const sl = schermSleutel(), zelfde = sl === scrollSleutel, doelY = zelfde ? window.scrollY : (SCROLL[sl] || 0); scrollSleutel = ''; window.__doelY = doelY;
  renderScherm(soft); telGebruik();
  scrollSleutel = sl; if (!BESTEL_OD.includes(ui.tab)) window.scrollTo(0, Math.min(doelY, maxY())); SCROLL[sl] = window.scrollY; plekBewaar();
}
function renderScherm(soft) {
  const kan = { agf: mag('o_agf'), vers: mag('o_vers'), brood: mag('o_brood'), diep: mag('o_diep'), kw: mag('o_kw'), gm: mag('o_kw'), overig: mag('o_overig'), beheer: mag('upload') || mag('instellingen'), medewerkers: mag('team'), mwedit: mag('team'), winkel: mag('team'), vandaag: mag('team'), export: mag('upload') || mag('bestellen'), hoegoed: mag('bestellen'), rapport: kantoorMag(), gebruik: kantoorMag(), leverancier: mag('bestellen') || mag('afvinken'), acties: mag('bestellen') };
  if (ui.tab in kan && !kan[ui.tab]) ui.tab = 'home';
  document.querySelectorAll('nav.tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === (ui.tab === 'home' ? 'home' : ui.tab === 'taken' ? 'taken' : ui.tab === 'tellen' ? 'tellen' : ui.tab === 'meer' || MEER_SUB.includes(ui.tab) ? 'meer' : '')); if (b.dataset.t === 'tellen') b.classList.toggle('hide', !mag('tellen')); });
  const v = $('#view'); if (!v) return;
  v.onclick = null; v.onchange = null;
  kop(); oefenBalk();
  if (ui.tab === 'home') renderHome();
  else if (BESTEL_OD.includes(ui.tab)) renderLijst(ui.tab, soft);
  else if (ui.tab === 'overig') renderOverig(soft);
  else if (ui.tab === 'assort') renderAssort();
  else if (ui.tab === 'beheer') renderBeheer();
  else if (ui.tab === 'meer') renderMeer();
  else if (ui.tab === 'medewerkers') renderMedewerkers();
  else if (ui.tab === 'mwedit') renderMwEdit();
  else if (ui.tab === 'winkel') renderWinkel();
  else if (ui.tab === 'meldingen') renderMeldingen();
  else if (ui.tab === 'appinst') renderAppInst();
  else if (ui.tab === 'vandaag') renderVandaag();
  else if (ui.tab === 'export') renderExport();
  else if (ui.tab === 'uitleg') renderUitleg();
  else if (ui.tab === 'route') renderRoute();
  else if (ui.tab === 'rapport') renderRapport();
  else if (ui.tab === 'gebruik') renderGebruik();
  else if (ui.tab === 'hoegoed') renderHoeGoed();
  else if (ui.tab === 'leverancier') renderLeverancier();
  else if (ui.tab === 'levering') renderLevering();
  else if (ui.tab === 'eerder') renderEerder();
  else if (ui.tab === 'retour') renderRetour();
  else if (ui.tab === 'karren') renderKarren();
  else if (ui.tab === 'acties') renderActies();
  else if (ui.tab === 'tafels') renderTafels();
  else if (ui.tab === 'kwacties') renderKwActies();
  else if (ui.tab === 'taken') renderTaken();
  else if (ui.tab === 'tellen') renderTellen();
  if (ui.tab === 'tafels' || ui.tab === 'kwacties') plekSegment();
}
function groet() { const h = new Date().getHours(); return h < 6 ? 'Goedenacht' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond'; }
function kop() {
  const bron = isKw(ui.tab) ? 'kw' : 'vers'; const b = S.boeken[bron];
  const d = new Date(); const datum = `${C.DAGNAAM[C.wd(C.today())]} ${d.getDate()} ${['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][d.getMonth()]}`;
  const boekTxt = isKw(ui.tab) ? (b ? `Bestelboek Van Tol${b.datum ? ' · ' + C.fmtDag(b.datum) : ''}` : 'Bestelboek Van Tol') : (b ? `Bestelboek Versunie · week ${b.week || '?'}` : 'Bestelboek Versunie');
  let t = { retour: ['Retourbonnen', 'Karren en kratten retour naar Van Tol'], karren: ['Karren tellen', 'Karren en planken in de winkel'], eerder: ['Eerdere bestellingen', 'Wat er per besteldag besteld is'], rapport: ['Rapporten', 'Vorige week, advies en acties'], gebruik: ['Wat wordt gebruikt', 'Hoe vaak elk scherm geopend wordt'], taken: ['Taken', ''], tellen: ['Tellen', ''], route: ['Looproute', ''], tafels: ['Actie planning', 'Vers-acties op de koeltafels'], kwacties: ['Actie planning', 'KW-acties op de koppen'], home: [`${groet()}, ${mijnNaam()}`, datum + (winkels.length > 1 && WINKEL ? ' · ' + WINKEL.naam : '')], agf: ['AGF', boekTxt], vers: ['Vers', boekTxt], brood: ['Brood', boekTxt], diep: ['Diepvries', boekTxt], kw: ['KW', boekTxt], gm: ['Geneesmiddelen', boekTxt], overig: ['Overig', 'Andere leveranciers en in/out. Alleen verwachte verkoop.'], assort: ['Assortiment', 'Nieuw, uit, gesaneerd en opgenomen'], beheer: [ui.bsub === 'brood' ? 'Brood Opzet koppelen' : ui.bsub ? (BEHEER_SEC.find(x => x[0] === ui.bsub) || [])[2] || 'Kantoor' : 'Kantoor', ''], meer: ['Meer', `${mijnNaam()} · ${isBeheer() ? 'beheerder' : 'medewerker'}`], medewerkers: ['Medewerkers', 'Namen, pincodes en rechten'], mwedit: ['Rechten', ''], winkel: ['Winkel', (WINKEL && WINKEL.naam) || ''], meldingen: ['Pushmeldingen', 'Op dit toestel'], appinst: ['App-instellingen', 'Alleen voor jou'], vandaag: ['Wie deed wat', 'Per dag wat er is gedaan'], export: ['Exporteren', 'Naar Excel'], uitleg: ['Uitleg', 'Hoe de app werkt'], hoegoed: ['Hoe goed was het advies', 'Advies, besteld en verkocht per week'], leverancier: ['Overtypen', 'Per leverancier, voor de terminal'], levering: ['Leverdag-check', 'Afvinken bij het uitpakken'], acties: ['Actie planning', '3 · Bestellen voor de actieweek'], tafels: ['Actie planning', ui.tafel && S.tafels[ui.tafel] ? 'Vers · week ' + +tafelWeek().split('-')[1] : 'Vers-acties op de koeltafels'] }[ui.tab] || ['', ''];
  if (ui.tab === 'mwedit') { const m = mwLijst().find(x => x.id === ui.mwId); t[1] = m ? m.naam : ''; }
  if (ui.tab === 'meer' && ui.meerG) { const g = MEER_GROEPEN.find(x => x[0] === ui.meerG); if (g) t = [g[2], g[3]]; }
  $('#kopG').classList.add('hide');
  $('#kop').classList.toggle('sub', ui.tab !== 'home'); $('#terugB').classList.toggle('hide', ui.tab === 'home' || ui.tab === 'taken' || ui.tab === 'tellen' || BESTEL_OD.includes(ui.tab) || (ui.tab === 'meer' && !ui.meerG)); { const hb = $('#hulpB'); if (hb) hb.classList.remove('hide'); }
  belTel();
  const gNaam = g => '‹ ' + ((MEER_GROEPEN.find(x => x[0] === g) || [])[2] || 'Meer');
  $('#terugB').textContent = ui.tab === 'acties' ? '‹ Actie planning' : ui.tab === 'tafels' && ui.tafel ? '‹ Alle tafels' : ui.tab === 'meer' ? (KANTOOR_G.includes(ui.meerG) ? '‹ Kantoor' : '‹ Meer') : ui.tab === 'beheer' ? gNaam(BSUB_GROEP[ui.bsub] || 'data') : ui.tab !== 'mwedit' && MEER_SUB.includes(ui.tab) && ui.meerG ? gNaam(ui.meerG) : ui.tab === 'eerder' && ui.eTerug ? '‹ ' + OD_NM[ui.eTerug] : ui.tab === 'mwedit' ? '‹ Medewerkers' : ui.tab === 'tafels' && ui.tafel ? '‹ Alle tafels' :  MEER_SUB.includes(ui.tab) ? '‹ Meer' : '‹ Home';
  $('#kopT').textContent = t[0]; if (BESTEL_OD.includes(ui.tab)) $('#kopS').innerHTML = lijstKopTekst(ui.tab, t[1]); else $('#kopS').textContent = t[1];
  const wb = $('#wieB'); wb.classList.add('hide'); if (mw) wb.textContent = `👤 ${mw.naam} ⇄`;
  $('.koplogo').src = logoSrc();
}

/* ---------- home ---------- */
const TEGELS = ONDERDELEN.map(o => [o[0], o[1]]).concat([['plekken', 'Actie planning'], ['assort', 'Assortiment']]);
const ICOON = Object.assign(Object.fromEntries(ONDERDELEN.map(o => [o[0], o[2]])), { plekken: '📅', tafels: '🗂️', kwacties: '📣', assort: '🔄', beheer: '⚙️' });
function bronVan(od) { return isKw(od) ? 'kw' : 'vers'; }
function bestelStatus(od) {
  if (!S.boeken[bronVan(od)]) return { titel: 'Nog geen bestelboek', sub: mag('upload') ? 'Upload via Kantoor' : 'Beheerder uploadt het boek' };
  const cur = besteldag(od).cur; if (!cur) return { titel: 'Geen besteldag', sub: '' };
  const st = voortgang(od, cur);
  if (cur.besteldag < C.today()) { const sl = voortgang(od, cur, true); return { titel: `Nog open voor ${C.DAGEN[C.wd(cur.L)]}`, sub: `${sl.open ? `nog ${sl.open} te gaan` : 'alles besteld'} · bestelling ${C.DAGEN[C.wd(cur.besteldag)]}`, actief: sl.open > 0 }; }
  const dag = cur.besteldag === C.today() ? 'Vandaag bestellen' : `Bestellen ${C.fmtDag(cur.besteldag)}`;
  const dl = odDeadline(od, cur); return { titel: dag, sub: st.open ? `${st.open} te doen${dl ? ` · vóór ${dl.dag === C.today() ? '' : C.DAGEN[C.wd(dl.dag)] + ' '}${dl.t}` : ''}` : '✓ alles besteld', actief: cur.besteldag === C.today() && st.open > 0 };
}
function voortgang(od, bd, lopend) {
  let advies = 0, open = 0, nodigN = 0; const nu = nuTs();
  for (const a of lijstArtikelen(od)) {
    if (a.uit || assStatus(a) !== 'in') continue;
    if (lopend) { const dg = dlArt(a, bd); if (bd.besteldag < C.today() ? !(dg && dg.ts > nu) : dg && dg.ts < nu) continue; }
    const be = S.bestel[a.key + '|' + bd.besteldag];
    const ad = C.advies(M, a.key, bd, vrVan(a.key), bestellingenVan(a.key));
    if (ad.adv) advies++;
    const nodig = be && be.aantal !== null && be.aantal !== undefined ? be.aantal > 0 : ad.adv > 0;
    if (nodig) nodigN++;
    if (nodig && !(be && be.besteld)) open++;
  }
  return { advies, open, nodig: nodigN };
}
function homeIndeling() { const l = ls.get('cba-home'); const alle = TEGELS.map(t => t[0]); if (!l) return alle.map(k => ({ k, aan: true })); const out = l.filter(x => alle.includes(x.k)); alle.forEach(k => { if (!out.some(x => x.k === k)) out.push({ k, aan: true }); }); return out; }
function tegelZichtbaar(k) { if (beginner()) return BESTEL_OD.includes(k) && mag('o_' + k); if (k === 'plekken') return mag('tafels') || tafelLijst().length > 0 || (mag('o_kw') && (magKwPlan() || Object.keys(S.kwplan || {}).length > 0)); if (k === 'assort') { const t = assortTelling(); return mag('saneren') || ((mag('schap') || isBeheer()) && (t.nieuw + t.uit + t.san > 0)); } if (k === 'kwacties') return mag('o_kw'); return k === 'assort' || k === 'tafels' || (k === 'beheer' ? mag('upload') || mag('instellingen') : mag('o_' + k)); }
function feestdagVoorstel() {
  if (!M) return '';
  for (let i = 0; i <= 21; i++) {
    const d = C.add(C.today(), i); const b = M.bijz[d];
    if (!b || b.voor || b.eigen || ls.get('cba-fd-' + W + '-' + d)) continue;
    const kan = mag('instellingen');
    return `<div class="banner"><h3><span>${esc(b.naam)} · ${C.fmtDag(d)}</span></h3><div class="sub">${i === 0 ? 'Vandaag' : `Over ${i} dag${i === 1 ? '' : 'en'}`}. ${kan ? 'Hoe is de winkel open?' : 'Vraag de beheerder de openingstijden in te stellen.'}</div>
    ${kan ? `<div class="row" style="margin-top:8px"><button class="btn sm sec" data-fd="${d}" data-s="normaal">Normaal open</button><button class="btn sm sec" data-fd="${d}" data-s="aangepast">Aangepaste tijden</button><button class="btn sm sec" data-fd="${d}" data-s="gesloten">Gesloten</button></div>` : ''}<button class="link" data-fdx="${d}">Later</button></div>`;
  }
  return '';
}
function renderHome() {
  const v = $('#view'), lijsten = BESTEL_OD.filter(od => mag('o_' + od));
  v.innerHTML = takenHomeHtml() + homeZoekHtml() + (lijsten.length ? `<div class="blk alleLijsten"><h2>Alle lijsten</h2><div class="lijstgrid">${lijsten.map(od => `<button class="lijstknop" data-ga="${od}"><span>${(ONDERDELEN.find(o => o[0] === od) || [])[2] || '🛒'}</span>${esc(odNaam(od))}</button>`).join('')}</div></div>` : '') + (kantoorMag() ? feestdagVoorstel() : '');
  v.querySelectorAll('.lijstknop').forEach(b => b.onclick = () => ga(b.dataset.ga));
  homeEvents(v); takenHomeEvents(v);
  v.querySelectorAll('[data-fd]').forEach(b => b.onclick = () => { const d = b.dataset.fd, s = b.dataset.s, bz = M.bijz[d]; const row = { dag: d, naam: bz.naam, soort: s, open: s === 'aangepast' ? (M.st.open[C.wd(d)][0] || '08:00') : null, dicht: s === 'aangepast' ? '16:00' : null }; saveAgenda(row).then(() => { if (s === 'aangepast') toast('Pas de tijden aan onder Beheer → Feestdagen', 4000); }); });
  v.querySelectorAll('[data-fdx]').forEach(b => b.onclick = () => { ls.set('cba-fd-' + W + '-' + b.dataset.fdx, 1); render(); });
}

/* ---------- onderdelen en assortiment ---------- */
let odCache = null;
function onderdeelVan(a) {
  if (a.eigen) return a.od;
  if (a.bron === 'kw') return GM_GROEP().some(g => (a.groep || '').startsWith(g)) ? 'gm' : 'kw';
  const b = S.boeken.vers; const ov = (S.inst && S.inst.onderdelen) || {};
  if (ov[a.groep]) return ov[a.groep];
  if (!odCache || odCache.b !== b) odCache = { b, m: C.standaardOnderdelen(b ? b.artikelen.map(x => x.groep) : []) };
  return odCache.m[a.groep] || 'vers';
}
let verkochtCache = null;
function recentVerkocht(key) {
  if (!verkochtCache || verkochtCache.M !== M) verkochtCache = { M, s: {} };
  if (key in verkochtCache.s) return verkochtCache.s[key];
  const k = M.keys[key]; let r = false;
  if (k) for (let i = Math.max(0, M.N - 56); i < M.N; i++) if (k.q[i] || k.g[i]) { r = true; break; }
  return (verkochtCache.s[key] = r);
}
function assStatus(a) {
  const r = S.assort[a.key];
  if (r && r.status === 'gesaneerd') return 'gesaneerd';
  if (r && r.status === 'in') return 'in';
  if (r && r.status === 'uit') return 'niet';
  if (a.eigen) return 'in';
  return recentVerkocht(a.key) || a.nieuw ? 'in' : 'niet';
}
function assortTelling() {
  let nieuw = 0, uit = 0, san = 0;
  for (const bron of ['vers', 'kw']) { const bk = S.boeken[bron]; if (!bk) continue; nieuw += (bk.nieuw || []).length; uit += (bk.uit || []).filter(a => !a.arch && !S.schapOk.has(bron + ':' + a.nr)).length; }
  for (const k in S.assort) { const r = S.assort[k]; if (r.status === 'gesaneerd' && !r.schap_ok && M.art[k]) san++; if (r.status === 'in' && r.opgenomen && !r.schap_ok && M.art[k]) nieuw++; }
  return { nieuw, uit, san };
}
function zetAssort(a, status, extra) {
  const oud = Object.assign({ status: null, schap_ok: false, opgenomen: false }, S.assort[a.key] || {});
  const row = Object.assign({ bron: a.bron, nr: a.nr, status, sinds: C.today(), door: mijnNaam(), opgenomen: status === 'in', schap_ok: false }, extra || {});
  write('assortiment', [row]);
  return () => write('assortiment', [{ bron: a.bron, nr: a.nr, status: oud.status, sinds: oud.sinds || null, door: oud.door || null, opgenomen: !!oud.opgenomen, schap_ok: !!oud.schap_ok }]);
}
function renderAssort() {
  const v = $('#view'); let h = '';
  const kanSchap = mag('schap'), kanSan = mag('saneren');
  for (const od of BESTEL_OD) {
    if (!mag('o_' + od)) continue; const bron = bronVan(od); const b = S.boeken[bron]; if (!b) continue;
    const inOd = a => a && onderdeelVan(a) === od;
    const nieuw = (b.nieuw || []).map(nr => M.art[bron + ':' + nr]).filter(inOd);
    const uit = (b.uit || []).filter(a => !a.arch && !S.schapOk.has(bron + ':' + a.nr)).map(a => M.art[bron + ':' + a.nr] || Object.assign({ key: bron + ':' + a.nr, bron }, a)).filter(inOd);
    const san = Object.values(S.assort).filter(r => r.bron === bron && r.status === 'gesaneerd' && !r.schap_ok).map(r => M.art[r.bron + ':' + r.nr]).filter(inOd);
    const opg = Object.values(S.assort).filter(r => r.bron === bron && r.status === 'in' && r.opgenomen && !r.schap_ok).map(r => M.art[r.bron + ':' + r.nr]).filter(inOd);
    if (!nieuw.length && !uit.length && !san.length && !opg.length) continue;
    h += `<div class="grp"><span>${odNaam(od)}</span><small>${nieuw.length + opg.length} nieuw · ${uit.length + san.length} eruit</small></div><div class="card laatste">`;
    const rij = (a, knop) => `<div class="it"><span>${esc(a.naam)} <span class="small">${esc(a.nr)}${a.groep ? ' · ' + esc(a.groep) : ''}</span></span>${knop}</div>`;
    if (nieuw.length) h += `<b style="color:var(--groen)">Nieuw in het bestelboek</b><div class="list">${nieuw.map(a => rij(a, `<button class="btn sm sec" data-open="${od}|${a.nr}">Bekijk</button>`)).join('')}</div>`;
    if (opg.length) h += `<b style="color:var(--groen);display:block;margin-top:10px">Opgenomen in assortiment – schapplek maken</b><div class="list">${opg.map(a => rij(a, kanSchap ? `<button class="btn sm" data-sok="${a.key}">Schap klaar</button>` : '')).join('')}</div>`;
    if (uit.length) h += `<b style="color:var(--rood);display:block;margin-top:10px">Uit het bestelboek – schap opnieuw indelen</b><div class="list">${uit.map(a => rij(a, kanSchap ? `<button class="btn sm" data-ok="${bron}|${a.nr}">Schap klaar</button>` : '')).join('')}</div>`;
    if (san.length) h += `<b style="color:var(--rood);display:block;margin-top:10px">Gesaneerd – schap opnieuw indelen</b><div class="list">${san.map(a => { const r = S.assort[a.key]; return rij(a, `<span class="small">${ini(r.door)} ${r.sinds ? C.fmtDag(r.sinds) : ''}</span>${kanSchap ? `<button class="btn sm" data-sok="${a.key}">Schap klaar</button>` : ''}`); }).join('')}</div>`;
    h += '</div>';
  }
  h += prijsHtml();
  if (!h) h = '<div class="empty">Geen wijzigingen in het assortiment.</div>';
  h += nieuweProducten();
  v.innerHTML = h;
  v.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const [od, nr] = b.dataset.open.split('|'); ui.tab = od; ui.q = nr; ui.fAlles = true; render(); window.scrollTo(0, 0); });
  v.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { const [bron, nr] = b.dataset.ok.split('|'); write('schap_ok', [{ bron, nr, ok: true, door: mijnNaam() }]); log('schap', `Schap aangepast: ${(M.art[bron + ':' + nr] || {}).naam || nr}`); ongedaan('Schap klaar', () => write('schap_ok', [{ bron, nr, ok: false }])); render(); });
  prijsEvents(v);
  v.querySelectorAll('[data-sok]').forEach(b => b.onclick = () => { const a = M.art[b.dataset.sok]; const r = S.assort[a.key]; const terug = zetAssort(a, r.status, { schap_ok: true, opgenomen: r.opgenomen, sinds: r.sinds, door: r.door }); log('schap', `Schap aangepast: ${a.naam}`); ongedaan('Schap klaar', terug); render(); });
}
function nieuweProducten() {
  const lijst = Object.values(M.art).filter(a => mag('o_' + onderdeelVan(a)) && (a.nieuw || (S.assort[a.key] && S.assort[a.key].opgenomen && S.assort[a.key].status === 'in')) && M.keys[a.key]);
  if (!lijst.length) return '';
  const mon = C.monday(C.today()); const weken = [5, 4, 3, 2, 1, 0].map(w => C.add(mon, -7 * w));
  const rows = lijst.map(a => { const k = M.keys[a.key]; const tot = weken.map(m => { let s = 0, any = false; for (let d = 0; d < 7; d++) { const i = C.idx(M, C.add(m, d)); if (i >= 0 && i < M.N && M.heeftData[i]) { s += k.v[i]; any = true; } } return any ? s : null; }); return { a, tot }; });
  return `<div class="grp"><span>Nieuwe producten volgen</span><small>${rows.length}</small></div><div class="card laatste tabelscroll"><table class="wk"><tr><th style="text-align:left">Artikel</th>${weken.map(m => `<th>wk ${C.isoWeek(m).w}</th>`).join('')}</tr>${rows.map(r => `<tr><td class="l" style="width:auto;color:var(--tekst);font-size:12px">${esc(r.a.naam)}</td>${r.tot.map(t => `<td>${t === null ? '' : C.fmt(t)}</td>`).join('')}</tr>`).join('')}</table><div class="hint">Verkoop per week sinds het artikel nieuw is of is opgenomen.</div></div>`;
}

/* ---------- ongedaan maken en bevestigen ---------- */
function ongedaan(tekst, fn) {
  const oud = $('#undoBalk'); if (oud) oud.remove(); const fl = $('#flits'); if (fl) fl.className = 'flits';
  const b = document.createElement('div'); b.id = 'undoBalk'; b.className = 'undobalk'; b.innerHTML = `<span>✓ ${esc(tekst)}</span><button>Ongedaan maken</button>`;
  b.querySelector('button').onclick = () => { b.remove(); fn(); toast('Teruggedraaid'); setTimeout(() => render(true), 50); };
  document.body.appendChild(b); clearTimeout(ongedaan._t); ongedaan._t = setTimeout(() => b.remove(), 4000);
}
function bevestig(titel, tekst, ja, nee) {
  return new Promise(res => { const ov = sheet(`<h2 style="margin:0">${titel}</h2><div class="hulptekst">${tekst}</div><div class="row"><button class="btn sec" data-nee style="flex:1">${nee || 'Annuleren'}</button><button class="btn" data-ja style="flex:1">${ja || 'Ja'}</button></div>`, (e, o) => { if (e.target.dataset.ja !== undefined) { o.remove(); res(true); } if (e.target.dataset.nee !== undefined) { o.remove(); res(false); } }); ov.addEventListener('click', e => { if (e.target === ov) res(false); }); });
}

/* ---------- meer ---------- */
function pinWijzigen() {
  sheet(`<h2 style="margin:0">Pincode wijzigen</h2><div class="form"><label>Huidige pincode</label><input type="password" id="pw0" inputmode="numeric" maxlength="4" class="codeveld"><label>Nieuwe pincode</label><input type="password" id="pw1" inputmode="numeric" maxlength="4" class="codeveld"><label>Herhaal nieuwe pincode</label><input type="password" id="pw2" inputmode="numeric" maxlength="4" class="codeveld"><div class="msg" id="pwM"></div><div class="row"><button class="btn sec" data-x style="flex:1">Annuleren</button><button class="btn" data-pw style="flex:1">Opslaan</button></div></div>${kanFace() ? `<h2 style="margin:18px 0 0">Face ID</h2><p class="small">${faceCfg(mw.id) ? 'Face ID staat aan op dit toestel. Je kunt ook altijd met je pincode inloggen.' : 'Log in met je gezicht in plaats van je pincode. Alleen voor jou, op dit toestel.'}</p><button class="btn ${faceCfg(mw.id) ? 'sec' : ''}" data-face>${faceCfg(mw.id) ? 'Face ID uitzetten' : 'Face ID aanzetten'}</button>` : ''}`, async (e, ov) => {
    if (e.target.closest && e.target.closest('[data-face]')) { if (faceCfg(mw.id) && !(await bevestig('Face ID uitzetten?', 'Daarna log je op dit toestel alleen nog in met je pincode.', 'Uitzetten', 'Annuleren'))) return; ov.remove(); return faceInstellen(); }
    if (e.target.dataset.pw === undefined) return;
    const o = $('#pw0').value.trim(), n = $('#pw1').value.trim(), msg = $('#pwM');
    if (!/^\d{4}$/.test(n)) return msg.textContent = 'Een pincode bestaat uit 4 cijfers.'; if (pinZwak(n)) return msg.textContent = pinReden(n);
    if (n !== $('#pw2').value.trim()) return msg.textContent = 'De nieuwe pincodes zijn niet gelijk.';
    try { const ok = DEMO ? o === '1234' : await rpc('pin_wijzigen', { w: W, mid: mw.id, oud: o, nieuw: n }); if (!ok) return msg.textContent = 'De huidige pincode klopt niet.'; const lok = ls.get('cba-pin') || {}; lok[mw.id] = await pinHash2(mw.id, n); ls.set('cba-pin', lok); ov.remove(); toast('Pincode gewijzigd'); }
    catch (x) { msg.textContent = 'Lukt nu niet: ' + x.message; }
  });
}
/* 2.29: startcode (6 cijfers, 3 dagen, één keer) waarmee een medewerker zelf zijn eerste pincode kiest */
async function startcode(m) { let c = '123456'; if (!DEMO) { try { c = await rpc('reset_pin', { w: W, mid: m.id }); } catch (e) { return toast('Startcode maken lukte niet: ' + e.message); } if (!c) return toast(m.email ? 'Deze persoon logt in met e-mail' : 'Pincode gereset'); m.heeft_pin = false; mwOpslaan(async () => { }); }
  sheet(`<h2 style="margin:0">Startcode voor ${esc(m.naam)}</h2><p class="startcode">${esc(String(c).replace(/(\d{3})(\d{3})/, '$1 $2'))}</p><p class="small">Geef deze code persoonlijk. Bij de eerste keer inloggen tikt ${esc(m.naam)} deze code in en kiest daarna zelf een pincode. De code werkt 3 dagen en maar één keer.</p><button class="btn" data-x style="width:100%">Klaar</button>`); }
async function mwOpslaan(f) {
  await adminDo(async () => { await f(); if (!DEMO) { const r = await rest(wq('medewerkers?select=id,naam,rol,rechten,actief,heeft_pin,email&order=naam.asc')); S.medewerkers = r.filter(m => m.actief !== false); } });
}
function renderMedewerkers() {
  const v = $('#view'); const lijst = mwLijst();
  const samenvat = m => { if (m.rol === 'beheerder') return 'Beheerder · alles'; const R = Object.assign(presetRechten('medewerker'), m.rechten || {}); const od = ONDERDELEN.filter(o => R['o_' + o[0]]).map(o => o[1]); return `${m.rol === 'leider' ? 'Afdelingsleider' : 'Vakkenvuller'} · ${od.length === 6 ? 'alle onderdelen' : od.join(', ') || 'geen onderdelen'}`; };
  v.innerHTML = `<div class="blk lijstblok">${lijst.map(m => `<button class="rijknop" data-mwid="${m.id}"><span><b>${esc(m.naam)}</b><br><span class="small">${m.email ? 'Eigenaar · ' : ''}${samenvat(m)} · ${m.heeft_pin ? 'pincode ingesteld' : 'nog geen pincode'}</span></span><span class="pijl">›</span></button>`).join('') || '<div class="small" style="padding:14px 16px">Nog geen medewerkers.</div>'}</div>
  <div class="blk"><h2>Medewerker toevoegen</h2><div class="row"><input type="text" id="mwN" placeholder="Naam" style="flex:1"><button class="btn sm" id="mwAdd">Toevoegen</button></div><button class="btn sm sec" id="mwCk" style="width:100%;margin-top:10px">✅ Checklist nieuwe medewerker</button><p class="small">Nieuwe medewerkers krijgen de rechten van "Vakkenvuller". Tik daarna op de naam om ze aan te passen. Ze kiezen zelf hun pincode bij de eerste keer.</p></div>`;
  v.querySelectorAll('[data-mwid]').forEach(b => b.onclick = () => { ui.mwId = b.dataset.mwid; ga('mwedit'); });
  $('#mwAdd').onclick = () => { const n = $('#mwN').value.trim(); if (!n) return toast('Vul een naam in'); const row = { naam: n, rol: 'medewerker', rechten: presetRechten('medewerker') }; mwOpslaan(async () => { if (DEMO) DEMO_MW.push(Object.assign({ id: 'd' + Date.now(), heeft_pin: false }, row)); else { const [nw] = await rest('medewerkers', { method: 'POST', body: metW([row]), headers: { Prefer: 'return=representation' } }); row.id = nw && nw.id; } log('team', `Medewerker toegevoegd: ${n}`); }).then(() => { nieuwChecklist(n); if (row.id || DEMO) startcode(Object.assign({ naam: n }, row)); }); };
  const ck = $('#mwCk'); if (ck) ck.onclick = () => nieuwChecklist();
}
function renderMwEdit() {
  const v = $('#view'); const m = mwLijst().find(x => x.id === ui.mwId); if (!m) return ga('medewerkers');
  const R = Object.assign(presetRechten('medewerker'), m.rechten || {}); const beh = m.rol === 'beheerder';
  v.innerHTML = `<div class="blk"><h2>Snel kiezen</h2><div class="row"><button class="btn sm ${m.rol === 'medewerker' ? '' : 'sec'}" data-pre="medewerker">Vakkenvuller</button><button class="btn sm ${m.rol === 'leider' ? '' : 'sec'}" data-pre="leider">Afdelingsleider</button><button class="btn sm ${beh ? '' : 'sec'}" data-pre="beheerder">Beheerder</button></div><p class="small">${beh ? 'Een beheerder mag alles, ook op een gedeeld winkeltoestel.' : 'Pas hieronder per onderdeel aan wat deze medewerker mag.'}</p></div>
  <div class="blk"><h2>Wat de rollen mogen</h2>${[['medewerker', 'Vakkenvuller'], ['leider', 'Afdelingsleider']].map(([k, n]) => `<p class="small"><b>${n}:</b> ${RECHTEN.flatMap(g => g[1]).filter(r => PRESET[k].includes(r[0])).map(r => r[1]).join(', ')}.</p>`).join('')}<p class="small"><b>Beheerder:</b> alles.</p><p class="small">Kies een rol en zet daarna per vinkje aan of uit wat afwijkt.</p></div>
  ${RECHTEN.map(g => `<div class="blk"><h2>${g[0]} <span class="small">· ${g[1].filter(r => beh ? r[0] !== 'beginner' : R[r[0]]).length} van ${g[1].length} aan</span></h2><div class="list">${g[1].map(r => `<div class="it"><span>${r[1]}</span><input type="checkbox" class="schak" data-rt="${r[0]}" ${(beh && r[0] !== 'beginner') || (!beh && R[r[0]]) ? 'checked' : ''} ${beh ? 'disabled' : ''}></div>`).join('')}</div></div>`).join('')}
  <div class="blk"><h2>Pincode</h2><p class="small">${m.heeft_pin ? 'Pincode is ingesteld.' : 'Nog geen pincode. Maak een startcode en geef die persoonlijk aan de medewerker; daarmee kiest hij zelf een pincode.'}</p>${m.email ? '' : `<button class="btn sec" id="mwReset" style="width:100%">${m.heeft_pin ? 'Pincode resetten' : '🔑 Startcode maken'}</button>`}<button class="btn red" id="mwWeg" style="width:100%;margin-top:10px">Medewerker verwijderen</button></div>`;
  const patch = body => mwOpslaan(async () => { if (DEMO) Object.assign(m, body); else await rest(wq('medewerkers?id=eq.' + m.id), { method: 'PATCH', body, headers: { Prefer: 'return=minimal' }, noBody: true }); });
  v.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const p = b.dataset.pre; patch({ rol: p, rechten: presetRechten(p) }); log('team', `Rechten ${m.naam}: ${p}`); });
  v.querySelectorAll('[data-rt]').forEach(c => c.onchange = () => { const r = Object.assign({}, R); r[c.dataset.rt] = c.checked; patch({ rechten: r }); });
  const rs = $('#mwReset'); if (rs) rs.onclick = () => { if (m.heeft_pin && !ask('Pincode resetten? De medewerker kiest daarna met een startcode een nieuwe.')) return; startcode(m); };
  $('#mwWeg').onclick = () => { if (!ask(`${m.naam} verwijderen?`)) return; mwOpslaan(async () => { if (DEMO) DEMO_MW.splice(DEMO_MW.indexOf(m), 1); else await rest(wq('medewerkers?id=eq.' + m.id), { method: 'PATCH', body: { actief: false }, headers: { Prefer: 'return=minimal' }, noBody: true }); }).then(() => ga('medewerkers')); };
}
function codeTekst(c) { return c ? String(c).replace(/(.{4})(?=.)/g, '$1 ') : '–'; }
function renderWinkel() {
  // 2.25: de koppelcode alleen ophalen voor wie toestellen mag koppelen (niet meer in de gedeelde gegevens)
  if (!DEMO && mag('team') && !renderWinkel.bezig && Date.now() - ((S.winkel || {}).codeOm || 0) > 60000) { renderWinkel.bezig = 1; rpc('koppelcode_info', { w: W }).then(r => { S.winkel = Object.assign({}, S.winkel, { code: r && r.code, tot: r && r.tot, codeOm: Date.now() }); }).catch(() => { S.winkel = Object.assign({}, S.winkel, { codeOm: Date.now() }); }).finally(() => { renderWinkel.bezig = 0; if (ui.tab === 'winkel') renderWinkel(); }); }
  const v = $('#view'); const w = S.winkel || {}; const tot = w.tot ? new Date(w.tot) : null; const verlopen = tot && tot < new Date();
  const datum = tot ? `${tot.getDate()}-${tot.getMonth() + 1}-${tot.getFullYear()}` : '';
  let h = `<div class="blk"><h2>📱 Toestellen koppelen</h2><p class="small">Medewerkerstelefoons en de winkeltelefoon koppel je met deze code. Open Besteladvies op het toestel, kies <b>Met koppelcode</b> en vul hem in.</p><div class="koppelcode">${esc(codeTekst(w.code))}</div>
  <p class="small" style="text-align:center">${!tot || verlopen ? '<b class="rood">Geen geldige code · tik Nieuwe code</b>' : `Geldig tot ${datum} ${String(tot.getHours()).padStart(2, '0')}:${String(tot.getMinutes()).padStart(2, '0')} · <b>één keer</b> te gebruiken`} · ${w.toestellen ?? '?'} toestel${w.toestellen === 1 ? '' : 'len'} gekoppeld</p>
  <p class="small">Een code werkt één keer en hooguit 24 uur. Na het koppelen is hij op; tik dan op <b>Nieuwe code</b> voor het volgende toestel. Gekoppelde toestellen merken hier niets van.</p>
  <div class="row"><button class="btn sm" id="wVerl" style="flex:1">Nieuwe code</button><button class="btn sm sec" id="wDeel" style="flex:1">Delen</button></div>
  <button class="btn sm red" id="wNieuw" style="width:100%;margin-top:10px">Alle toestellen loskoppelen</button><p class="small">Alleen als een toestel kwijt is: alle toestellen (behalve die van de eigenaar) moeten daarna opnieuw koppelen.</p></div>
  <div class="blk"><h2>Winkelgegevens</h2><div class="form"><div class="f"><label>Plaats (voor het weer)</label><input type="text" id="wPl" value="${esc(plaatsNu())}"></div><button class="btn" id="wSave">Opslaan</button></div></div>`;
  if (eigenaar) h += `<div class="blk"><h2>Winkels</h2><div class="list">${winkels.map(x => `<div class="it"><span><b>${esc(x.naam)}</b><br><span class="small">${esc(x.plaats || '')}</span></span>${x.id === W ? '<span class="small">huidig</span>' : `<button class="btn sm sec" data-ww="${x.id}">Wisselen</button>`}</div>`).join('')}</div>
  <h3>Nieuwe winkel</h3><div class="form"><input type="text" id="nwN" placeholder="Naam, bijv. Coop Lisse"><input type="text" id="nwP" placeholder="Plaats"><button class="btn sm" id="nwB">Winkel aanmaken</button></div>
  <h3>Beheerder toevoegen</h3><p class="small">Bijvoorbeeld een collega-ondernemer. Die logt in met e-mail en wachtwoord (account aanmaken in Supabase → Users).</p><div class="row"><input type="email" id="bhE" placeholder="E-mailadres" style="flex:1"><button class="btn sm" id="bhB">Toevoegen</button></div></div>`;
  v.innerHTML = h;
  const tekst = `Toestel koppelen voor ${(WINKEL && WINKEL.naam) || 'de winkel'}:\n1. Open ${location.origin + location.pathname} en zet de app op je beginscherm.\n2. Open de app en kies "Met koppelcode".\n3. Vul deze code in: ${w.code}\nDaarna kies je je naam en vul je je pincode in.`;
  $('#wDeel').onclick = async () => { try { if (navigator.share) await navigator.share({ text: tekst }); else { await navigator.clipboard.writeText(tekst); toast('Gekopieerd'); } } catch (e) { try { await navigator.clipboard.writeText(tekst); toast('Gekopieerd'); } catch (x) { toast(w.code); } } };
  const codeActie = (fn, args, txt) => adminDo(async () => { if (DEMO) { S.winkel = Object.assign({}, w, { code: Math.random().toString(36).slice(2, 10).toUpperCase(), tot: new Date(Date.now() + 864e5).toISOString() }, fn === 'nieuwe_koppelcode' ? { toestellen: 0 } : {}); return; } const r = await rpc(fn, args); S.winkel = Object.assign({}, w, { code: r.code, tot: r.tot, codeOm: Date.now() }, fn === 'nieuwe_koppelcode' ? { toestellen: 0 } : {}); log('team', txt); });
  $('#wVerl').onclick = () => codeActie('verse_code', { w: W }, 'Nieuwe koppelcode (eenmalig, 24 uur)');
  $('#wNieuw').onclick = () => { if (!ask('Alle toestellen loskoppelen? Ze moeten daarna allemaal opnieuw koppelen met een nieuwe code.')) return; codeActie('nieuwe_koppelcode', { w: W, dagen: 1 }, 'Alle toestellen losgekoppeld'); };
  $('#wSave').onclick = async () => { const pl = $('#wPl').value.trim(); const data = Object.assign({}, S.inst || {}, { plaats: pl }); if ($('#wNaam')) data.beheerNaam = $('#wNaam').value.trim(); if (pl && pl !== (S.inst || {}).plaats) { const g = await geocode(pl); if (g) { data.lat = g.lat; data.lon = g.lon; } } saveInst(data); };
  v.querySelectorAll('[data-ww]').forEach(b => b.onclick = async () => { await saveCache(); W = b.dataset.ww; ls.set('cba-w', W); S.dagen = {}; S.dagMeta = {}; S.boeken = {}; S.kassa = {}; M = null; start(); });
  const nb = $('#nwB'); if (nb) nb.onclick = () => { const n = $('#nwN').value.trim(), p = $('#nwP').value.trim(); if (!n) return toast('Vul een naam in'); if (DEMO) return toast('Niet in de testversie'); adminDo(async () => { const id = await rpc('nieuwe_winkel', { naam: n, plaats: p }); winkels = await rpc('mijn_winkels'); toast(`${n} aangemaakt. Wissel ernaartoe om hem in te richten.`, 4000); }); };
  const bb = $('#bhB'); if (bb) bb.onclick = () => { const e = $('#bhE').value.trim(); if (!/@/.test(e)) return toast('Vul een e-mailadres in'); if (DEMO) return toast('Niet in de testversie'); adminDo(async () => { await rpc('beheerder_toevoegen', { w: W, email: e }); }); };
}

/* ---------- app-instellingen ---------- */
function pasPrefToe() {
  const p = S.pref || {}; const r = document.documentElement;
  if (p.thema === 'licht') r.dataset.theme = 'light'; else if (p.thema === 'donker') r.dataset.theme = 'dark'; else delete r.dataset.theme;
  r.classList.toggle('tekst-groot', p.tekst === 'groot'); r.classList.toggle('tekst-xl', p.tekst === 'xl');
  document.body.classList.toggle('compact', !!p.compact); document.body.classList.toggle('eenvoudig', !!p.eenvoudig); document.body.classList.toggle('detailsaan', !!p.details); document.body.classList.toggle('kort', !!p.kort);
}
function zetPref(k, val, stil) { S.pref = Object.assign({}, S.pref || {}, { [k]: val }); ls.set('cba-pref-' + wieSleutel(), S.pref); pasPrefToe(); write('voorkeuren', [{ wie: wieSleutel(), data: S.pref }]); if (!stil) render(); }
function renderAppInst() {
  const p = S.pref || {}; const v = $('#view');
  const seg = (k, opts) => `<div class="segment licht">${opts.map(o => `<button class="${(p[k] || opts[0][0]) === o[0] ? 'aan' : ''}" data-pk="${k}" data-pv="${o[0]}">${o[1]}</button>`).join('')}</div>`;
  const starts = [['waar', 'Waar ik was'], ['home', 'Home']].concat(ONDERDELEN.filter(o => mag('o_' + o[0])).map(o => [o[0], o[1]]));
  v.innerHTML = `<div class="blk"><h2>Weergave</h2><label class="small">Licht of donker</label>${seg('thema', [['auto', 'Automatisch'], ['licht', 'Licht'], ['donker', 'Donker']])}
  <label class="small">Tekstgrootte</label>${seg('tekst', [['normaal', 'Normaal'], ['groot', 'Groot'], ['xl', 'Extra groot']])}
  <div class="list"><div class="it"><span><b>Compacte lijst</b><br><span class="small">Alleen vorige week en het gemiddelde per dag</span></span><input type="checkbox" class="schak" data-pb="compact" ${p.compact ? 'checked' : ''}></div>
  <div class="it"><span><b>Korte lijst</b><br><span class="small">Eén regel per artikel: naam, advies en invullen</span></span><input type="checkbox" class="schak" data-pb="kort" ${p.kort ? 'checked' : ''}></div>
  <div class="it"><span><b>Verkooptabel altijd tonen</b><br><span class="small">Anders zie je die pas na een tik op "▾ Meer" bij een artikel</span></span><input type="checkbox" class="schak" data-pb="details" ${p.details ? 'checked' : ''}></div>
  <div class="it"><span><b>Eenvoudige modus</b><br><span class="small">Minder informatie en grotere knoppen</span></span><input type="checkbox" class="schak" data-pb="eenvoudig" ${p.eenvoudig ? 'checked' : ''}></div>
  <div class="it"><span><b>Geluid bij scannen</b><br><span class="small">Zachte tik bij gevonden, lage toon bij onbekend</span></span><input type="checkbox" class="schak" id="pGel" ${p.stil ? '' : 'checked'}></div>
  ${rol === 'admin' ? `<div class="it"><span><b>Updates tonen</b><br><span class="small">${updTonen() ? 'Je ziet een balk als er een nieuwe versie klaarstaat, en na het bijwerken wat er nieuw is' : 'Uit: de app werkt zichzelf stil bij als hij op de achtergrond staat'}</span></span><input type="checkbox" class="schak" id="pUpd" ${updTonen() ? 'checked' : ''}></div>` : ''}</div></div>
  <div class="blk"><h2>Startpagina</h2><select id="pStart" style="width:100%">${starts.map(s => `<option value="${s[0]}" ${(p.start || 'waar') === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select><p class="small">Deze instellingen gelden alleen voor jou (${esc(mijnNaam())}) en werken op elk toestel waar je inlogt.</p></div>
  <div class="blk"><h2>Pincode opnieuw vragen</h2><div class="segment licht">${[[1, '1 min'], [10, '10 min'], [60, '1 uur'], [0, 'Bij opstarten']].map(o => `<button class="${slotMin() === o[0] ? 'aan' : ''}" data-slot="${o[0]}">${o[1]}</button>`).join('')}</div><p class="small">Na zo lang buiten beeld vraagt de app je pincode opnieuw. Geldt alleen voor deze telefoon. Na 12 uur moet je altijd opnieuw inloggen.</p></div>`;
  v.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { ls.set('cba-slot', +b.dataset.slot); render(true); });
  v.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => zetPref(b.dataset.pk, b.dataset.pv));
  v.querySelectorAll('[data-pb]').forEach(c => c.onchange = () => zetPref(c.dataset.pb, c.checked)); $('#pGel').onchange = e => zetPref('stil', !e.target.checked); $('#pUpd').onchange = e => { zetPref('upd', e.target.checked); toonUpdateBalk(); render(true); };
  $('#pStart').onchange = e => zetPref('start', e.target.value);
}

/* ---------- oefenmodus ---------- */
let oefenKopie = null;
function startOefenen() {
  oefenKopie = JSON.stringify({ voorraad: S.voorraad, bestel: S.bestel, schapOk: [...S.schapOk], assort: S.assort, notities: S.notities, inout: S.inout, act: S.act });
  OEFEN = true; toast('Oefenmodus aan: niets wordt echt opgeslagen', 3500); ga('home');
}
function stopOefenen() {
  const k = JSON.parse(oefenKopie || '{}'); Object.assign(S, k, { schapOk: new Set(k.schapOk || []) });
  OEFEN = false; oefenKopie = null; toast('Oefenmodus uit'); rebuild(); ga('home');
}
function oefenBalk() {
  const b = $('#oefenBalk');
  if (!OEFEN) { if (b) b.remove(); return; }
  if (b) return;
  const n = document.createElement('div'); n.id = 'oefenBalk'; n.className = 'oefenbalk'; n.innerHTML = '🎓 Oefenmodus – niets wordt echt opgeslagen <button>Stoppen</button>'; n.querySelector('button').onclick = stopOefenen; $('#kop').after(n);
}

/* ---------- vandaag gedaan ---------- */
async function renderVandaag() {
  const v = $('#view'); const d = ui.vDag || C.today();
  v.innerHTML = `<div class="bar"><div class="row" style="justify-content:space-between"><button class="btn sm sec" id="vTer">‹</button><b>${C.DAGNAAM[C.wd(d)]} ${C.fmtDag(d).split(' ')[1]}</b><button class="btn sm sec" id="vVol" ${d >= C.today() ? 'disabled' : ''}>›</button></div></div><div id="vLijst"><div class="empty">Laden…</div></div>`;
  $('#vTer').onclick = () => { ui.vDag = C.add(d, -1); render(); }; $('#vVol').onclick = () => { ui.vDag = C.add(d, 1); render(); };
  let rows = S.act.filter(r => r.dag === d);
  if (!DEMO && !OEFEN) { try { const srv = await rest(wq(`activiteit?dag=eq.${d}&order=ts.asc&select=wie,wat,tekst,ts,dag`)); const lok = rows.filter(r => !srv.some(s => s.ts === r.ts && s.tekst === r.tekst)); rows = srv.concat(lok); } catch (e) { } }
  if (ui.tab !== 'vandaag') return;
  const per = {}; rows.sort((a, b) => a.ts < b.ts ? -1 : 1).forEach(r => (per[r.wie] = per[r.wie] || []).push(r));
  $('#vLijst').innerHTML = Object.keys(per).length ? Object.keys(per).sort().map(w => `<div class="grp"><span>${esc(w)}</span><small>${per[w].length}</small></div><div class="card laatste"><div class="list">${per[w].map(r => `<div class="it"><span class="small" style="width:44px">${hhmm(r.ts)}</span><span style="flex:1">${esc(r.tekst)}</span></div>`).join('')}</div></div>`).join('') : '<div class="empty">Op deze dag is nog niets gedaan.</div>';
}

/* ---------- exporteren ---------- */
function renderExport() {
  const v = $('#view'); const ods = BESTEL_OD.filter(o => mag('o_' + o));
  v.innerHTML = `<div class="blk"><h2>Bestellijst</h2><p class="small">Advies, bestelling en wie het heeft afgevinkt, voor de gekozen besteldag.</p><div class="row"><select id="xOd" style="flex:1">${ods.map(o => `<option value="${o}">${odNaam(o)}</option>`).join('')}</select><button class="btn sm" data-x="bestel">Excel</button></div></div>
  <div class="blk"><h2>Verkoop per artikel</h2><p class="small">Verkoop per week over de laatste 8 weken, met het gemiddelde.</p><button class="btn sm" data-x="verkoop">Excel</button></div>
  <div class="blk"><h2>Actieresultaat</h2><p class="small">Per actie: normale verkoop, verkoop in de actieweek en de factor.</p><button class="btn sm" data-x="actie">Excel</button></div>`;
  v.querySelectorAll('[data-x]').forEach(b => b.onclick = () => exporteer(b.dataset.x, $('#xOd').value));
}
async function exporteer(soort, od) {
  try {
    await loadScript(LIB.xlsx); let rows = [], naam = '';
    if (soort === 'bestel') {
      const cur = besteldag(od).cur; naam = `Bestellijst ${odNaam(od)} ${cur.besteldag}`;
      rows.push(['Nummer', 'Omschrijving', 'Groep', 'Eenheid', 'Advies', 'Bestelling', 'Besteld', 'Door']);
      for (const a of lijstArtikelen(od)) { if (assStatus(a) !== 'in' || a.uit) continue; const ad = C.advies(M, a.key, cur, vrVan(a.key), bestellingenVan(a.key)); const be = S.bestel[a.key + '|' + cur.besteldag]; if (!ad.adv && !(be && be.aantal)) continue; rows.push([a.nr, a.naam, a.groep || '', a.perHE ? `${a.eh} ${C.fmt(a.he)}` : a.eh, ad.adv, be && be.aantal !== null && be.aantal !== undefined ? be.aantal : '', be && be.besteld ? 'ja' : '', be && be.besteld_door || '']); }
    } else if (soort === 'verkoop') {
      naam = `Verkoop ${C.today()}`; const mon = C.monday(C.today()); const weken = [8, 7, 6, 5, 4, 3, 2, 1].map(w => C.add(mon, -7 * w));
      rows.push(['Nummer', 'Omschrijving', 'Onderdeel'].concat(weken.map(m => 'wk ' + C.isoWeek(m).w), ['Gem./week']));
      for (const a of Object.values(M.art)) { const k = M.keys[a.key]; if (!k || !mag('o_' + onderdeelVan(a))) continue; const t = weken.map(m => { let s = 0; for (let d = 0; d < 7; d++) { const i = C.idx(M, C.add(m, d)); if (i >= 0 && i < M.N) s += k.v[i]; } return C.r(s, 2); }); rows.push([a.nr, a.naam, odNaam(onderdeelVan(a))].concat(t, [C.r(t.reduce((x, y) => x + y, 0) / t.length, 2)])); }
    } else {
      naam = `Actieresultaat ${C.today()}`; rows.push(['Actieweek', 'Nummer', 'Omschrijving', 'Folder/Instore', 'Korting %', 'Normaal per week', 'Verkocht in actie', 'Factor']);
      for (const key in M.actieArt) { const a = M.art[key]; if (!a || !M.keys[key]) continue; for (const p of M.actieArt[key]) { if (p.zon >= C.today()) continue; let act = 0, base = 0; for (let d = p.mon; d <= p.zon; d = C.add(d, 1)) { if (p.dag !== null && p.dag !== undefined && C.wd(d) !== p.dag) continue; const i = C.idx(M, d); if (i < 0 || i >= M.N || !M.heeftData[i]) continue; act += M.keys[key].v[i]; base += C.basis(M, key, C.wd(d), d) || 0; } rows.push([p.week, a.nr, a.naam, p.folder ? 'Folder' : 'Instore', Math.round(p.disc * 100), C.r(base, 1), C.r(act, 1), base ? C.r(act / base, 2) : '']); } }
    }
    const ws = XLSX.utils.aoa_to_sheet(rows); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Blad1');
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }); const file = new File([buf], naam.replace(/[^\w\- ]/g, '') + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: naam });
    else { const u = URL.createObjectURL(file); const l = document.createElement('a'); l.href = u; l.download = file.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    window.__laatsteExport = { naam, rijen: rows.length };
    toast(`${naam}: ${rows.length - 1} regels`);
  } catch (e) { if (e && e.name === 'AbortError') return; toast('Exporteren mislukt: ' + e.message, 5000); }
}

/* ---------- weer ---------- */
async function geocode(pl) { try { const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(pl)}&count=1&language=nl&countryCode=NL`); const j = await r.json(); const x = j.results && j.results[0]; return x ? { lat: x.latitude, lon: x.longitude } : null; } catch (e) { return null; } }
async function weer() {
  const lat = (S.inst && S.inst.lat) || 52.325, lon = (S.inst && S.inst.lon) || 4.578; const k = 'cba-weer';
  const c = ls.get(k); if (c && c.dag === C.today() && c.lat === lat && Date.now() - c.t < 3 * 3600e3) return c.data;
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,precipitation_sum,weathercode&timezone=Europe%2FAmsterdam&forecast_days=10`);
  const j = await r.json(); const data = {}; (j.daily.time || []).forEach((d, i) => data[d] = { t: j.daily.temperature_2m_max[i], r: j.daily.precipitation_sum[i], c: j.daily.weathercode[i] });
  ls.set(k, { dag: C.today(), lat, t: Date.now(), data }); return data;
}
const WEER_IC = c => c >= 95 ? '⛈' : c >= 71 && c <= 77 ? '🌨' : c >= 51 ? '🌧' : c >= 45 ? '🌫' : c >= 2 ? '⛅' : '☀️';
const HINT = { agf: ['meer fruit, watermeloen, salades en BBQ-groenten', 'regen: minder BBQ-groenten'], vers: ['meer BBQ-vlees, salades, frisdrank en ijskoffie', 'regen: rustiger, minder BBQ'], brood: ['meer stokbrood en BBQ-broodjes', 'regen: minder stokbrood'], diep: ['meer ijs en ijsblokjes', 'regen: minder ijs'], kw: ['meer frisdrank, water, bier en chips', 'regen: minder BBQ-sauzen'] };
async function toonWeer(od, lv) {
  const el = $('#weer'); if (!el || !lv) return;
  try {
    const data = await weer(); const dagen = C.dekking(M, '', lv).filter(d => data[d]); if (!dagen.length || !$('#weer')) return;
    const max = Math.max(...dagen.map(d => data[d].t)), regen = dagen.reduce((s, d) => s + data[d].r, 0);
    let hint = ''; if (max >= 25) hint = `${max >= 30 ? 'Heet' : 'Warm'}: ${HINT[od][0]}.`; else if (regen >= 8) hint = `Veel ${HINT[od][1]}.`;
    el.innerHTML = `<div class="weer klein">${dagen.map(d => `<span>${C.DAGEN[C.wd(d)]} ${WEER_IC(data[d].c)} ${Math.round(data[d].t)}°</span>`).join('')}${hint ? `<b>${hint}</b>` : ''}</div>`;
  } catch (e) { }
}

/* ---------- notities ---------- */
function notitieBewerk(sleutel, titel) {
  const n = S.notities[sleutel];
  sheet(`<h2 style="margin:0">📝 ${esc(titel)}</h2><textarea id="ntT" rows="4" class="notitieveld" placeholder="Bijv. leverancier heeft tekort, volgende week weer leverbaar">${esc(n ? n.tekst : '')}</textarea>${n ? `<div class="small">${esc(n.wie || '')} · ${n.ts ? C.fmtDag(n.ts.slice(0, 10)) + ' ' + hhmm(n.ts) : ''}</div>` : ''}<div class="row">${n ? '<button class="btn sec red-t" data-ntw style="flex:1">Verwijderen</button>' : '<button class="btn sec" data-x style="flex:1">Annuleren</button>'}<button class="btn" data-nts style="flex:1">Opslaan</button></div>`, (e, ov) => {
    if (e.target.dataset.nts !== undefined) { const t = $('#ntT').value.trim(); write('notities', [{ sleutel, tekst: t, wie: mijnNaam(), ts: new Date().toISOString() }]); if (t) log('notitie', `Notitie ${titel}: ${t}`); ov.remove(); render(true); }
    if (e.target.dataset.ntw !== undefined) { write('notities', [{ sleutel, tekst: '', wie: mijnNaam(), ts: new Date().toISOString() }]); ov.remove(); render(true); }
  });
  setTimeout(() => { const t = $('#ntT'); if (t) t.focus(); }, 50);
}
const notitieHtml = sleutel => { const n = S.notities[sleutel]; return n ? `<div class="notitie">📝 ${esc(n.tekst)} <span class="small">· ${esc(ini(n.wie))} ${n.ts ? C.fmtDag(n.ts.slice(0, 10)) : ''}</span></div>` : ''; };

/* ---------- uitleg en rondleiding ---------- */
function sheet(html, onclick) { const ov = document.createElement('div'); ov.className = 'sheet'; ov.innerHTML = `<div class="sheetIn">${html}</div>`; ov.onclick = e => { if (e.target === ov || e.target.dataset.x !== undefined) ov.remove(); else if (onclick) onclick(e, ov); }; document.body.appendChild(ov); return ov; }
const HULP = {
  home: ['Home', 'Bij <b>Vandaag</b> staat wat je moet doen: tik op een regel en de app brengt je erheen. Zoek een artikel met de zoekbalk (een spelfout mag) of scan met 📷. Onder <b>Alle lijsten</b> open je elke afdeling. Een ander persoon laten inloggen doe je bij Meer › Mijn app.'],
  lijst: ['Bestellen', 'Zo werk je:<br>1. Voer de bestelling in op de terminal.<br>2. Tik hier per artikel op <b>✓ Besteld</b>. Wil je een ander aantal, pas het eerst aan met − en +.<br>3. Alles ingevoerd? Tik onderaan op <b>Klaar, alles besteld</b>.<br><br>Het grijze getal is het advies. Tik op de naam voor verkoop en uitleg. Tik op een groepskop (▾) om die groep in of uit te klappen; met <b>Alles inklappen</b> zie je alleen de groepen. ⚠️ = je komt niet uit tot de volgende levering. <b>📲 Naar de terminal</b> (onderaan of via ⋯): toont elk afgevinkt artikel als QR-code die je met de terminal scant. Dan kun je eerst hier afvinken en daarna op de terminal invoeren.<br><br><b>Even kijken</b> = maar 1 nodig en voorraad onbekend: kijk zelf op het schap. Vink je de echt bestelde aantallen af, dan schat de app na een week zelf de voorraad.<br><br><b>Waar was ik?</b> De app onthoudt of je op Nog te bestellen of Alle artikelen staat. <b>Besteld</b> toont alleen wat je voor deze dag al besteld hebt, het laatst bestelde bovenaan. Bij Alle artikelen spring je terug naar het laatst bestelde artikel. Scan je een artikel en tik je op ✓ Besteld, dan ga je vanzelf naar de lijst Besteld; dat artikel staat dan bovenaan.<br><br><b>🚚 Onderweg</b> = je hebt dit al besteld en die levering is er nog niet. Bij scannen hoor je dan een dubbele toon (ding-ding). <b>Laatst besteld</b> = de vorige bestelling, al geleverd.'],
  overig: ['Overig', 'Artikelen die je niet via de terminal bestelt, met wat er verkocht is en wat de app verwacht.'],
  assort: ['Assortiment', 'Wat er nieuw is, uit het bestelboek gaat of gesaneerd is. Tik op <b>Schap klaar</b> zodra het schap klopt.'],
  taken: ['Taken', 'Wat de app vandaag vraagt, taken en berichten voor jou, meldingen en berichten voor collega\'s. Tik op ✓ Gedaan of Gelezen als het klaar is.'],
  meer: ['Meer', 'Zoek bovenaan een onderdeel. Tik op het <b>sterretje ☆</b> om iets als favoriet bovenaan te zetten. Tik op een oranje kop om een groep open of dicht te klappen; de app onthoudt dat voor jou. Onder <b>Kantoor</b> staan planning, bestanden en instellingen.'],
  'meer:kantoor': ['Kantoor', 'Alles voor de beheerder: bestellen, medewerkers, actie planning, uploads en de winkel. Bovenaan staat <b>Start hier</b> met wat nog moet gebeuren. Tik op een oranje kop om een groep open of dicht te klappen.'],
  'meer:mij': ['Mijn app', 'Weergave, meldingen, pincode, wisselen van medewerker, updates en uitloggen.'],
  'meer:bestellen': ['Bestellen instellen', 'Looproute, rapporten, exporteren, besteldagen en advies-instellingen.'],
  'meer:team': ['Medewerkers', 'Medewerkers toevoegen, rechten en pincodes, wie deed wat, en taken geven.'],
  'meer:plekken': ['Actie planning', 'Vers-acties op de koeltafels en KW-acties op de koppen. Ook de koppen instellen.'],
  'meer:data': ['Gegevens uploaden', 'Bestanden uploaden, automatisch uploaden, controleren en koppelen met Brood Opzet.'],
  'meer:winkel': ['Winkel', 'Koppelcode, openingstijden en afdelingen.'],
  'meer:hulp': ['Hulp', 'Uitleg met woordenlijst, de rondleiding, oefenen zonder dat er iets echt verandert, en wat er gebruikt wordt.'],
  'beheer:upload': ['Bestanden uploaden', 'Kies dag-exports, bestelboeken, actie-pdf\'s of lijsten; de app herkent zelf wat het is. Met 🔗 Link plakken haal je een bestand op via een link. De bestelboeken Vers en KW haalt de app elke dag zelf op als er een nieuwer boek online staat; met <b>🔄 Bestelboeken nu ophalen</b> doe je dat meteen.'],
  'beheer:auto': ['Automatisch uploaden', 'Een pc in de winkel stuurt de dag-exports vanzelf, elke 5 minuten. Tik op <b>Nieuw script</b>, pak het uit in C:\\Besteladvies en start 2-installeren.cmd.'],
  'beheer:controle': ['Controleren', 'Artikelen die verkocht worden maar niet in het bestelboek staan: koppel ze of negeer ze. Bij Besteleenheid tik je Klopt of pas je het aan. Tik op een kopje met ▾ om het open of dicht te klappen.'],
  'beheer:verwijderen': ['Uploads verwijderen', 'Verwijder een verkeerd geüpload bestand en upload daarna het goede.'],
  'beheer:dagen': ['Besteldagen en deadlines', 'Per leverancier wanneer je bestelt en wanneer het komt, en tot hoe laat je kunt bestellen.'],
  'beheer:advies': ['Advies-instellingen', 'Buffer, even tellen, houdbaarheid, weer en vanaf wanneer de app waarschuwt bij veel bestellen. Tik op een kopje met ▾ om het open of dicht te klappen.'],
  'beheer:open': ['Openingstijden', 'Openingstijden per dag en afwijkende dagen zoals feestdagen. Op gesloten dagen rekent de app geen verkoop.'],
  'beheer:onderdelen': ['Afdelingen', 'Bij welke afdeling elke productgroep hoort en in welke volgorde de groepen staan. Tik op een kopje met ▾ om het open of dicht te klappen.'],
  'beheer:brood': ['Brood Opzet koppelen', 'Vul één keer het adres en de koppelcode in en tik op Opslaan en ophalen. Tik daarna op elke soort om het artikel te kiezen (📒 = uit je Brood Opzet-bestelboek). <b>Retoursleutel</b> (alleen beheerder): nodig om de retourgegevens (weekstaten voor Retourbonnen) op te halen. Hij wordt alleen op dit toestel bewaard en niet gedeeld; op een ander beheerderstoestel vul je hem opnieuw in.'],
  'tafels:sort': ['Vers-acties · 1 Sorteren', 'Tik per actie op de koeltafel waar hij komt, of op 📝 voor een notitie. Met 📄 Bekijken zie je de folder en de bestellijst.'],
  'tafels:in': ['Vers-acties · 2 Indelen', 'Tik op een koeltafel om hem in te delen. Met 👁️ Pdf bekijken krijg je per tafel een A4.'],
  'tafels:tafel': ['Koeltafel indelen', 'Tik een actie aan bij Nog plaatsen en daarna de vakken. Vink af wat klaar staat.'],
  'kwacties:sort': ['KW-acties · 1 Sorteren', 'Tik per actie op de kop waar hij komt of op 📝 voor een notitie. 🛒 is het voorkoop-advies. Folder = staat in je Coop-folder of op de folder van de voorkooplijst; Instore = alleen inkoopvoordeel. Met <b>🔄 Opnieuw ophalen</b> haal je de voorkooplijst en folderplanning van deze week meteen opnieuw op; je indeling blijft staan. <b>🔗 Koppelen</b>: staan soorten van dezelfde actie los in de lijst (bv. 3 voor 5,00 op dezelfde pagina), tik op 🔗 en vink de andere acties aan. Ze worden één actie; met ✂️ Soorten los sorteren haal je ze weer uit elkaar. Onder <b>soorten</b> zie je per soort de verwachting en het advies in HE; het voorkoop-advies is de som daarvan. Bovenaan staan de huidige en komende weken; oudere weken vind je onder <b>🕘 Vorige weken</b>.'],
  'kwacties:in': ['KW-acties · 2 Indelen', 'Tik op een kop om de planken in te delen. Tik op een blok voor 💬 Opmerking, bijvoorbeeld "Vullen vanuit restanten" of "1 hoog". Die staat ook in de pdf. Met 👁️ Pdf bekijken krijg je elke kop op een A4.'],
  'kwacties:kop': ['Kop indelen', 'Tik een actie aan bij Nog plaatsen en daarna de vakken op de plank. Past iets niet meer? Tik op <b>↪ Verplaats</b> om het naar een andere kop, het vak of terug naar sorteren te sturen. Veeg met je vinger over een rij om meerdere vakjes tegelijk aan of uit te zetten.'],
  acties: ['Actie planning · 3 Bestellen', 'De acties van de komende week met per artikel het advies.'],
  leverancier: ['Overtypen', 'Alles wat je bestelt, per leverancier, om over te typen in de terminal. Met 🔍 Controle met terminal vergelijk je wat erin staat.'],
  karren: ['Karren tellen', 'Tel de karren en planken die in de winkel staan, met − en + of door het aantal te typen, en tik <b>Telling opslaan</b>. Daaronder zie je wat Van Tol op zijn saldo heeft staan (van de laatste weekstaat) en het verschil. Tel het liefst op de dag dat de weekstaat binnenkomt, anders kloppen leveringen van na die dag niet. Van Tol houdt alleen karren en planken bij.'],
  retour: ['Retourbonnen', 'Hier houd je bij wat er retour gaat naar Van Tol: karren (containers), kratten, bigbags, planken, pallets en RAD. <b>Scans uploaden</b>: scan de bonnen met de documentscanner van je iPhone (Notities of Bestanden › Scan documenten) en kies de pdf. De app leest per bladzijde het gedrukte bonnummer en ziet of er een bigbag-sticker op zit. De handgeschreven aantallen tik je zelf in; staan er meer kolommen op de bon, typ ze dan met een komma (18,11,17 wordt 46). Meerdere retourbonnen (producten) typ je ook met een komma: 60226399,60226433. Na het uploaden leest de app eerst álle scans (je ziet een voortgangsbalk); tik daarna op <b>Controleer bonnen</b>. Die wachtrij blijft op je telefoon bewaard, ook als je annuleert, de app sluit of er een update komt. <b>Opslaan → volgende bon</b> gaat meteen door. Het vinkje zet de app zelf: groen ✓ = klopt met de weekstaat, rood ✕ = verschil, grijs ✓ = gecontroleerd in je Excel, leeg rondje = nog niet op een weekstaat. Scan je een bon die al gecontroleerd is, dan slaat de app hem over; staat een bon er al, dan kun je samenvoegen. <b>Controle met Van Tol</b>: lees je weekstaten in bij Brood Opzet (gekoppeld via Kantoor › Brood Opzet). De app zoekt elke bon op (op bonnummer) en vergelijkt de waarde met wat Van Tol heeft gecrediteerd. Klopt het, dan krijgt de bon vanzelf ✓. Klopt het niet, dan staat hij rood bovenaan met het verschil; bovenaan zie je <b>Nog te ontvangen</b> en hoeveel karren er volgens Van Tol bij jou staan. Bij elke bon staat het weekstaatnummer: ontbreekt er een week in Brood Opzet, dan zie je dat meteen. <b>🧾 Weekstaten</b>: upload hier ook zelf weekstaat-pdf-bestanden (meerdere tegelijk, ook oude). De app leest per retourbon de regels uit en bewaart een plaatje van die bladzijde, dat je bij de controle van de bon ziet. <b>Ontbrekende bonnen</b>: bonnen die Van Tol wel heeft gecrediteerd maar die niet in je lijst staan (tik + Toevoegen, de aantallen worden ingevuld), en gaten in de nummering tussen je bonnen. Tik ✕ als een nummer niet van jou is. Lege bladzijden in een scan slaat de app vanzelf over. Een bon zonder aantallen (niets retour) krijgt meteen ✓ en staat onderaan bij <b>Leeg</b>. De lijst staat per weekstaat (nieuwste eerst); bovenaan zie je wat Brood Opzet doorgeeft en wanneer het is opgehaald. <b>Excel importeren</b> leest je oude lijst in, <b>Excel maken</b> geeft dezelfde kolommen terug. De scans blijven op het toestel waarmee je ze uploadt; de bonnen zie je op alle toestellen. <b>Zoeken en sorteren</b>: zoek boven de lijst op bonnummer, retourbon of weekstaat, en kies <b>Weekstaat</b>, <b>Datum</b> (per maand) , <b>Bedrag</b> (grootste statiegeld of verschil bovenaan) of <b>Nummer</b> (op bonnummer). Met <b>✕ Fout</b>, <b>Open</b> en <b>✓ Goed</b> zie je alleen die bonnen; <b>⇅</b> draait de volgorde om. Bonnen zonder datum krijgen de datum van de weekstaat. Staat een bon dubbel (met en zonder BGR), dan voegt de app ze samen; verschillen de aantallen, dan kies je zelf. <b>Nakijken en claimen</b>: open een bon met ✕, leg de scan naast de cijfers en tik <b>✓ Bon klopt, Van Tol fout</b>. Met <b>📄 Claimrapport</b> maak je een pdf voor Van Tol met alle nagekeken bonnen, het totaal en de scans; die bonnen staan daarna op <b>📨 Geclaimd</b> en worden vanzelf <b>opgelost</b> als Van Tol alsnog crediteert. Na 4 weken zonder oplossing krijg je een melding. Tijdens het invullen zie je per vakje ✓ of het getal van Van Tol. Een bonnummer heeft 9 cijfers en begint met 20. De scans staan ook veilig in een afgeschermde opslag. Bedragen ziet alleen de beheerder. Bij elke bon staat <b>📷 scan</b> of <b>📷 geen scan</b>; met <b>📷 Zonder scan</b> zie je alleen de bonnen zonder scan (te combineren met Fout, Open enz.). Rekent Van Tol een andere statiegeldprijs dan de app, dan zie je dat bij Van Tol met de knop <b>Overnemen</b> (geldt vanaf die datum; oudere bonnen houden de oude prijs). Met <b>🔎 Opnieuw vergelijken</b> zoekt de app bij bonnen die missen een weekstaat-regel met hetzelfde bedrag (binnen 14 dagen), of met een nummer dat 1 cijfer verschilt én evenveel karren en hooguit € 12,50 verschil; met <b>Koppelen</b> geldt die regel voor jouw bon (jouw nummer blijft staan, ontkoppelen kan in de bon).'],
  gm: ['Geneesmiddelen', 'Alle artikelen uit de groep Geneesmiddel-ehbo van het KW-boek. Deze lijst heeft <b>geen deadline en geen meldingen</b>: je bestelt pas als het minimum bestelbedrag gehaald is. Bovenaan zie je wat de bestelling nu waard is (inkoop excl. btw, volgens het advies of wat je zelf invult) en hoeveel er nog tot het minimum ontbreekt. Is het minimum gehaald, dan verschijnt er één rustige melding op Home. Bestellen en afvinken werkt verder net als bij KW; het gaat mee met de KW-levering. Het minimum pas je aan onder Kantoor › Besteldagen en deadlines.'],
  eerder: ['Eerdere bestellingen', 'Hier zie je per besteldag wat er besteld is, het nieuwste bovenaan. Tik op een dag om hem open te klappen. Kies bovenaan een afdeling, of zoek een artikel: dan zie je meteen op welke dagen je het besteld hebt en hoeveel. De app heeft de laatste 3 weken altijd bij de hand; met <b>Ouder laden</b> haal je telkens 3 weken extra op (alleen online). Wijzigen doe je in de lijst van die besteldag.'],
  levering: ['Leverdag-check', 'Vink bij het uitpakken af wat er is. Wat ontbreekt geef je met één tik door.'],
  hoegoed: ['Hoe goed was het advies', 'Per week het advies, wat er besteld en verkocht is en de geschatte derving.'],
  rapport: ['Rapporten', '<b>Vorige week</b> in het kort, <b>Advies</b>: hoe goed het advies was, en <b>Acties</b>: wat er van de acties verkocht is.'],
  gebruik: ['Wat wordt gebruikt', 'Hoe vaak elk scherm geopend is, op alle toestellen samen. Rood = nog nooit gebruikt: kandidaat om weg te halen.'],
  vandaag: ['Wie deed wat', 'Per persoon wat er op een dag is gedaan. Blader met ‹ › naar andere dagen.'],
  export: ['Exporteren', 'Maak een Excel-bestand van de bestellijst, de verkoop of de actieresultaten.'],
  medewerkers: ['Medewerkers', 'Voeg medewerkers toe: je krijgt meteen een <b>startcode</b> (6 cijfers, 3 dagen geldig). Geef die persoonlijk; de medewerker tikt hem bij de eerste keer in en kiest daarna zelf een pincode. Tik op een naam voor rechten, een nieuwe startcode of pincode resetten. Makkelijke pincodes zoals 1234 worden geweigerd.'],
  mwedit: ['Rechten', 'Kies Vakkenvuller, Afdelingsleider of Beheerder en pas daarna per vinkje aan. Beginnersmodus: alleen bestellen en tellen. Alleen een beheerder kan iemand beheerder maken, en je kunt niemand een recht geven dat je zelf niet hebt.'],
  winkel: ['Winkel', 'Met de koppelcode koppel je een nieuw toestel van de winkel. Een code werkt <b>één keer</b> en hooguit 24 uur: is hij gebruikt of verlopen, tik dan op <b>Nieuwe code</b>. Gekoppelde toestellen merken daar niets van. Laat de code het liefst op je eigen scherm zien in plaats van hem via WhatsApp te sturen. <b>Alle toestellen loskoppelen</b> gebruik je alleen als een toestel kwijt is.'],
  meldingen: ['Meldingen', 'Kies welke pushmeldingen dit toestel krijgt. Op de iPhone werkt dit alleen als de app op je beginscherm staat.'],
  appinst: ['App-instellingen', 'Licht of donker, tekstgrootte en korte lijst. Bij <b>Pincode opnieuw vragen</b> kies je hoe lang de app buiten beeld mag zijn voordat hij je pincode vraagt (alleen voor deze telefoon). <b>Updates tonen</b>: aan = een groene balk bij een nieuwe versie en daarna een overzicht van wat er nieuw is; uit = de app werkt zichzelf stil bij als hij op de achtergrond staat. Na een update blijf je ingelogd.'],
  route: ['Looproute', 'De bestellijst staat per pad in de volgorde waarin je loopt; de app leert bij elke bestelling waar een artikel staat. Pad zelf kiezen: open het artikel en tik op 🚶 Pad. Tik op een kopje met ▾ om het open of dicht te klappen.'],
  uitleg: ['Uitleg', 'Bovenaan de woordenlijst, daaronder uitleg per scherm.'],
  eigen: ['Eigen artikelen', 'Artikelen die niet in het bestelboek staan voeg je zelf toe met "+ Artikel toevoegen" onderaan de lijst. Vul de EAN of PLU in, dan koppelt de app de verkoop uit de dag-export en krijg je een advies zoals bij de rest. Tik op de naam om het aan te passen of te verwijderen. Komt het artikel later in het bestelboek, dan meldt de app dat en neem je het boekartikel over.'],
  scannen: ['Barcode scannen', 'Tik in de lijst op "📷 Scannen" en richt de camera op de barcode van het product of het schapkaartje. De app springt naar het artikel. Lukt scannen niet, typ dan het nummer. Kent de app het artikel niet maar is het wel bestelbaar (bv. alleen een schapkaartje met bestelnummer), tik dan <b>➕ Toevoegen en bestellen</b>: geef een naam, kies de afdeling en je bestelt het meteen. Het komt in de groep <b>Niet in bestelboek</b>.'],
  tellen: ['Tellen', '1. Kies je afdeling.<br>2. Tik in hoeveel er liggen en tik op <b>Opslaan</b>.<br>3. Liggen er ook volle dozen? Tik op <b>+ 1 doos</b> per doos, en tik de losse stuks in.<br><br>Stop je tussendoor, dan ga je de volgende keer verder waar je was. Wat kort geleden al geteld is, slaat de app over.'],
  printen: ['Printen', 'Tik in de lijst op Printen. Kies alles, alleen met advies of alleen wat ingevuld is, en of elke groep op een nieuwe pagina moet. De barcodes zijn dezelfde als in het bestelboek, zodat je ze direct kunt scannen. In de kolom Besteld vul je met de hand in.']
};
HULP['meer:indeling'] = ['Indeling aanpassen', 'Hier bepaal je de volgorde en plek van alles onder Meer. Tik op ▲ of ▼ om een item hoger of lager te zetten, of kies bij een item een andere plek, bijvoorbeeld <b>Bovenaan</b>. Je indeling geldt voor iedereen in de winkel; collega\'s zien alleen wat ze mogen. Met <b>Standaard terugzetten</b> staat alles weer zoals het was.'];
HULP['meer:geav'] = ['Geavanceerd', 'Techniek en instellingen die je zelden nodig hebt: Brood Opzet koppelen, automatisch uploaden, back-up, testpakket en wat wordt gebruikt. Alleen de beheerder ziet dit.'];
const HULP_ZIJ = new Set(['meer:indeling', 'meer:geav', 'meer:kantoor', 'meer:mij', 'meer:bestellen', 'meer:team', 'meer:plekken', 'meer:data', 'meer:winkel', 'meer:hulp']);
function hulpSleutel() { const t = ui.tab; if (t === 'gm') return 'gm'; if (BESTEL_OD.includes(t)) return 'lijst'; if (t === 'beheer') return 'beheer:' + (ui.bsub || 'upload'); if (t === 'meer') return ui.meerG ? 'meer:' + ui.meerG : 'meer'; if (t === 'tafels') return ui.tafel ? 'tafels:tafel' : 'tafels:' + (ui.versStap === 'in' ? 'in' : 'sort'); if (t === 'kwacties') return ui.kwKop ? 'kwacties:kop' : 'kwacties:' + (ui.kwStap === 'in' ? 'in' : 'sort'); return t; }
function hulp() { const t = HULP[hulpSleutel()] || ['Hulp', 'Nog geen uitleg voor dit scherm.']; sheet(`<h2 style="margin:0">${t[0]}</h2><div class="hulptekst">${typeof t[1] === 'function' ? t[1]() : t[1]}</div><button class="btn" data-x>Begrepen</button>`); }
const TOUR = [
  ['Welkom bij Besteladvies', () => (mag('bestellen') || mag('afvinken') ? 'De app vertelt per artikel hoeveel je moet bestellen.' : 'Met de app tel je wat er op het schap ligt en vink je taken af.') + ' Bovenaan Home staat <b>Vandaag</b>: daar begin je.'],
  ['Zo werk je', () => mag('bestellen') ? '1. Voer de bestelling in op de terminal.<br>2. Tik bij <b>Vandaag</b> op je afdeling.<br>3. Tik per artikel op <b>✓ Besteld</b>, of onderaan op <b>Klaar, alles besteld</b>.' : '1. Tik onderin op <b>Tellen</b>.<br>2. Kies je afdeling en tik in hoeveel er op het schap ligt.<br>3. Tik op <b>Opslaan</b>. Het advies wordt daardoor beter.'],
  ['Hulp nodig?', 'Op elk scherm staat rechtsboven <b>❓</b>. Onder Meer kun je <b>Oefenen</b> zonder dat er iets echt verandert. Vergissing? Tik op <b>Ongedaan maken</b> onderin.']
];
function tourAlsNodig() { if (OEFEN) return; const k = 'cba-tour-' + wieSleutel(); if (ls.get(k)) return; ls.set(k, 1); tour(); }
function tour(i = 0) {
  const t = TOUR[i];
  sheet(`<div class="small">Stap ${i + 1} van ${TOUR.length}</div><h2 style="margin:0">${typeof t[0] === 'function' ? t[0]() : t[0]}</h2><div class="hulptekst">${typeof t[1] === 'function' ? t[1]() : t[1]}</div><div class="row"><button class="btn sec" data-x style="flex:1">Overslaan</button><button class="btn" data-volg style="flex:1">${i < TOUR.length - 1 ? 'Volgende' : 'Aan de slag'}</button></div>`,
    (e, ov) => { if (e.target.dataset.volg !== undefined) { ov.remove(); if (i < TOUR.length - 1) tour(i + 1); } });
}

/* ---------- updates (2.07: zoals Brood Opzet) ---------- */
// Bij elke nieuwe versie bijwerken: wat er nieuw is, kort en in gewone taal
const NIEUWS = [['🔑', 'Eén inlog', 'Ingelogd in de Winkelapp? Dan opent Bestellen meteen, zonder pincode. Staat je naam hier anders, dan vraagt Bestellen nog om je pincode.'], ['🧭', 'Algemeen in Meer', 'Onderaan Meer staat Algemeen: chat, notities, medewerkers, meldingen en instellingen van de Winkelapp.'], ['📦', 'Bestellen woont nu in Coop Winkelapp', 'Brood Opzet-gegevens komen rechtstreeks uit de Winkelapp; wisselen en uitloggen gaan via de Winkelapp.'], ['🔔', 'Meldingen aanzetten in Bestellen', 'Werkt nu binnen Coop Winkelapp; gaat er iets mis, dan staat er in gewone taal waarom.'], ['🔓', 'Bestellen zonder tweede slot', 'In Coop Winkelapp opent Bestellen zonder aparte pincode; je bent daar al ingelogd.'], ['🔔', 'Meldingen via de Winkelapp', 'Meldingen van Bestellen komen binnen via Coop Winkelapp.'], ['🛒', 'Besteladvies in Coop Winkelapp', 'Besteladvies werkt nu ook als deel Bestellen in Coop Winkelapp, met dezelfde gegevens.'], ['📤', 'Retourbonnen naar Coop Winkelapp', 'Bij Retour maak je met 📤 Naar Coop Winkelapp één bestand met al je bonnen en scans; dat lees je in de Winkelapp in.'], ['🔔', 'Updates alleen voor de beheerder', 'De melding en balk voor een nieuwe versie zie alleen jij; medewerkers werken stil bij.'], ['🔢', 'Pincode iets minder streng', 'Alleen 4 dezelfde cijfers of cijfers op een rij (zoals 1234) mogen niet meer.'], ['🔐', 'Nog beter beveiligd', 'Een nieuwe medewerker kiest zijn eerste pincode met een startcode van de beheerder (Meer → Medewerkers → 🔑 Startcode maken).'],
  ['🔢', 'Geen makkelijke pincodes meer', 'Pincodes zoals 1234, 1111 of een jaartal worden geweigerd. Heb je zo\'n pincode, dan vraagt de app je een nieuwe te kiezen.'],
  ['🙂', 'Face ID opnieuw aanzetten', 'Face ID wordt nu echt door de server gecontroleerd. Zet het één keer opnieuw aan via Meer → Pincode en Face ID.'],
  ['🛡️', 'Sterker slot op de app', 'Ingesloten code in bestanden, pdf\'s of Excel kan niets meer uitvoeren, en uitloggen sluit ook op de server af.'],
  ['🏷️', 'Schapkaartjes beter scannen', 'Licht wazige schapkaartjes worden vaker gelezen, en de app leest een kaartje pas als hij het zeker weet, zodat je niet bij een verkeerd artikel uitkomt.'],
  ['📷', 'Scannen werkt weer', 'De barcodescanner zit nu in de app zelf, dus hij werkt weer en ook sneller zonder internet.'],
  ['⭐', 'Meer-menu vernieuwd', 'Zoeken, favorieten met een sterretje bovenaan en groepen die je open- en dichtklapt, net als in Brood Opzet.'],
  ['🛡️', 'Beveiliging aangescherpt', 'Na een controle door een tweede AI zijn alle gevonden gaten gedicht. Bij ontkoppelen of uitloggen wordt nu alles van de winkel van het toestel gewist.'],
  ['🔑', 'Koppelcode alleen voor de beheerder', 'De koppelcode en de Brood Opzet-koppeling zijn niet meer zichtbaar voor medewerkers.'],
  ['🔢', 'Pincode beter beschermd', 'Na herhaald foute pincodes duurt de wachttijd steeds langer. Je kunt alleen je eigen pincode wijzigen.']];
let nieuweVersie = null;
const updTonen = () => rol === 'admin' && !INAPP && ((S.pref || {}).upd ?? true); // 2.30: alleen beheerder; medewerkers werken stil bij
async function zoekUpdate(stil, forceer) {
  if (DEMO) { if (!stil) toast(`✓ Je hebt de nieuwste versie (${VERSIE})`); return; }
  if (!navigator.onLine) { if (!stil) toast('Geen internet – probeer het straks nog eens'); return; }
  if (!stil) toast('Controleren…');
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); const j = await r.json();
    if (j.versie && j.versie !== VERSIE) { nieuweVersie = j.versie; toonUpdateBalk(); if (forceer) werkBij(); else if (!stil && await bevestig('📲 Nieuwe versie', `Versie <b>${esc(j.versie)}</b> staat klaar. Nu bijwerken?`, 'Nu bijwerken', 'Later')) werkBij(); }
    else if (!stil) toast(`✓ Je hebt de nieuwste versie (${VERSIE})`);
  } catch (e) { if (!stil) toast('Controleren lukt nu niet'); }
}
function toonUpdateBalk() {
  const el = $('#updBalk'); if (!nieuweVersie || !updTonen() || !OPEN || document.body.classList.contains('inlog')) { if (el) el.remove(); return; } if (el) return;
  const b = document.createElement('button'); b.id = 'updBalk'; b.className = 'updbalk'; b.textContent = `🔄 Nieuwe versie ${nieuweVersie} beschikbaar – tik om bij te werken`; b.onclick = () => werkBij();
  $('#kop').after(b);
}
async function werkBij(stil) {
  if (werkBij.bezig) return; werkBij.bezig = 1;
  if (!stil) { const o = document.createElement('div'); o.className = 'updscherm'; o.innerHTML = `<div class="updrond"></div><b>📲 Bijwerken naar versie ${esc(nieuweVersie || '')}…</b><small>Een paar seconden geduld</small>`; document.body.appendChild(o); }
  // ingelogd blijven na het herladen (zelfde medewerker, binnen 2 minuten)
  try { plekBewaar(); if (OPEN && mw) ls.set('cba-updopen', { id: mw.id, t: Date.now(), weg: document.hidden ? verborgen || Date.now() : 0 }); } catch (e) { }
  // 1.59: eerst wachten tot de nieuwe versie klaar is (anders breekt iOS het laden af: "Load failed")
  try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) { await reg.update(); const sw = reg.installing || reg.waiting;
    if (sw) await new Promise(ok => { const t = setTimeout(ok, 3000); const k = () => { if (sw.state === 'activated' || sw.state === 'redundant') { clearTimeout(t); ok(); } }; sw.addEventListener('statechange', k); k(); }); } } catch (e) { }
  location.reload();
}
function updOpen() { const u = ls.get('cba-updopen'); ls.del('cba-updopen'); if (!u || !mw || u.id !== mw.id || Date.now() - u.t > 120000) return; OPEN = true; if (u.weg) verborgen = u.weg; }
function nieuwsNaStart() { const k = 'cba-gezien-' + wieSleutel(), g = ls.get(k); if (!g) return ls.set(k, VERSIE); if (g !== VERSIE && updTonen() && !OEFEN) setTimeout(() => { if (!$('.sheet')) toonNieuws(); }, 900); }
function toonNieuws() { ls.set('cba-gezien-' + wieSleutel(), VERSIE); belTel();
  sheet(`<h2 style="margin:0 0 8px">✨ Nieuw in versie ${VERSIE}</h2>${NIEUWS.map(([i, t, x]) => `<div class="nieuwsrij"><span class="ic">${i}</span><span><b>${t}</b><small>${x}</small></span></div>`).join('')}<button class="btn" data-x style="width:100%;margin-top:10px">Begrepen</button>`); }
if (!DEMO) { setInterval(() => { if (!document.hidden) zoekUpdate(true); }, 30 * 60000); setTimeout(() => zoekUpdate(true), 8000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && nieuweVersie && !updTonen()) setTimeout(() => { if (document.hidden) werkBij(true); }, 1500); }); }
// 1.61: via de pushmelding "Nieuwe versie" meteen bijwerken
function updateVanMelding() { zoekUpdate(true, true); }
// 2.08: bij openen meteen controleren en een klaarstaande versie direct installeren (je blijft ingelogd)
let updLaatst = 0; document.addEventListener('visibilitychange', () => { if (!DEMO && !document.hidden && Date.now() - updLaatst > 5000) { updLaatst = Date.now(); zoekUpdate(true, true); } });
if (!DEMO && /[?&]update=1/.test(location.search)) { history.replaceState(null, '', location.pathname); setTimeout(updateVanMelding, 500); }
if (!DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.update) updateVanMelding(); });

/* ---------- pushmeldingen ---------- */
const SOORTEN = BESTEL_OD.filter(o => o !== 'gm').map(o => ['bestel_' + o, 'Besteldag ' + odNaam(o), `Op de besteldag een herinnering om ${odNaam(o)} te bestellen`, 'o_' + o]).concat([['update', 'Nieuwe versie van de app', 'Tik op de melding en de app werkt zichzelf bij'], ['boek', 'Nieuw bestelboek', 'Wat er nieuw is en wat uit het assortiment gaat'], ['export', 'Dag-export ontbreekt', 'Als de verkoop van gisteren nog niet is geüpload', 'upload'], ['inout', 'In/out bijna op', 'Als een in/out-artikel te vroeg op dreigt te raken', 'inout'], ['deadline', 'Besteldeadline', 'Een half uur voor de deadline als er nog iets open staat', 'afvinken'], ['week', 'Weekoverzicht', 'Elke maandag een samenvatting van vorige week'], ['taak', 'Taken en berichten', 'Als iemand je een taak of bericht stuurt'], ['pcstil', 'Pc stuurt niets', 'Als er 24 uur geen dag-export binnenkomt', 'upload'], ['auto', 'Automatische upload', 'Als de dag-export vanzelf is binnengekomen (alleen beheerders)', 'x_beheer'], ['folder', 'Nieuwe folderplanning', 'Als de folderplanning van een nieuwe week online staat', 'o_kw']]);
function pushStatus() {
  if (DEMO) return 'demo';
  if (INAPP) return 'granted'; // 2.33: meldingen lopen via Coop Winkelapp
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'niet';
  return Notification.permission;
}
async function pushAbo() {
  if (INAPP) { const w = waNu('waWinkel'), u = waNu('waWie'); if (!w || !u) throw new Error('Niet ingelogd in de Winkelapp'); const ep = `wa:${w}:${u}`; return { endpoint: ep }; }
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) { const b64 = VAPID_PUB.replace(/-/g, '+').replace(/_/g, '/'); const raw = atob(b64 + '='.repeat((4 - b64.length % 4) % 4)); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, c => c.charCodeAt(0)) }); }
  return sub.toJSON();
}
async function pushOpslaan(uit) {
  const sub = await pushAbo(); const cur = ls.get('cba-push') || {};
  const row = { winkel_id: W, endpoint: sub.endpoint, sub, wie: wieSleutel(), rol: mag('upload') ? 'beheer' : 'medewerker', uit: uit || cur.uit || [] };
  if ((await rpc('push_abo', { w: W, ep: row.endpoint, sub: row.sub, wie: row.wie, uit: row.uit })) === false) throw new Error('de server weigert dit toestel'); ls.set('cba-push', { endpoint: sub.endpoint, uit: row.uit }); return row; // 2.34: geen oude terugval meer (die is sinds 2.29 dicht); 2.29: push alleen voor je eigen toestel (oude manier tot de database is bijgewerkt)
}
/* 2.34: foutmelding in gewone taal */
const pushFout = e => { const m = String((e && e.message) || e); return /23514|check constraint/i.test(m) ? 'de server-update (SQL) is nog niet gedraaid' : /401|JWT|jwt/.test(m) ? 'je sessie is verlopen, log opnieuw in' : /42501|row-level|permission/i.test(m) ? 'geen toegang, log opnieuw in' : /Failed to fetch|NetworkError|Load failed/i.test(m) ? 'geen internet' : m.slice(0, 120); };
function renderMeldingen() {
  const v = $('#view'); const st = pushStatus(); const cur = ls.get('cba-push');
  const uit = (cur && cur.uit) || [];
  let h = '<div class="blk"><h2>Pushmeldingen</h2>' + (INAPP ? '<p class="small">Meldingen van Bestellen komen binnen via Coop Winkelapp. Krijg je niets? Zet meldingen aan in de Winkelapp bij Meer › Meldingen.</p>' : '');
  if (st === 'demo') h += '<p class="small">In de testversie werken meldingen niet. In de echte app zet je ze hier aan.</p>';
  else if (st === 'niet') h += '<p>Zet de app eerst op je beginscherm: Safari → Deel → <b>Zet op beginscherm</b>. Open de app daarna vanaf het beginscherm en kom hier terug.</p>';
  else if (st === 'denied') h += '<p>Meldingen zijn geblokkeerd. Zet ze aan via Instellingen → Meldingen → Besteladvies.</p>';
  else if (!cur || st !== 'granted') h += '<p class="small">Krijg op de besteldag een herinnering, en een melding bij een nieuw bestelboek.</p><button class="btn" id="pAan" style="width:100%">Meldingen aanzetten</button>';
  else h += `<p class="small">Meldingen staan aan op dit toestel. Kies welke je wilt krijgen:</p><div class="list">${SOORTEN.filter(s => !s[3] || mag(s[3])).map(s => `<div class="it"><span><b>${s[1]}</b><br><span class="small">${s[2]}</span></span><input type="checkbox" class="schak" data-ps="${s[0]}" ${uit.includes(s[0]) ? '' : 'checked'}></div>`).join('')}</div><button class="btn sec" id="pTest" style="width:100%;margin-top:12px">Testmelding sturen</button>`;
  h += '</div>';
  if (mag('instellingen')) { const p = (S.inst && S.inst.push) || {}; h += `<div class="blk"><h2>Tijden</h2><div class="form"><div class="f"><label>Herinnering besteldag</label><input type="time" id="tB" value="${p.bestel || '08:30'}"></div><div class="f"><label>Controle dag-export</label><input type="time" id="tE" value="${p.export || '10:00'}"></div><div class="f"><label>Controle in/out</label><input type="time" id="tI" value="${p.inout || '11:00'}"></div><button class="btn" id="tSave">Tijden opslaan</button></div></div>`; }
  v.innerHTML = h;
  const aan = $('#pAan'); if (aan) aan.onclick = async () => { try { const p = INAPP ? 'granted' : await Notification.requestPermission(); if (p !== 'granted') { toast('Meldingen zijn niet toegestaan'); return render(); } await pushOpslaan([]); toast('Meldingen staan aan'); render(); } catch (e) { toast('Aanzetten mislukt: ' + pushFout(e), 6000); } };
  const huidigUit = () => { const u = new Set((ls.get('cba-push') || {}).uit || []); v.querySelectorAll('[data-ps]').forEach(x => x.checked ? u.delete(x.dataset.ps) : u.add(x.dataset.ps)); return [...u]; };
  v.querySelectorAll('[data-ps]').forEach(c => c.onchange = async () => { try { await pushOpslaan(huidigUit()); toast('Opgeslagen'); } catch (e) { toast('Opslaan mislukt: ' + pushFout(e), 6000); } });
  const t = $('#pTest'); if (t) t.onclick = async () => { try { t.disabled = true; const row = await pushOpslaan(huidigUit()); const r = await fetch(`${SB_URL}/functions/v1/stuur-push`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + await token() }, body: JSON.stringify({ soort: 'test', endpoint: row.endpoint, winkel: W }) }); const j = await r.json().catch(() => ({})); toast(r.ok ? 'Testmelding verstuurd' + (j.versie ? ' (functie ' + j.versie + ')' : '') : 'Mislukt: ' + (j.fout || j.message || j.msg || r.status), 6000); } catch (e) { toast('Mislukt: ' + pushFout(e), 6000); } finally { t.disabled = false; } };
  const ts = $('#tSave'); if (ts) ts.onclick = () => saveInst(Object.assign({}, S.inst || {}, { push: { bestel: $('#tB').value || '08:30', export: $('#tE').value || '10:00', inout: $('#tI').value || '11:00' } }));
}
async function pushBoek(bron, nieuw, uit) {
  if (DEMO) return;
  try { await fetch(`${SB_URL}/functions/v1/stuur-push`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + await token() }, body: JSON.stringify({ soort: 'boek', winkel: W, bron, nieuw, uit }) }); } catch (e) { }
}

function besteldag(od) {
  const lijst = bdLijst(od, 4); const vandaag = C.today();
  const cur = lijst.find(l => l.besteldag === ui.bd[od]) || lijst.find(l => l.besteldag >= vandaag || voortgang(od, l, true).open > 0) || lijst[0];
  return { lijst, cur };
}
