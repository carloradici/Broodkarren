/* ---------- deadlines per groep (1.13) ---------- */
const DL_ODS = { versunie: ['agf', 'vers', 'brood', 'diep'], vantol: ['kw'] };
const nuTs = () => C.today() + ' ' + nuHHMM();
const mooiGroep = g => { g = String(g || ''); return g === g.toUpperCase() ? g.charAt(0) + g.slice(1).toLowerCase() : g; };
function regelNaam(r) { if (r.naam) return r.naam; const g = (r.groepen || []).map(mooiGroep); return g.length <= 2 ? g.join(' en ') : `${g[0]}, ${g[1]} +${g.length - 2}`; }
function dlRegels() { return ((S.inst || {}).dlRegels || []).filter(r => r && r.t && (r.groepen || []).length); }
function dlVoor(lev, g, lv) {
  if (!lv) return null; const r = dlRegels().find(x => x.lev === lev && x.groepen.includes(g)) || null;
  const t = r ? r.t : ((S.inst || {}).deadline || {})[lev]; if (!t) return null;
  let dag = C.add(lv.besteldag, r ? +r.d || 0 : 0); if (dag >= lv.L) dag = C.add(lv.L, -1); if (dag < lv.besteldag) dag = lv.besteldag;
  return { dag, t, ts: dag + ' ' + t, regel: r };
}
function dlArt(a, lv) { if (onderdeelVan(a) === 'gm') return null; const lev = levVan(a); return lev === 'versunie' || lev === 'vantol' ? dlVoor(lev, groepVan(a), lv) : null; }
function dlKort(dg) { return dg.dag === C.today() ? `tot ${dg.t}` : `tot ${C.DAGEN[C.wd(dg.dag)]} ${dg.t}`; }
let odgCache = null;
function odGroepen(od) { if (!odgCache || odgCache.M !== M) odgCache = { M }; return odgCache[od] || (odgCache[od] = [...new Set(lijstArtikelen(od).map(groepVan))]); }
function bdLijst(od, n = 4) {
  const vandaag = C.today(); const sch = M.st.schema[od] || (od === 'gm' && M.st.schema.kw) || M.st.schema.vers || []; const verl = []; const lev = isKw(od) ? 'vantol' : 'versunie'; const nu = nuTs();
  const regels = dlRegels().filter(r => r.lev === lev && odGroepen(od).some(g => r.groepen.includes(g)) && (+r.d || 0) > 0);
  if (regels.length) for (let k = 3; k >= 1; k--) {
    const d = C.add(vandaag, -k); if (!sch.some(x => x.b === C.wd(d))) continue; const lv = C.levering(M, od, d); if (!lv || lv.L <= vandaag) continue;
    if (regels.some(r => (dlVoor(lev, r.groepen[0], lv) || {}).ts > nu)) verl.push(lv);
  }
  return verl.concat(C.besteldagen(M, od, n));
}
function groepRang(od) { const l = (S.inst && S.inst.groepVolgorde && S.inst.groepVolgorde[od]) || []; const m = {}; l.forEach((g, i) => m[g] = i); return m; }
/* 1.82: waarde van de geneesmiddelen-bestelling (inkoop excl.) tegen het minimum */
let gmC = null;
function gmWaarde() { const cur = besteldag('gm').cur; if (!cur) return null; const sig = Object.keys(S.bestel).length + '|' + cur.besteldag; if (gmC && gmC.M === M && gmC.sig === sig && Date.now() - gmC.t < 3000) return gmC.r;
  let adv = 0, besteld = 0; for (const a of lijstArtikelen('gm')) { if (a.uit || assStatus(a) !== 'in') continue; const f = (a.perHE ? (+a.he || 1) : 1) * (+a.ink || 0); if (!f) continue;
    const be = S.bestel[a.key + '|' + cur.besteldag], n = be && be.aantal !== null && be.aantal !== undefined ? +be.aantal : (C.advies(M, a.key, cur, vrVan(a.key), bestellingenVan(a.key)).adv || 0); adv += n * f; if (be && be.besteld) besteld += n * f; }
  gmC = { M, sig, t: Date.now(), r: { adv, besteld, cur } }; return gmC.r; }
function gmBanner() { const g = gmWaarde(); if (!g) return ''; const min = GM_MIN(), p = Math.min(100, Math.round(g.adv / min * 100)), e = x => '€ ' + C.fmt(Math.round(x));
  return `<div class="banner gmmin"><h3><span>💊 Bestelling nu ${e(g.adv)}</span><span class="small">min. ${e(min)}</span></h3><div class="gmbalk"><i style="width:${p}%"></i></div><div class="sub">${g.besteld ? `${e(g.besteld)} afgevinkt · ` : ''}${g.adv >= min ? '✓ Minimum gehaald, je kunt bestellen' : `Nog ${e(min - g.adv)} tot het minimum. Bestel pas als je ${e(min).replace(' ', '\u00a0')} haalt.`}</div></div>`; }
function lijstArtikelen(od) {
  const bron = bronVan(od); const b = S.boeken[bron];
  const lijst = Object.values(M.art).filter(a => (a.eigen ? a.od === od : b && a.bron === bron && onderdeelVan(a) === od) && !(a.uit && S.schapOk.has(a.key)));
  const rang = groepRang(od); const eerst = {}; lijst.forEach(a => { const g = groepVan(a); const i = a.i ?? 1e9; if (eerst[g] === undefined || i < eerst[g]) eerst[g] = i; });
  const gr = a => { const g = groepVan(a); return g in rang ? rang[g] : 1000 + eerst[g] / 1e9; };
  const bo = a => M.boInfo && M.boInfo[a.key] ? 0 : 1;
  if (routeAan(od)) { const r = new Map(lijst.map(a => [a, routeRang(a, gr(a))])); return lijst.sort((x, y) => bo(x) - bo(y) || r.get(x) - r.get(y)); }
  return lijst.sort((x, y) => bo(x) - bo(y) || gr(x) - gr(y) || (x.i ?? 1e9) - (y.i ?? 1e9));
}
function groepToon(a) { return M.boInfo && M.boInfo[a.key] ? '🥐 Bake-off' : groepVan(a);
}
function groepVan(a) { return a.groep || a.afd || ''; }
function zichtbaar(a, bd) {
  const st = assStatus(a); const r = S.assort[a.key]; const label = C.actieLabel(M, a.key);
  if (ui.q) { const q = ui.q.toLowerCase(); if (!(a.nr.includes(q) || (a.eigen ? (a.bst || '').includes(q) : (a.bst || '') === q) || zoekScore(ui.q, a.naam + ' ' + (a.merk || '')) > 0)) return false; }
  if (ui.groep && groepVan(a) !== ui.groep) return false;
  if (ui.fActie && !(label && label.some(l => l.t !== 'vorige'))) return false;
  if (!ui.fAlles && !ui.q && !ui.fActie) { const tonen = st === 'in' || a.uit || (st === 'gesaneerd' && !(r && r.schap_ok)); if (!tonen) return false; }
  if (ui.modus === 'besteld' && !ui.q) { const be = bd && S.bestel[a.key + '|' + bd.besteldag]; if (!(be && be.besteld)) return false; }
  if ((ui.fAdv || ui.fOpen) && !ui.q) {
    if (st !== 'in' || a.uit) return false;
    const ad = C.advies(M, a.key, bd, vrVan(a.key), bestellingenVan(a.key));
    if (ui.fAdv && !ad.adv) return false;
    if (ui.fOpen && bd.besteldag < C.today()) { const dg = dlArt(a, bd); if (!(dg && dg.ts > nuTs())) return false; }
    if (ui.fOpen) { const be = S.bestel[a.key + '|' + bd.besteldag]; const nodig = be && be.aantal !== null && be.aantal !== undefined ? be.aantal > 0 : ad.adv > 0; if ((!nodig && !(ui.blijf && ui.blijf.has(a.key))) || (be && be.besteld)) return false; }
  }
  return true;
}
/* 1.79: vorige bestelling (onderweg = levering nog niet geweest) */
function vorigeBestel(key, bd) { let v = null; for (const k in S.bestel) if (k.startsWith(key + '|')) { const b = S.bestel[k]; if (b.besteld && (!bd || b.besteldag < bd.besteldag) && (!v || b.besteldag > v.besteldag)) v = b; } return v && Object.assign({ weg: v.lever > C.today() || (v.lever === C.today() && new Date().getHours() < 12) }, v); }
function vorigeLbl(a, bd) { let v = vorigeBestel(a.key, bd); const o = oudBLees(); /* 11.70: ouder dan 3 weken uit oudB */
  if (!v) { const x = o && o.w === W && o.m[a.key]; if (x) v = { besteldag: x[0], aantal: x[1] }; else return o && o.w === W && o.van ? `<span class="lbl info">Nog nooit besteld (sinds ${C.fmtDag(o.van)})</span>` : ''; }
  const n = v.aantal !== null && v.aantal !== undefined ? ` · ${C.fmt(+v.aantal)} ${ehTxt(a, +v.aantal)}` : '', wk = Math.floor(C.diff(v.besteldag, C.today()) / 7);
  return v.weg ? `<span class="lbl weg">🚚 Onderweg${n} · besteld ${C.fmtDag(v.besteldag)} · komt ${C.fmtDag(v.lever)}</span>` : `<span class="lbl info">Laatst besteld: ${C.fmtDag(v.besteldag)}${wk >= 2 ? ` · ${wk} weken geleden` : ''}${n}</span>`; }
function bestellingenVan(key) { const out = []; for (const k in S.bestel) if (k.startsWith(key + '|')) { const b = S.bestel[k]; const lc = S.lever && S.lever[key + '|' + b.lever]; out.push(lc && lc.ok === false && b.aantal !== null && b.aantal !== undefined ? Object.assign({}, b, { aantal: Math.max(0, +b.aantal - (+lc.mist || +b.aantal)) }) : b); } return out; }

function lijstMenu(od, cur, arts, bdSleutel) {
  const st = cur ? voortgang(od, cur) : null; const opties = [];
  const teller = !mag('bestellen') && !mag('afvinken');
  if (cur && mag('afvinken') && st && st.open) opties.push(['klaar', '✅', 'Alles afvinken als besteld', `De ${st.open} artikelen met advies in één keer`]);
  if (cur && mag('afvinken')) { const tn = terminalLijst(od, cur).length; opties.push(['term', '📲', 'Naar de terminal', tn ? `${tn} afgevinkte artikelen als QR-code, om met de terminal te scannen` : 'Vink eerst artikelen af als besteld; daarna zie je ze hier als QR-code']); }
  if (!teller) opties.push(['prt', '👁️', 'Bestellijst als pdf', 'Met QR-codes, om te printen of te delen']);
  if (cur && mag('afvinken')) opties.push(['ctl', '🔍', 'Controle met terminal', 'Vrijwillig: vergelijk met je bestelgeschiedenis']);
  if (!beheerNamen().includes(mijnNaam())) opties.push(['bericht', '✉️', 'Bericht voor ' + beheerNamen().join(' of '), 'Bijvoorbeeld een tekort of iets wat niet klopt']);
  if (cur && S.notities[bdSleutel]) opties.push(['bdNot', '📝', 'Notitie bij deze besteldag', '']);
  if (mag('saneren')) opties.push(['eigAdd', '➕', 'Artikel toevoegen', 'Een artikel dat niet in het bestelboek staat']);
  if (!teller) opties.push(['fAct', ui.modus === 'acties' ? '✅' : '🏷️', 'Alleen acties', ui.modus === 'acties' ? 'Staat aan · tik om uit te zetten' : ''], ['telA', ui.telAlle ? '✅' : '🔢', 'Tellen bij elk artikel tonen', ui.telAlle ? 'Staat aan' : 'Standaard alleen als de app erom vraagt']);
  if (mag('heleboek')) opties.push(['heleBoek', ui.fAlles ? '✅' : '📚', ui.fAlles ? 'Hele boek tonen: aan' : 'Hele boek tonen', 'Ook artikelen buiten jullie assortiment']);
  const ov = sheet(`<h2 style="margin:0 0 4px">Meer opties</h2>${opties.map(o => `<button class="belrij" data-lm="${o[0]}"><span class="ic">${o[1]}</span><span><b>${o[2]}</b>${o[3] ? `<small>${o[3]}</small>` : ''}</span><span class="pijl">›</span></button>`).join('')}<button class="btn sec" data-x style="margin-top:10px">Sluiten</button>`, (e, o) => {
    const b = e.target.closest('[data-lm]'); if (!b) return; o.remove(); const k = b.dataset.lm;
    if (k === 'klaar') allesBesteld(od, cur);
    if (k === 'term') terminalModus(od, cur);
    if (k === 'telB') telModus(od, arts.filter(a => !a.uit && assStatus(a) === 'in'), false, true);
    if (k === 'telS') telModus(od, [], true);
    if (k === 'prt') printOpties(od, lijstArtikelen(od));
    if (k === 'ctl') controleSheet(od, cur);
    if (k === 'bericht') berichtMaken(`${odNaam(od)}${cur ? ' · bestellen ' + C.fmtDag(cur.besteldag) : ''}: `);
    if (k === 'bdNot') notitieBewerk(bdSleutel, `${odNaam(od)} – bestellen ${C.fmtDag(cur.besteldag)}`);
    if (k === 'eigAdd') eigenBewerk(null, od);
    if (k === 'heleBoek') { ui.fAlles = !ui.fAlles; saveUi(); render(); }
    if (k === 'fAdv' || k === 'fAct') { const m = k === 'fAdv' ? 'advies' : 'acties'; ui.modus = ui.modus === m ? 'alles' : m; ui.fAdv = ui.modus === 'advies'; ui.fActie = ui.modus === 'acties'; ui.fOpen = false; saveUi(); render(); }
    if (k === 'telA') { ui.telAlle = !ui.telAlle; saveUi(); render(); }
  });
}
/* 1.76: na scannen terug naar de lijst, bij het gescande artikel */
function terugNaLijst(key, m) { const t = ui.vanScan; ui.vanScan = null; if (!t) return; ui.q = ''; ui.fAlles = t.fA; ui.modus = m || t.m; ui.fOpen = t.m === 'todo'; ui.fAdv = false; ui.fActie = false; ui.spring = key; render(); }
let lazy = null;
function renderLijst(od, soft) {
  const v = $('#view'); const bron = bronVan(od);
  const boek = S.boeken[bron];
  const { lijst, cur } = besteldag(od);
  // 1.65: ingeklapte groepen per lijst en besteldag (nieuwe besteldag = alles open)
  const dk = od + '|' + (cur ? cur.besteldag : ''), dAlle = ls.get('cba-dicht') || {}; const dicht = new Set(dAlle[dk] || []); const bewaarDicht = () => ls.set('cba-dicht', { [dk]: [...dicht], ...Object.fromEntries(Object.entries(dAlle).filter(([k]) => k !== dk && k.split('|')[1] >= C.today())) });
  const y = window.scrollY;
  const alleArts = lijstArtikelen(od);
  const groepen = [...new Set(alleArts.filter(a => ui.fAlles || assStatus(a) === 'in').map(groepVan))];
  const bdSleutel = cur ? `b:${od}:${cur.besteldag}` : '';
  if (!ui.modus) ui.modus = ui.fOpen ? 'todo' : ui.fAdv ? 'advies' : ui.fActie ? 'acties' : 'alles';
  const zetModus = m => { ui.modus = m; ui.fOpen = m === 'todo'; ui.fAdv = m === 'advies'; ui.fActie = m === 'acties'; ui.groep = ''; saveUi(); if (['todo', 'alles', 'besteld'].includes(m) && !ui.q && !beginner() && mag('bestellen')) { const k = 'cba-modus-' + wieSleutel(); ls.set(k, Object.assign(ls.get(k) || {}, { [od]: m })); } };
  if ((beginner() || !mag('bestellen')) && !ui.q) { if (!window.__E2E_ALLES) ui.modus = 'todo'; }
  zetModus(ui.modus);
  const ci = cur ? lijst.indexOf(cur) : -1;
  const st = cur ? voortgang(od, cur, cur.besteldag < C.today()) : null; const klaar = st ? st.nodig - st.open : 0;
  const leeg = !boek || !M.dagLijst.length, teller = !mag('bestellen') && !mag('afvinken');
  let html = `<div class="bar lijstkop">
  ${teller ? '' : cur ? `<div class="bdkop"><button class="bdpijl" id="bdV" ${ci > 0 ? '' : 'disabled'} aria-label="Vorige besteldag">‹</button><div class="bdmid"><b>Bestellen ${C.DAGNAAM[C.wd(cur.besteldag)]} ${C.fmtDag(cur.besteldag).split(' ')[1]}</b><span>${lijstAftel(od, cur)}levering ${C.fmtDag(cur.L)}${!leeg && st.nodig ? ` · ${st.open ? `${klaar} van ${st.nodig} besteld` : '✓ alles besteld'}` : ''}</span></div><button class="bdpijl" id="bdN" ${ci < lijst.length - 1 ? '' : 'disabled'} aria-label="Volgende besteldag">›</button>${!leeg && st.nodig && klaar ? `<div class="vgbalk ${st.open ? '' : 'klaar'}"><div style="width:${Math.round(klaar / st.nodig * 100)}%"></div></div>` : ''}</div>` : '<div class="bdkop"><div class="bdmid"><b>Geen besteldag</b><span>Stel de besteldagen in onder Kantoor</span></div></div>'}
  ${od === 'gm' && cur && !teller ? gmBanner() : ''}
  ${od !== 'gm' && cur && cur.besteldag < C.today() ? `<div class="banner dlnog"><h3>⏰ Nog te bestellen: ${dlRegels().filter(r => r.lev === (isKw(od) ? 'vantol' : 'versunie') && odGroepen(od).some(g => r.groepen.includes(g))).map(r => [r, dlVoor(r.lev, r.groepen[0], cur)]).filter(x => x[1] && x[1].ts > nuTs()).map(([r, dg]) => `${esc(regelNaam(r))} ${dlKort(dg)}`).join(', ')}</h3><div class="sub">De andere groepen van deze bestelling zijn al voorbij.</div></div>` : ''}
  ${cur && !leeg && !st.nodig && !teller ? '<div class="vgtxt">Geen advies voor deze dag. Kies "Alle artikelen" om zelf te bestellen.</div>' : ''}
  <div class="row zoekrij"><input type="search" id="q" placeholder="🔍 Zoek artikel" value="${esc(ui.q)}"><button class="btn sm sec scanknop" id="scanB" aria-label="Scannen">📷 Scan</button><button class="btn sm sec scanknop" id="lijstMenu" aria-label="Meer opties">⋯</button></div>${ui.fAlles ? '<div class="small">Hele bestelboek staat aan (⋯)</div>' : ''}
  <div id="weer"></div>
  ${cur ? notitieHtml(bdSleutel) : ''}
  ${cur && !leeg && st.nodig && !st.open && !kantoorMag() && !ui.q ? `<div class="blk klaarblok"><div style="font-size:56px">✅</div><h2>Klaar! ${esc(odNaam(od))} is besteld.</h2><p class="small">${st.nodig} artikelen. Goed bezig!</p><button class="btn" id="klaarHome" style="width:100%">Terug naar Home</button></div>` : ''}
  ${beginner() || !mag('bestellen') ? '' : `<div class="segment licht modus">${[['todo', 'Nog te bestellen'], ['alles', 'Alle artikelen']].concat(cur ? [['besteld', `Besteld (${alleArts.filter(a => (S.bestel[a.key + '|' + cur.besteldag] || {}).besteld).length})`]] : []).map(([k, l]) => `<button class="${ui.modus === k ? 'aan' : ''}" data-mod="${k}">${l}</button>`).join('')}${ui.modus === 'advies' || ui.modus === 'acties' ? `<button class="aan" data-mod="alles">${ui.modus === 'advies' ? 'Met advies' : 'Acties'} ✕</button>` : ''}</div>`}${cur && !leeg ? telVraagHtml(od, cur) : ''}${!ui.q && ui.modus !== 'besteld' && alleArts.length > 8 ? `<button class="btn sm sec klapalles" id="klapA">${dicht.size ? '▾ Alles uitklappen' : '▸ Alles inklappen'}</button>` : ''}</div>`;
  if (leeg) html += `<div class="blk leegblok"><h2>Nog geen bestelboek of verkoopcijfers</h2><p class="small">${!boek ? `Het bestelboek van ${bron === 'vers' ? 'Versunie' : 'Van Tol'} ontbreekt. ` : ''}${!M.dagLijst.length ? 'Er zijn nog geen dag-exports uit CasPos. ' : ''}${mag('upload') ? 'Upload ze via Kantoor, daarna zie je hier het advies.' : 'De beheerder zet dit klaar. Daarna zie je hier het advies.'}</p>${mag('upload') ? '<button class="btn" id="naarBeheer" style="width:100%">Naar Kantoor</button>' : ''}</div>`;
  else { const last = M.dagLijst[M.dagLijst.length - 1]; const oud = C.diff(last, C.today()); if (oud > 2 && (isBeheer() || mag('upload'))) html += `<div class="banner warn"><h3>Verkoop t/m ${C.fmtDag(last)}</h3><div class="sub">De laatste dag-export is ${oud} dagen oud. Het advies is minder nauwkeurig.</div></div>`; }
  const t = (() => { let n = 0, u = 0; if (boek) { n = (boek.nieuw || []).filter(nr => M.art[bron + ':' + nr] && onderdeelVan(M.art[bron + ':' + nr]) === od).length; u = (boek.uit || []).filter(a => !a.arch && !S.schapOk.has(bron + ':' + a.nr) && M.art[bron + ':' + a.nr] && onderdeelVan(M.art[bron + ':' + a.nr]) === od).length; } for (const k in S.assort) { const r = S.assort[k], a = M.art[k]; if (!a || onderdeelVan(a) !== od || r.schap_ok) continue; if (r.status === 'gesaneerd') u++; if (r.status === 'in' && r.opgenomen) n++; } return { n, u }; })();
  if (t.n || t.u) html += `<div class="banner"><h3><span>Assortiment gewijzigd</span><button class="btn sm sec" id="assT">Bekijk</button></h3><div class="sub">${t.n} nieuw · ${t.u} schap opnieuw indelen</div></div>`;
  if (cur && !leeg) html += boBanner(alleArts, cur);
  let arts = alleArts.filter(a => zichtbaar(a, cur)), nulVan = -1;
  let extraNaam = 'Zonder advies';
  if (cur && ui.modus === 'todo' && !ui.q && kantoorMag()) { const tw = alleArts.filter(a => !a.uit && assStatus(a) === 'in' && (!ui.groep || groepVan(a) === ui.groep) && !S.bestel[a.key + '|' + cur.besteldag] && C.advies(M, a.key, cur, vrVan(a.key), bestellingenVan(a.key)).twijfel); if (tw.length) { extraNaam = 'Even kijken'; nulVan = arts.length; if (ui.toonNul) arts = arts.concat(tw); else arts.nulN = tw.length; } }
  if (cur && ui.modus === 'alles' && !ui.q) { const nul = arts.filter(a => { if (a.uit || assStatus(a) !== 'in') return false; const be = S.bestel[a.key + '|' + cur.besteldag]; return !(be && (be.besteld || (be.aantal != null && be.aantal !== ''))) && !C.advies(M, a.key, cur, vrVan(a.key), bestellingenVan(a.key)).adv; }); if (nul.length > 5) { const z = new Set(nul); arts = arts.filter(a => !z.has(a)); nulVan = arts.length; if (ui.toonNul) arts = arts.concat(nul); else arts.nulN = nul.length; } }
  const plat = ui.modus === 'besteld' && !ui.q && cur; if (plat) { const t = a => ((S.bestel[a.key + '|' + cur.besteldag] || {}).besteld_om || ''); arts = arts.slice().sort((x, y) => t(y) < t(x) ? -1 : t(y) > t(x) ? 1 : 0); }
  html += `<div id="lst" class="${plat ? 'plat' : ''}"></div>${ui.modus === 'besteld' && !ui.q ? '<button class="btn sec" id="eerB" style="width:100%;margin-top:14px">📜 Eerdere bestellingen</button>' : ''}`;
  if (cur && !leeg && st.nodig && mag('afvinken') && !ui.q) html += `<div class="klaarblok"><button class="btn klaarknop" id="klaarB">${st.open ? 'Klaar, alles besteld ✓' : '✓ Alles besteld'}</button>${terminalLijst(od, cur).length ? `<button class="btn sec" id="termB" style="width:100%;margin-top:8px">📲 Naar de terminal (${terminalLijst(od, cur).length})</button>` : ''}<p class="small">${st.open ? `Vinkt de ${st.open} artikelen met advies in één keer af.` : 'Goed bezig 👍'}</p></div>`;
  if (!arts.length && !leeg) html += `<div class="empty">${ui.q ? `Niets gevonden voor "${esc(ui.q)}".` : teller ? 'Hier valt nu niets te tellen.' : ui.modus === 'todo' ? (st && st.nodig ? '✓ Alles is besteld voor deze dag.' : '') : ui.modus === 'besteld' ? 'Nog niets besteld voor deze dag.' : 'Geen artikelen voor deze keuze.'}</div>`;
  zetHtml(v, html);
  const bv = $('#bdV'); if (bv) bv.onclick = () => { ui.bd[od] = lijst[ci - 1].besteldag; ui.blijf = null; render(); };
  const bnx = $('#bdN'); if (bnx) bnx.onclick = () => { ui.bd[od] = lijst[ci + 1].besteldag; ui.blijf = null; render(); };
  v.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => { zetModus(b.dataset.mod); render(); });
  const nb = $('#naarBeheer'); if (nb) nb.onclick = () => naarBeheer('upload');
  $('#lijstMenu').onclick = () => lijstMenu(od, cur, arts, bdSleutel);
  const tv = $('#telV'); if (tv) tv.onclick = () => telModus(od, telKeuze(od, cur).open.map(k => M.art[k]).filter(Boolean));
  const q = $('#q'); q.oninput = () => { if (!q.value.trim() && ui.vanScan) return terugNaLijst(ui.vanScan.key); ui.q = q.value.trim(); clearTimeout(q._t); q._t = setTimeout(render, 250); };
  const at = $('#assT'); if (at) at.onclick = () => ga('assort');
  const kb = $('#klaarB'); if (kb) kb.onclick = () => allesBesteld(od, cur); const tb = $('#termB'); if (tb) tb.onclick = () => terminalModus(od, cur);
  $('#scanB').onclick = () => scanStart(od);
  const kh = $('#klaarHome'); if (kh) kh.onclick = () => ga('home');
  const eb = $('#eerB'); if (eb) eb.onclick = () => { ui.eTerug = od; ga('eerder'); };
  const lst = $('#lst'); let pos = 0, lastG = null, lastP = -1; const ra = routeAan(od);
  const tel = {}, tk = (i, g) => (nulVan >= 0 && i >= nulVan ? 'x' : '') + g; arts.forEach((a, i) => { const g = tk(i, groepToon(a)); tel[g] = (tel[g] || 0) + 1; });
  const nulKop = () => `<button class="belrij nulkop" data-nul="1"><span class="ic">👀</span><span><b>${extraNaam} (${ui.toonNul ? arts.length - nulVan : arts.nulN})</b><small>${extraNaam === 'Even kijken' ? 'Weinig nodig en voorraad onbekend: kijk zelf op het schap' : 'Artikelen zonder advies'}</small></span><span class="pijl">${ui.toonNul ? '▴' : '▾'}</span></button>`;
  const chunk = () => {
    const end = Math.min(arts.length, pos + 40); let h = '';
    for (; pos < end; pos++) { if (pos === nulVan && ui.toonNul) { h += nulKop(); lastG = null; } const a = arts[pos]; const g = groepToon(a); if (plat) { h += kaart(a, cur, true); continue; } if (ra) { const p = routePad(a); if (p !== lastP) { h += `<div class="padkop">${p ? 'Pad ' + p : 'Zonder pad'}</div>`; lastP = p; lastG = null; } } if (g !== lastG) { const dg = cur ? dlArt(a, cur) : null; const dv = dg && dg.ts < nuTs(); const gk = tk(pos, g), zu = !ui.q && dicht.has(gk); h += `<div class="grp klapbaar ${dv ? 'dlvoorbij' : ''}" data-grp="${esc(gk)}"><span><i class="gpijl">${zu ? '▸' : '▾'}</i> ${esc(g || 'Overig')}${dg ? `<em class="dltag">⏰ ${dv ? 'deadline voorbij' : dlKort(dg)}</em>` : ''}</span><small>${tel[tk(pos, g)]} artikel${tel[tk(pos, g)] === 1 ? '' : 'en'}</small></div>`; lastG = g; } const laatste = pos + 1 >= arts.length || groepToon(arts[pos + 1]) !== g; if (ui.q || !dicht.has(tk(pos, g))) h += kaart(a, cur, laatste); }
    if (pos >= arts.length && nulVan >= 0 && !ui.toonNul) h += nulKop();
    lst.insertAdjacentHTML('beforeend', h);
    if (pos < arts.length) { const s = document.createElement('div'); s.className = 'more'; lst.appendChild(s); lazy && lazy.disconnect(); lazy = new IntersectionObserver(en => { if (en[0].isIntersecting) { lazy.disconnect(); s.remove(); chunk(); } }, { rootMargin: '800px' }); lazy.observe(s); }
  };
  if (lazy) lazy.disconnect();
  chunk();
  { const dy = soft ? y : window.__doelY || 0; if (dy) { while (pos < arts.length && document.body.scrollHeight < dy + innerHeight + 400) chunk(); window.scrollTo(0, Math.min(dy, maxY())); } else window.scrollTo(0, 0); }
  /* 1.76: terugspringen naar het laatst bestelde artikel (of het gescande artikel) */
  if (ui.spring && plat) { ui.spring = null; window.scrollTo(0, 0); }
  if (ui.spring && !ui.q) { const sp = ui.spring; ui.spring = null; let i = -1;
    if (typeof sp === 'string') { i = arts.findIndex(a => a.key === sp); if (i < 0) { const vi = alleArts.findIndex(a => a.key === sp); i = arts.findIndex(a => alleArts.indexOf(a) > vi); } }
    else if (cur && (ui.modus === 'alles' || ui.modus === 'besteld')) arts.forEach((a, j) => { const be = S.bestel[a.key + '|' + cur.besteldag]; if (be && be.besteld) i = j; });
    if (i >= 0) { while (pos <= i && pos < arts.length) chunk(); const c = lst.querySelector(`.card[data-k="${CSS.escape(arts[i].key)}"]`); if (c) window.scrollTo(0, Math.min(maxY(), Math.max(0, c.getBoundingClientRect().top + window.scrollY - innerHeight / 3))); } }
  lst.onclick = e => { if (e.target.closest('[data-nul]')) { ui.toonNul = !ui.toonNul; return render(true); } const gr = e.target.closest('[data-grp]'); if (gr && !ui.q) { const k = gr.dataset.grp; dicht.has(k) ? dicht.delete(k) : dicht.add(k); bewaarDicht(); return render(true); } onKaartKlik(e); };
  const ka = $('#klapA'); if (ka) { const alleDicht = Object.keys(tel).length > 0 && Object.keys(tel).every(k => dicht.has(k)); ka.textContent = alleDicht ? '▾ Alles uitklappen' : '▸ Alles inklappen'; ka.onclick = () => { if (alleDicht) dicht.clear(); else Object.keys(tel).forEach(k => dicht.add(k)); bewaarDicht(); render(true); }; } lst.onchange = onKaartWijzig;
  lst.onfocusin = e => { if (e.target.dataset && e.target.dataset.in) e.target.select(); };
  lst.oninput = e => { const c = e.target.closest('.card'); if (!c || e.target.dataset.in !== 'b') return; const b = c.querySelector('[data-bok],[data-neem]'), a = M.art[c.dataset.k]; if (b && a) { const n = e.target.value === '' ? +e.target.dataset.adv || 0 : C.num(e.target.value); b.innerHTML = n > 0 ? knopTekst(a, n) : '✓ Niets bestellen'; } autoBesteld(c); };

  if (cur) toonWeer(od, cur);
}
const EH = { DS: ['doos', 'dozen'], KR: ['krat', 'kratten'], ZK: ['zak', 'zakken'], PK: ['pak', 'pakken'], TR: ['tray', 'trays'], BS: ['bos', 'bossen'], KI: ['kist', 'kisten'], BK: ['bak', 'bakken'], NT: ['net', 'netten'], EM: ['emmer', 'emmers'], FL: ['fles', 'flessen'], CO: ['colli', 'colli'], HE: ['doos', 'dozen'], OM: ['omdoos', 'omdozen'], ST: ['stuk', 'stuks'], BL: ['blik', 'blikken'], PL: ['plaat', 'platen'], RL: ['rol', 'rollen'] };
const ehCode = a => String(a.eh || '').trim().toUpperCase().slice(0, 2);
const kwDoos = a => a.bron === 'kw' && a.perHE;
function ehMv(a, n) { return (kwDoos(a) ? EH.DS : EH[ehCode(a)] || ['verpakking', 'verpakkingen'])[n === 1 ? 0 : 1]; }
const KWSTUK = { BS: ['bus', 'bussen'], PT: ['pot', 'potten'], TB: ['tube', 'tubes'], CN: ['jerrycan', 'jerrycans'] };
function stukMv(a, n) { const c = ehCode(a), e = kwDoos(a) && !['DS', 'KR', 'CO', 'OM', 'HE'].includes(c) && (KWSTUK[c] || EH[c]); return e ? e[n === 1 ? 0 : 1] : n === 1 ? 'stuk' : 'stuks'; }
function ehTxt(a, n) { return a.perHE ? ehMv(a, n) : eenheid(a) === 'st' ? (n === 1 ? 'stuk' : 'stuks') : eenheid(a); }
function heTekst(a) { if (!a.perHE) return 'per stuk'; if (kwDoos(a)) return `doos van ${C.fmt(a.he)} ${stukMv(a, a.he)}`; const e = EH[ehCode(a)] || ['verpakking']; return `${e[0]} van ${C.fmt(a.he)}${a.kg ? ' kg' : ''}`; }
function eenheid(a) { const k = M.keys[a.key]; return k && k.kg ? 'kg' : 'st'; }
function knopTekst(a, n) { return `✓ Besteld · ${C.fmt(n)} ${ehTxt(a, n)}${kwDoos(a) ? `<small>${C.fmt(n * a.he)} ${stukMv(a, n * a.he)}</small>` : ''}`; }
function kaart(a, bd, laatste) {
  const k = M.keys[a.key]; const wt = C.weekTabel(M, a.key); const lbl = C.actieLabel(M, a.key);
  const st = assStatus(a); const r = S.assort[a.key]; const san = st === 'gesaneerd'; const niet = st === 'niet';
  const vr = S.voorraad[a.key]; const vrVandaag = vr && vr.dag === C.today() ? vr.aantal : '';
  const ad = san || niet ? { adv: 0, need: 0, days: [], stock: null } : C.advies(M, a.key, bd, vrVan(a.key), bestellingenVan(a.key));
  const be = S.bestel[a.key + '|' + bd.besteldag];
  const u = eenheid(a); const rT = mag('tellen'), rB = mag('bestellen'), rA = mag('afvinken'), teller = !rB && !rA; const isB = !!(be && be.besteld);
  const heTxt = heTekst(a);
  const advTxt = ad.adv ? `${ad.adv}` : '0';
  const advSub = ad.adv ? (a.perHE ? `${ehMv(a, ad.adv)} · ${C.fmt(ad.adv * a.he)} ${u === 'st' ? (kwDoos(a) ? stukMv(a, ad.adv * a.he) : 'st') : u}` : (u === 'st' ? (ad.adv === 1 ? 'stuk' : 'stuks') : u)) : ad.twijfel ? '👀 even kijken' : 'geen advies';
  const comp = S.pref && S.pref.compact; const telT = rT && (ui.telAlle || vrVandaag !== '' || (ui.telK && ui.telK.has(a.key)) || (bd && telKeuze(onderdeelVan(a), bd).alle.includes(a.key)));
  let tbl = `<table class="wk"><tr><th></th>${C.DAGEN.map(d => `<th>${d}</th>`).join('')}<th>wk</th></tr>`;
  for (const [ri, r2] of wt.rows.entries()) { if (comp && ri !== 2) continue; let s = 0, any = false; tbl += `<tr><td class="l">${r2.week}</td>${r2.cells.map(c => { if (c.v !== null) { s += c.v; any = true; } return `<td class="${c.actie ? 'a' : ''} ${c.dag === C.today() ? 'today' : ''}">${c.v === null ? '' : C.fmt(c.v)}</td>`; }).join('')}<td>${any ? C.fmt(s) : ''}</td></tr>`; }
  tbl += `<tr class="gd"><td class="l">gem.</td>${wt.gd.map(g => `<td>${C.fmt(g)}</td>`).join('')}<td class="gwt">${C.fmt(wt.gwt)}</td></tr></table>`;
  const labels = [];
  { const dm = d => `${+d.slice(8)}-${+d.slice(5, 7)}`, gez = new Set(); // 2.20: met actieweek, tik = actieplanning van die week
    (M.actieArt[a.key] || []).filter(x => x.plek && x.zon >= C.today()).sort((x, y) => x.mon.localeCompare(y.mon)).forEach(pa => { const wk = weekSleutel(pa.mon); if (gez.has(wk)) return; gez.add(wk);
      labels.push(`<button class="lbl info" data-kwwk="${wk}">📍 ${esc(pa.plek)} · wk ${+wk.slice(5)} (${dm(pa.mon)} t/m ${dm(pa.zon)})${pa.plekF > 0 && pa.plekF !== 1 ? ' ×' + String(pa.plekF).replace('.', ',') : ''}</button>`); }); }
  if (lbl && !teller) for (const l of lbl) { if (l.t === 'vorige') continue; labels.push(`<span class="lbl ${l.t}">Actie ${l.t} week${l.dag !== null && l.dag !== undefined ? ' (' + C.DAGNAAM[l.dag] + ')' : ''} · ${l.folder ? 'folder' : 'in de winkel'}</span>`); }
  let prijsInfo = ''; if (lbl) { const l0 = lbl[0]; prijsInfo = (`<span class="lbl info">${l0.cap ? '€ ' + l0.cap.toFixed(2).replace('.', ',') : ''}${l0.opm && !/^(maandag|dinsdag|woensdag|donderd|vrijdag|zaterdag|zondag)$/i.test(l0.opm) ? ' · ' + esc(l0.opm) : ''}${l0.disc ? ' · −' + Math.round(l0.disc * 100) + '%' : ''}</span>`); }
  if (a.eigen) { labels.push('<span class="lbl eigen">Eigen artikel</span>'); const bk = eigenInBoek(a); if (bk) labels.push(`<span class="lbl chk">Staat nu in het bestelboek</span>${mag('saneren') ? `<button class="link" data-eigover="${bk.key}">Boekartikel overnemen</button>` : ''}`); }
  else if (a.nieuw) labels.push('<span class="lbl nieuw">Nieuw in assortiment</span>');
  if (st === 'in' && r && r.opgenomen && r.sinds && C.diff(r.sinds, C.today()) <= 28) labels.push(`<span class="lbl nieuw">Opgenomen ${C.fmtDag(r.sinds).split(' ')[1]} · ${esc(ini(r.door))}</span>`);
  if (!teller && bd) { const vl = vorigeLbl(a, bd); if (vl) labels.unshift(vl); }
  if (a.uit) labels.push('<span class="lbl uit">Uit het bestelboek</span>');
  if (nietGeleverd(a.key)) labels.push('<span class="lbl uit">Vorige keer niet geleverd</span>');
  if (S.leeg && S.leeg[a.key + '|' + C.today()]) labels.push('<span class="lbl uit">🚫 Vandaag leeg gemeld</span>');
  if (bd && !a.uit && telKeuze(onderdeelVan(a), bd).open.includes(a.key)) labels.push('<span class="lbl tel">Tellen</span>');
  if (san) labels.push(`<span class="lbl uit">${a.nieuw && r.schap_ok ? 'Niet in assortiment' : 'Gesaneerd'} ${r.sinds ? C.fmtDag(r.sinds).split(' ')[1] : ''} · ${esc(ini(r.door))} – niet meer bestellen</span>`);
  if (niet) labels.push('<span class="lbl vorige">Niet in assortiment</span>');
  if (a.check && mag('instellingen')) labels.push('<span class="lbl chk">Besteleenheid controleren</span>');
  const dagenTxt = ad.days.length ? ad.days.map(d => C.DAGEN[C.wd(d)]).join(', ') : '';
  let why = `Verwacht ${dagenTxt}: <b>${C.fmt(ad.need)} ${u}</b>`;
  if (ad.min) why += ` · min. schap ${C.fmt(ad.min)}`;
  if (ad.per && ad.adv) why += ` · afgerond: bestel per ${ad.per}`;
  if (ad.lf && ad.lf !== 1) why += ` · ${ad.lf > 1 ? '📈 je bestelt meestal meer' : '📉 je bestelt meestal minder'}: advies ×${C.fmt(ad.lf)}`;
  if (ad.mL && ad.adv === ad.mL && ad.mL > (ad.ruw || 0)) why += ` · minimaal ${C.fmt(ad.mL)} ${ehTxt(a, ad.mL)} (zo bestel je het meestal)`;
  if (ad.derv) why += M.dervSchat && M.dervSchat[a.key] ? ` · geschatte derving 4 wk ${C.fmt(ad.derv)} (besteld ${C.fmt(M.dervSchat[a.key].besteld)}, verkocht ${C.fmt(M.dervSchat[a.key].verkocht)}${ad.dervKorting ? `, advies −${Math.round(ad.dervKorting * 100)}%` : ''})` : ` · derving 4 wk ${C.fmt(ad.derv)}${ad.dervKorting ? ` (advies −${Math.round(ad.dervKorting * 100)}%)` : ''}`;
  if (ad.weer && Math.abs(ad.weer) >= 0.03) why += ` · weer: advies ${ad.weer > 0 ? '+' : '−'}${Math.round(Math.abs(ad.weer) * 100)}%`;
  if (ad.houdb) why += ` · houdbaar ${ad.houdb} ${ad.houdb === 1 ? 'dag' : 'dagen'}: alleen voor ${ad.days.map(d => C.DAGEN[C.wd(d)]).join(', ')}`;
  if (ad.leegN) why += ` · ${ad.leegN}× leeg in 4 wk${ad.leegBoost ? ` (advies +${Math.round(ad.leegBoost * 100)}%)` : ''}`;
  if (ad.start) why += ' · nieuw: startadvies op basis van de groep';
  { const rv = vrVan(a.key); if (rv && rv.restant) why += ` · actie-restant wk ${rv.week} ±${C.fmt(rv.aantal)}`; }
  if (ad.schat) { const vs = vrVan(a.key); why += ` · voorraad ± ${C.fmt(vs.aantal)} (geschat: ${vs.geteld ? 'geteld ' + C.fmtDag(vs.van) + ', ' : ''}${vs.gel ? C.fmt(vs.gel) + ' geleverd' + (vs.geteld ? '' : ' ' + C.fmtDag(vs.van)) + ', ' : ''}${C.fmt(vs.verk || 0)} verkocht)`; }
  if (ad.stock !== null && ad.stock !== undefined) why += ` · voorraad bij levering ±${C.fmt(Math.max(0, ad.stock))}`;
  if (ad.twijfel) why += (ad.stock === null ? ' · voorraad onbekend en maar 1 nodig: kijk even in het schap' : ' · minder dan 60% van een doos nodig: even kijken');
  else if (vr && vr.dag) why += ` · laatst geteld ${C.fmtDag(vr.dag)}: ${C.fmt(vr.aantal)}${vr.door ? ' (' + esc(ini(vr.door)) + ')' : ''}`;
  const kanSan = mag('saneren');
  const assKnop = kanSan ? (san ? '<button class="link" data-ass="terug">Terugzetten in assortiment</button>' : niet ? '<button class="link" data-ass="op">+ Opnemen in assortiment</button>' : a.uit ? '' : '<button class="link rood" data-ass="san">Saneren</button>') : '';
  const besteldTxt = isB ? `✓ Besteld · ${esc(ini(be.besteld_door))} ${hhmm(be.besteld_om)}` : '';
  let onder;
  if (a.uit || san) onder = `${(a.uit && !S.schapOk.has(a.key)) || (san && !(r && r.schap_ok)) ? (mag('schap') ? `<div style="margin-top:10px"><button class="btn sm" data-schap="1">Schap klaar</button></div>` : '') : ''}`;
  else if (niet) onder = '';
  else {
    const hb = be && be.aantal !== null && be.aantal !== undefined, nB = hb ? +be.aantal : ad.adv, toonB = rB || (hb && rA);
    const knop = isB ? (rA ? `<button class="besteld aan" data-besteld="1">${besteldTxt}</button>` : `<div class="besteld aan">${besteldTxt}</div>`) : (rA || rB) && nB > 0 ? `<button class="besteld hoofd" ${rA ? 'data-bok' : 'data-neem'}="1">${knopTekst(a, nB)}</button>` : rA && hb ? `<button class="besteld" data-besteld="1">✓ Niets bestellen</button>` : '';
    const stpB = `<div class="stp ${rB ? '' : 'uit'}"><button data-s="b" data-d="-1" ${rB ? '' : 'disabled'}>−</button><input type="number" inputmode="decimal" data-in="b" class="${hb ? 'zelf' : ''}" value="${hb ? be.aantal : ''}" placeholder="${ad.adv || 0}" data-adv="${ad.adv || 0}" ${rB ? '' : 'disabled'}><button data-s="b" data-d="1" ${rB ? '' : 'disabled'}>+</button></div>`;
    const stpV = `<div class="stp"><button data-s="v" data-d="-1">−</button><input type="number" inputmode="decimal" data-in="v" value="${vrVandaag}" placeholder=""><button data-s="v" data-d="1">+</button></div>`;
    onder = telT && toonB ? `<div class="ctl"><div><label>Tellen</label>${stpV}</div><div><label>Bestellen</label>${stpB}</div></div>${knop}` : toonB ? `<div class="ctl rij">${stpB}${knop}</div>` : telT ? `<div class="ctl een"><div><label>Hoeveel liggen er?</label>${stpV}</div></div>` : knop;
  }
  const dgv = bd && !isB ? dlArt(a, bd) : null;
  return `<div class="card ${dgv && dgv.ts < nuTs() ? 'dlvoorbij' : ''} ${a.uit || san ? 'uit' : ''} ${niet ? 'niet' : ''} ${laatste ? 'laatste' : ''} ${isB ? 'isbesteld' : ''} ${ui.open && ui.open.has(a.key) ? 'open' : ''}" data-k="${a.key}">
  <div class="hd" data-meer="1"><div class="nm" ${a.eigen && mag('saneren') ? 'data-eig="' + esc(a.nr) + '"' : ''}>${a.foto ? `<img class="duimfoto" src="${a.foto}" alt="">` : ''}${esc(a.naam)}${a.eigen && mag('saneren') ? ' <span class="small">✎</span>' : ''}</div><div class="adv ${ad.adv ? '' : 'nul'}"><small>Advies</small><b>${advTxt}</b><span>${advSub}</span></div></div>
  <div class="meta">${a.merk ? '<b>' + esc(a.merk) + '</b> · ' : ''}${a.eigen ? esc(a.artNr || 'zonder nummer') + ' · ' + esc(LEV_NAAM[a.lev] || '') : a.nr} · ${heTxt}</div>${!a.uit && !niet && !teller ? colloHtml(a, ad, rB) + boHtml(a, bd, be, ad) : ''}
  ${labels.length ? `<div class="lbls">${labels.join('')}</div>` : ''}
  ${notitieHtml('a:' + a.key)}
  ${onder}
  <div class="kaartmeer">${prijsInfo ? `<div class="lbls">${prijsInfo}</div>` : ''}<div class="meta">${routeChip(a)}${a.cons ? 'prijs ' + C.eur(a.cons) : ''}${mag('inkoop') && a.ink ? ' · inkoop ' + C.eur(a.ink) : ''}${a.bst && a.bst !== '0' && !a.eigen ? ' · bestelnr ' + esc(a.bst) : ''}</div>
  ${k ? tbl : '<div class="hint">Nog geen verkoop van dit artikel.</div>'}
  ${!(a.uit || san || niet) ? `<div class="why">${why}</div>${rB ? `<button class="minlink" data-min="1">Min. schap: ${M.min[a.key] ? C.fmt(M.min[a.key]) + ' ' + u : 'niet ingesteld'} ✎</button><button class="minlink" data-bper="1">Bestel per: ${M.per && M.per[a.key] ? M.per[a.key] + ' ' + ehTxt(a, M.per[a.key]) : 'niet ingesteld'} ✎</button>` : ''}` : ''}
  <div class="kaartvoet">${rT && !telT && !a.uit ? '<button class="link" data-telnu="1">🔢 Tellen</button>' : ''}<button class="link" data-not="1">📝 Notitie</button><button class="link" data-sf="1">📷 Schapfoto${(S.notities['sf:' + a.key] || {}).tekst ? ' ✓' : ''}</button>${mag('tellen') && !a.uit ? '<button class="link" data-derv="1">🗑️ Derving</button><button class="link" data-leeg="1">🚫 Schap leeg</button>' : ''}</div>${assKnop ? `<div class="kaartvoet san">${assKnop}</div>` : ''}</div></div>`;
}
async function onKaartKlik(e) {
  const card = e.target.closest('.card'); if (!card) return; const key = card.dataset.k; const a = M.art[key]; const { cur } = besteldag(onderdeelVan(a));
  const eg = e.target.closest('[data-eig]'); if (eg) return eigenBewerk(S.eigen[eg.dataset.eig], a.od);
  if (e.target.closest('[data-pad]')) return routeKiesPad(a);
  if (e.target.closest('[data-meer]')) { ui.open = ui.open || new Set(); ui.open.has(key) ? ui.open.delete(key) : ui.open.add(key); card.classList.toggle('open', ui.open.has(key)); return; }
  if (e.target.dataset.collo !== undefined) { const inp = card.querySelector('[data-in="b"]'); inp.value = e.target.dataset.collo; { const { cur: c0 } = besteldag(onderdeelVan(M.art[card.dataset.k])); (ui.okHoog = ui.okHoog || new Set()).add(card.dataset.k + '|' + c0.besteldag); } return opslaan(card, 'b', inp.value); }
  if (e.target.dataset.telnu !== undefined) { (ui.telK = ui.telK || new Set()).add(card.dataset.k); return render(true); }
  if (e.target.dataset.neem !== undefined) { const inp = card.querySelector('[data-in="b"]'); inp.value = inp.dataset.adv; return opslaan(card, 'b', inp.value); }
  if (e.target.dataset.not !== undefined) return notitieBewerk('a:' + key, a.naam);
  if (e.target.dataset.sf !== undefined) return schapFoto(a);
  if (e.target.dataset.min !== undefined) return minBewerk(a);
  if (e.target.dataset.bper !== undefined) return perBewerk(a);
  if (e.target.dataset.derv !== undefined) return dervingInvoer(a);
  if (e.target.dataset.leeg !== undefined) return leegMelden(a);
  if (e.target.dataset.eigover) return eigenOvernemen(a, M.art[e.target.dataset.eigover]);
  if (e.target.dataset.ass) {
    const w = e.target.dataset.ass;
    if (w === 'san') { if (!await bevestig('Saneren?', `<b>${esc(a.naam)}</b> gaat uit jullie assortiment. Het blijft doorgestreept staan tot het schap is aangepast.`, 'Saneren')) return; const t = zetAssort(a, 'gesaneerd'); log('saneren', `Gesaneerd: ${a.naam}`); ongedaan('Gesaneerd', t); }
    if (w === 'op') { const t = zetAssort(a, 'in'); log('opnemen', `Opgenomen in assortiment: ${a.naam}`); ongedaan('Opgenomen in assortiment', t); }
    if (w === 'terug') { const t = zetAssort(a, 'in', { opgenomen: false, schap_ok: true }); log('opnemen', `Teruggezet in assortiment: ${a.naam}`); ongedaan('Teruggezet', t); }
    render(true); return;
  }
  if (e.target.dataset.schap) {
    if (assStatus(a) === 'gesaneerd') { const r = S.assort[key]; const t = zetAssort(a, 'gesaneerd', { schap_ok: true, sinds: r.sinds, door: r.door }); ongedaan('Schap klaar', t); }
    else { write('schap_ok', [{ bron: a.bron, nr: a.nr, ok: true, door: mijnNaam() }]); ongedaan('Schap klaar', () => write('schap_ok', [{ bron: a.bron, nr: a.nr, ok: false }])); }
    log('schap', `Schap aangepast: ${a.naam}`); render(true); return;
  }
  if (e.target.closest('[data-bok]')) { const inp = card.querySelector('[data-in="b"]'); if (inp && inp.value === '' && mag('bestellen')) { inp.value = inp.dataset.adv; await opslaan(card, 'b', inp.value); } }
  if (e.target.closest('[data-besteld]') || e.target.closest('[data-bok]')) {
    const be = S.bestel[key + '|' + cur.besteldag]; const was = !!(be && be.besteld); const nu = !was;
    const adv0 = C.advies(M, key, cur, vrVan(key), bestellingenVan(key)).adv;
    const zet = v => write('bestellingen', [{ bron: a.bron, nr: a.nr, besteldag: cur.besteldag, lever: cur.L, besteld: v, besteld_door: v ? mijnNaam() : null, besteld_om: v ? new Date().toISOString() : null, advies: adv0 }]);
    zet(nu); if (nu) { routeTik(a, cur); log('besteld', `Besteld: ${a.naam}${be && be.aantal ? ' (' + be.aantal + ')' : ''}`); ongedaan('Besteld afgevinkt', () => zet(false)); if (ui.q && ui.vanScan) { ververs(card, a, cur); werkVoortgang(onderdeelVan(a), cur); setTimeout(() => terugNaLijst(key, 'besteld'), 400); return; } }
    if ((ui.fOpen && nu) || (ui.modus === 'besteld' && !nu && !ui.q)) { card.style.transition = 'opacity .3s'; card.style.opacity = '0'; setTimeout(() => render(true), 300); } else ververs(card, a, cur);
    werkVoortgang(onderdeelVan(a), cur); return;
  }
  const s = e.target.dataset.s; if (!s) return;
  const inp = card.querySelector(`[data-in="${s}"]`);
  const val = inp.value === '' ? (s === 'b' ? (+inp.dataset.adv || 0) : 0) : C.num(inp.value);
  inp.value = Math.max(0, val + (+e.target.dataset.d)); if (s === 'b') { (ui.blijf = ui.blijf || new Set()).add(key); const b = card.querySelector('[data-bok],[data-neem]'); if (b) b.innerHTML = +inp.value > 0 ? knopTekst(a, +inp.value) : '✓ Niets bestellen'; }
  opslaan(card, s, inp.value); if (s === 'b') autoBesteld(card);
}
/* 11.04: na een scan het aantal ingevuld en 2 s niet getikt = vanzelf besteld; terug op 0 = niet meer besteld */
/* 11.48: snel achter elkaar scannen: vorige wordt meteen afgevinkt (ook als de kaart al weg is) */
function besteldData(key) { const a = M.art[key]; if (!a || !mag('bestellen')) return; const { cur } = besteldag(onderdeelVan(a)); if (!cur) return; const be = S.bestel[key + '|' + cur.besteldag]; if (!be || be.besteld || !(C.num(be.aantal) > 0)) return;
  write('bestellingen', [{ bron: a.bron, nr: a.nr, besteldag: cur.besteldag, lever: cur.L, besteld: true, besteld_door: mijnNaam(), besteld_om: new Date().toISOString(), advies: C.advies(M, key, cur, vrVan(key), bestellingenVan(key)).adv }]); routeTik(a, cur); log('besteld', `Besteld: ${a.naam} (${be.aantal})`); }
function autoBesteld(c0) { const key = c0.dataset.k; if (ui.autoK && ui.autoK !== key && ui.autoS) besteldData(ui.autoK); clearTimeout(ui.autoT); ui.autoK = key; ui.autoS = !!(ui.q && ui.vanScan); ui.autoT = setTimeout(async () => { ui.autoK = null; const card = document.querySelector(`.card[data-k="${CSS.escape(key)}"]`); if (!card) { if (ui.autoS) besteldData(key); return; } /* kaart kan opnieuw getekend zijn; aan alleen na scannen/zoeken, uit (0) overal */ const scan = ui.q && ui.vanScan; const a = M.art[key], { cur } = besteldag(onderdeelVan(a)), inp = card.querySelector('[data-in="b"]'); if (!cur || !inp) return;
  if (inp.value === '' && !scan) return;
  const n = inp.value === '' ? 0 : C.num(inp.value), be = S.bestel[key + '|' + cur.besteldag], was = !!(be && be.besteld);
  if (n > 0 && !was && scan) { await opslaan(card, 'b', inp.value, true); const b = document.querySelector(`.card[data-k="${CSS.escape(key)}"] [data-bok]`); if (b) b.click(); } else if (n === 0 && was) { const b = card.querySelector('[data-besteld]'); if (b) b.click(); } }, 2000); }
function onKaartWijzig(e) { const card = e.target.closest('.card'); const s = e.target.dataset.in; if (!card || !s) return; opslaan(card, s, e.target.value, true); }
async function opslaan(card, s, val, getypt) {
  const key = card.dataset.k; const a = M.art[key]; const od = onderdeelVan(a); const { cur } = besteldag(od);
  if (s === 'v') { write('voorraad', [{ bron: a.bron, nr: a.nr, aantal: C.num(val), dag: C.today(), door: mijnNaam() }]); clearTimeout(card._lv); card._lv = setTimeout(() => log('voorraad', `Voorraad ${a.naam}: ${val}`), 1500); }
  else {
    const n = C.num(val); const ad = C.advies(M, key, cur, vrVan(key), bestellingenVan(key)); const vorig = S.bestel[key + '|' + cur.besteldag];
    const wf = waarschuwF(); const grens = ad.adv ? Math.max(ad.adv * wf, ad.adv + (a.perHE ? 1 : 2)) : (a.perHE ? 3 : 10);
    const okK = key + '|' + cur.besteldag; if (wf && n > grens && !(ui.okHoog && ui.okHoog.has(okK))) {
      if (card._vraagt) return; card._vraagt = true; clearTimeout(card._t);
      const ok = await bevestig('Klopt dit?', `Je bestelt <b>${C.fmt(n)} ${ehTxt(a, n)}</b> ${esc(a.naam)}${/\.$/.test(a.naam) ? '' : '.'}<br>Het advies is ${ad.adv} ${ehTxt(a, ad.adv)}.`, 'Ja, klopt', 'Aanpassen');
      card._vraagt = false; if (!card.isConnected) card = document.querySelector(`.card[data-k="${CSS.escape(key)}"]`) || card; if (ok) (ui.okHoog = ui.okHoog || new Set()).add(okK);
      if (!ok) { const i = card.querySelector('[data-in="b"]'); if (i) i.value = vorig && vorig.aantal !== null && vorig.aantal !== undefined ? vorig.aantal : ''; return; }
    }
    (ui.blijf = ui.blijf || new Set()).add(key); write('bestellingen', [{ bron: a.bron, nr: a.nr, besteldag: cur.besteldag, lever: cur.L, aantal: n, door: mijnNaam(), advies: ad.adv }]); routeTik(a, cur);
    if (getypt && Math.abs(n - ad.adv) >= Math.max(ad.adv * 0.5, a.perHE ? 2 : 4) && !(vorig && vorig.reden)) setTimeout(() => toonReden(card, a, cur), 400);
    clearTimeout(card._lb); card._lb = setTimeout(() => log('bestelling', `Bestelling ${a.naam}: ${n}`), 1500);
  }
  clearTimeout(card._t); card._t = setTimeout(() => { ververs(card, a, cur); werkVoortgang(od, cur); }, 350);
}
function werkVoortgang(od, cur) { if (od === 'gm') { gmC = null; const b = $('.gmmin'); if (b) b.outerHTML = gmBanner(); } const el = $('.voortgang'); if (!el) return; const st = voortgang(od, cur); el.innerHTML = `<span>${st.advies} met advies</span><b>${st.open ? `nog ${st.open} te gaan` : '✓ alles besteld'}</b>`; }
function ververs(card, a, cur) {
  if (!card.isConnected) return;
  const n = document.createElement('div'); n.innerHTML = kaart(a, cur, card.classList.contains('laatste')); const nc = n.firstElementChild;
  const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.in : null; card.replaceWith(nc);
  if (f) { const i = nc.querySelector(`[data-in="${f}"]`); if (i && document.activeElement === document.body) i.focus(); }
}

/* ---------- overig ---------- */
function renderOverig() {
  const v = $('#view');
  const keys = Object.keys(M.keys).filter(k => k.startsWith('e:'));
  const io = keys.filter(k => M.keys[k].info.kl.soort === 'inout'), an = keys.filter(k => M.keys[k].info.kl.soort === 'ander');
  const meta = k => M.kassa[k.slice(2)] || {};
  const match = k => { if (!ui.q) return true; const m = meta(k); const q = ui.q.toLowerCase(); return (m.n || '').toLowerCase().includes(q) || k.includes(q) || (m.m || '').toLowerCase().includes(q); };
  let h = `<div class="bar"><div class="row"><input type="search" id="q" placeholder="Zoek naam, leverancier of EAN" value="${esc(ui.q)}"></div></div>`;
  const sect = (titel, lst, isIo) => {
    lst = lst.filter(match); if (!lst.length) return '';
    let voor = '';
    if (isIo) { const meld = lst.filter(k => C.overig(M, k, S.inout[k.slice(2)] || {}).melding); if (meld.length) { voor = `<div class="grp top" style="margin-top:18px">⚠️ Let op</div>`; meld.forEach((k, i) => voor += kaartOverig(k, true, i === meld.length - 1)); lst = lst.filter(k => !meld.includes(k)); if (!lst.length) return voor; } }
    const groups = {}; lst.forEach(k => { const m = meta(k); const g = isIo ? (m.l || '') + ' › ' + (m.so || '') : (m.l || m.m || 'Onbekende leverancier'); (groups[g] = groups[g] || []).push(k); });
    let s = voor + `<div class="grp top" style="margin-top:18px">${titel}</div>`;
    for (const g of Object.keys(groups).sort()) { const l = groups[g].sort((x, y) => C.weekTabel(M, y).gwt - C.weekTabel(M, x).gwt); s += `<div class="grp"><span>${esc(g)}</span><small>${l.length}</small></div>`; l.forEach((k, i) => s += kaartOverig(k, isIo, i === l.length - 1)); }
    return s;
  };
  h += sect('In/out (888888)', io, true) + sect('Andere leveranciers', an, false);
  if (!keys.length) h += '<div class="empty">Nog geen verkoopcijfers van deze artikelen.</div>';
  zetHtml(v, h);
  const q = $('#q'); q.oninput = () => { ui.q = q.value.trim(); clearTimeout(q._t); q._t = setTimeout(render, 250); };
  v.onclick = e => { const mb = e.target.closest('[data-meer]'); if (!mb) return; const c = mb.closest('.card'); const key = 'o:' + c.dataset.ean; ui.open = ui.open || new Set(); ui.open.has(key) ? ui.open.delete(key) : ui.open.add(key); c.classList.toggle('open', ui.open.has(key)); mb.textContent = ui.open.has(key) ? '▴ Minder' : '▾ Meer'; };
  v.onchange = e => {
    const c = e.target.closest('.card'); if (!c || !e.target.dataset.io) return; const ean = c.dataset.ean; const cur = Object.assign({ ean }, S.inout[ean] || {});
    cur[e.target.dataset.io] = e.target.type === 'number' ? C.num(e.target.value) : (e.target.value || null);
    write('inout', [{ ean, ingekocht: cur.ingekocht || null, start: cur.start || null, eind: cur.eind || null }]); setTimeout(() => render(true), 50);
  };
}
function kaartOverig(k, isIo, laatste) {
  const ean = k.slice(2); const m = M.kassa[ean] || {}; const wt = C.weekTabel(M, k); const s = M.keys[k]; const u = s.kg ? 'kg' : 'st';
  let tbl = `<table class="wk"><tr><th></th>${C.DAGEN.map(d => `<th>${d}</th>`).join('')}<th>wk</th></tr>`;
  for (const r of wt.rows) { let t = 0, any = false; tbl += `<tr><td class="l">${r.week}</td>${r.cells.map(c => { if (c.v !== null) { t += c.v; any = true; } return `<td class="${c.dag === C.today() ? 'today' : ''}">${c.v === null ? '' : C.fmt(c.v)}</td>`; }).join('')}<td>${any ? C.fmt(t) : ''}</td></tr>`; }
  tbl += `<tr class="gd"><td class="l">gem.</td>${wt.gd.map(g => `<td>${C.fmt(g)}</td>`).join('')}<td class="gwt">${C.fmt(wt.gwt)}</td></tr></table>`;
  const exp = []; for (let i = 1; i <= 7; i++) { const d = C.add(C.today(), i); exp.push(C.verwacht(M, k, d)); }
  const verw7 = exp.reduce((a, b) => a + b, 0);
  let x = `<div class="why">Verwacht per dag: ${exp.map((e, i) => C.DAGEN[C.wd(C.add(C.today(), i + 1))] + ' ' + C.fmt(e)).join(' · ')}</div>`; let boven = '';
  if (isIo) {
    const io = S.inout[ean] || {}; const o = C.overig(M, k, io); const dis = mag('inout') ? '' : 'disabled';
    boven = `${o.melding ? `<div class="melding ${o.melding.t}">${esc(o.melding.txt)}</div>` : ''}<div class="why">Verkocht sinds ${C.fmtDag(o.start)}: <b>${C.fmt(o.totaal)} ${u}</b>${o.rest !== null ? ` · nog ±<b>${C.fmt(Math.max(0, o.rest))}</b> over` : ''}</div>
    <div class="ctl"><div><label>Ingekocht (${u === 'st' ? 'stuks' : u})</label><input type="number" inputmode="decimal" data-io="ingekocht" value="${io.ingekocht ?? ''}" ${dis} style="width:100%"></div><div><label>Laatste actiedag</label><input type="date" data-io="eind" value="${io.eind || ''}" ${dis} style="width:100%"></div></div>${dis ? '' : '<p class="small" style="margin:4px 0 0">Tik op het datumveld om een dag te kiezen.</p>'}`;
  }
  const open = ui.open && ui.open.has('o:' + ean);
  return `<div class="card ${laatste ? 'laatste' : ''} ${open ? 'open' : ''}" data-ean="${ean}"><div class="hd"><div class="nm">${esc(m.n)}</div><div class="adv"><b>${C.fmt(verw7, 0)}</b><span>deze week</span></div></div><div class="meta">gem. ${C.fmt(wt.gwt / 7)} per dag · ${esc(m.m || m.l || '')}</div>${boven}
  <button class="meerknop" data-meer="1">${open ? '▴ Minder' : '▾ Meer'}</button><div class="kaartmeer"><div class="meta">EAN ${ean}${m.b ? ' · bestelnr ' + m.b : ''}${m.so ? ' · ' + esc(m.so) : ''}</div>${tbl}${x}</div></div>`;
}
/* 1.43: bij zoeken alleen de zoekregel laten staan, zodat het toetsenbord open blijft; de rest wordt vernieuwd */
function zetHtml(v, html) {
  const q = document.activeElement, t = document.createElement('div'); t.innerHTML = html; const nq = t.querySelector('#q');
  if (!(q && q.id === 'q' && v.contains(q) && nq)) { v.innerHTML = html; return; }
  let oud = q.closest('.row') || q.parentElement, nw = nq.closest('.row') || nq.parentElement, d1 = 0, d2 = 0; for (let x = oud; x !== v; x = x.parentElement) d1++; for (let x = nw; x !== t; x = x.parentElement) d2++;
  if (d1 !== d2) { v.innerHTML = html; return; }
  while (oud !== v) {
    const op = oud.parentElement, np = nw.parentElement; let voor = true;
    [...op.childNodes].forEach(n => n !== oud && n.remove());
    [...np.childNodes].forEach(n => { if (n === nw) { voor = false; return; } voor ? op.insertBefore(n, oud) : op.appendChild(n); });
    if (op !== v) op.className = np.className; oud = op; nw = np;
  }
}
