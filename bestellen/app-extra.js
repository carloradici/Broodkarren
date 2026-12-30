/* ---------- 1.8: bel, uitleg, eigen artikelen, scannen, tellen, min. schap, hoe goed, per leverancier ---------- */
const LEV_NAAM = { versunie: 'Versunie', vantol: 'Van Tol', anders: 'Anders (telefonisch of terminal)' };
function levVan(a) { return a.eigen ? a.lev : a.bron === 'kw' ? 'vantol' : 'versunie'; }
function eigenInBoek(a) {
  if (!a || !a.eigen) return null;
  if (a.artNr) for (const b of ['vers', 'kw']) { const x = M.art[b + ':' + a.artNr]; if (x && !x.uit) return x; }
  for (const ean of String(a.ean || '').split(/[\s,;]+/).filter(Boolean)) { const k = S.kassa[ean]; if (k && k.b) for (const b of ['vers', 'kw']) { const x = M.art[b + ':' + k.b]; if (x && !x.uit) return x; } }
  return null;
}
async function fotoVerklein(file) {
  const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const m = 360; const sc = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.72);
}
function eigenBewerk(e, od, voor) {
  if (!mag('saneren')) return toast('Je hebt geen recht om artikelen toe te voegen');
  const nieuw = !e; const d = Object.assign({ naam: '', nr: '', ean: '', od: od && BESTEL_OD.includes(od) ? od : 'vers', groep: '', perHE: false, he: '', ehNaam: 'HE', lev: isKw(od) ? 'vantol' : 'versunie', prijs: '', foto: '', volgen: true }, e || voor || {});
  const groepen = od => [...new Set(lijstArtikelen(od).map(groepVan))];
  const chips = (naam, lijst, waarde) => `<div class="chips2" data-chips="${naam}">${lijst.map(([k, l]) => `<button type="button" class="${k === waarde ? 'aan' : ''}" data-k="${k}">${l}</button>`).join('')}</div>`;
  const ov = sheet(`<h2 style="margin:0">${nieuw ? 'Artikel toevoegen' : 'Artikel aanpassen'}</h2><p class="small">Voor artikelen die niet in het bestelboek staan.</p><div class="form">
  <label>Naam</label><input type="text" id="eN" value="${esc(d.naam)}" placeholder="Bijv. Aardbeien Hollands 400 gr">
  <label>EAN of PLU (om de verkoop te koppelen)</label><input type="text" id="eE" inputmode="numeric" value="${esc(d.ean)}" placeholder="Bijv. 8712345678901 – meerdere met een komma">
  <label>Artikelnummer (als je het hebt)</label><input type="text" id="eA" inputmode="numeric" value="${esc(d.nr)}" placeholder="Bijv. 979699">
  <label>Onderdeel</label>${chips('od', BESTEL_OD.map(o => [o, odNaam(o)]), d.od)}
  <label>Groep</label><input type="text" id="eG" list="eGl" value="${esc(d.groep)}" placeholder="Kies of typ een groep"><datalist id="eGl"></datalist>
  <label>Besteleenheid</label>${chips('he', [['st', 'Per stuk'], ['he', 'Per doos of krat']], d.perHE ? 'he' : 'st')}
  <div id="eHEv" class="${d.perHE ? '' : 'hide'}"><label>Aantal stuks per doos</label><input type="number" id="eH" inputmode="decimal" value="${esc(d.he)}" placeholder="Bijv. 12"></div>
  <label>Leverancier</label>${chips('lev', Object.entries(LEV_NAAM), d.lev)}
  <label>Consumentenprijs (optioneel)</label><input type="number" id="eP" inputmode="decimal" step="0.01" value="${esc(d.prijs)}" placeholder="Bijv. 2.49">
  <label>Foto (optioneel)</label><div style="display:flex;gap:12px;align-items:center"><div class="fotovak" id="eFv">${d.foto ? `<img src="${d.foto}" alt="">` : 'Geen foto'}</div><div style="display:flex;flex-direction:column;gap:8px;flex:1"><label class="btn sm sec" style="text-align:center;margin:0">Foto kiezen<input type="file" accept="image/*" id="eF" class="hide"></label><button type="button" class="btn sm sec" id="eFw">Foto verwijderen</button></div></div>
  <div class="it" style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><span>Nieuw product (verkoop volgen)</span><input type="checkbox" class="schak" id="eV" ${d.volgen ? 'checked' : ''}></div>
  <div class="msg" id="eM"></div>
  <div class="row"><button class="btn sec" data-x style="flex:1">Annuleren</button><button class="btn" id="eS" style="flex:1">Opslaan</button></div>
  ${nieuw ? '' : '<button class="btn sec" id="eW" style="margin-top:6px;color:#d32f2f;border-color:#d32f2f">Artikel verwijderen</button>'}</div>`);
  const vulGroepen = () => { $('#eGl').innerHTML = groepen(d.od).map(g => `<option value="${esc(g)}">`).join(''); };
  vulGroepen();
  ov.querySelectorAll('[data-chips]').forEach(c => c.onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b) return; c.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('aan', x === b)); const k = b.dataset.k; if (c.dataset.chips === 'od') { d.od = k; vulGroepen(); if (k === 'kw' && d.lev === 'versunie') { d.lev = 'vantol'; } } if (c.dataset.chips === 'he') { d.perHE = k === 'he'; $('#eHEv').classList.toggle('hide', !d.perHE); } if (c.dataset.chips === 'lev') d.lev = k; });
  $('#eF').onchange = async ev => { const f = ev.target.files[0]; if (!f) return; try { d.foto = await fotoVerklein(f); $('#eFv').innerHTML = `<img src="${d.foto}" alt="">`; } catch (x) { toast('Foto lukt niet'); } };
  $('#eFw').onclick = () => { d.foto = ''; $('#eFv').textContent = 'Geen foto'; };
  $('#eS').onclick = () => {
    d.naam = $('#eN').value.trim(); d.ean = $('#eE').value.replace(/[^\d,; ]/g, '').trim(); d.nr = $('#eA').value.replace(/\D/g, ''); d.groep = $('#eG').value.trim() || 'Eigen artikelen'; d.he = d.perHE ? (C.num($('#eH').value) || 1) : 1; d.prijs = C.num($('#eP').value) || 0; d.volgen = $('#eV').checked;
    if (!d.naam) return ($('#eM').textContent = 'Vul een naam in.');
    if (d.perHE && !(d.he > 0)) return ($('#eM').textContent = 'Vul het aantal stuks per HE in.');
    if (d.volgen && !d.sinds) d.sinds = C.today();
    const id = d.id || 'E' + Date.now().toString(36).toUpperCase(); d.id = id;
    const data = Object.assign({}, d); delete data.id;
    write('eigen_artikelen', [{ id, data, door: mijnNaam() }]); log('eigen', `${nieuw ? 'Artikel toegevoegd' : 'Artikel aangepast'}: ${d.naam}`);
    ov.remove(); rebuild(); render(true); toast(nieuw ? 'Artikel toegevoegd' : 'Opgeslagen');
  };
  const wb = $('#eW'); if (wb) wb.onclick = async () => { if (!await bevestig('Artikel verwijderen?', `<b>${esc(d.naam)}</b> verdwijnt uit de lijst.`, 'Verwijderen')) return; const data = Object.assign({}, d, { weg: true }); delete data.id; write('eigen_artikelen', [{ id: d.id, data, door: mijnNaam() }]); log('eigen', `Artikel verwijderd: ${d.naam}`); ov.remove(); rebuild(); render(true); };
}
async function eigenOvernemen(a, bk) {
  if (!bk) return;
  if (!await bevestig('Boekartikel overnemen?', `<b>${esc(bk.naam)}</b> staat nu in het bestelboek. Je eigen artikel <b>${esc(a.naam)}</b> wordt verwijderd en het boekartikel komt in je assortiment.`, 'Overnemen')) return;
  const e = S.eigen[a.nr]; const data = Object.assign({}, e, { weg: true }); delete data.id;
  write('eigen_artikelen', [{ id: a.nr, data, door: mijnNaam() }]);
  if (M.min[a.key]) write('schap_min', [{ bron: bk.bron, nr: bk.nr, min: M.min[a.key] }]);
  zetAssort(bk, 'in'); log('eigen', `Boekartikel overgenomen: ${bk.naam}`); rebuild(); render(true);
}
function perBewerk(a) {
  const cur = M.per && M.per[a.key] || '';
  const ov = sheet(`<h2 style="margin:0">Bestel per</h2><p class="small">${esc(a.naam)}<br>Het advies wordt omhoog afgerond naar een veelvoud van dit getal (bijv. 24 = een hele kar). Advies 0 blijft 0. Leeg = niet afronden.</p><div class="form"><label>Bestel per (${ehTxt(a, 2)})</label><input type="number" id="bpS" inputmode="numeric" value="${cur}" placeholder="Bijv. 24"><div class="row"><button class="btn sec" data-x style="flex:1">Annuleren</button><button class="btn" id="bpO" style="flex:1">Opslaan</button></div></div>`);
  $('#bpO').onclick = () => { const n = Math.round(C.num($('#bpS').value) || 0); write('notities', [{ sleutel: 'bp:' + a.key, tekst: n > 1 ? String(n) : '', wie: mijnNaam(), ts: new Date().toISOString() }]); M.per = M.per || {}; if (n > 1) M.per[a.key] = n; else delete M.per[a.key]; log('bestelper', `Bestel per ${a.naam}: ${n > 1 ? n : 'geen'}`); ov.remove(); render(true); };
}
function minBewerk(a) {
  const u = eenheid(a); const cur = M.min[a.key] || '';
  const ov = sheet(`<h2 style="margin:0">Minimale schapvoorraad</h2><p class="small">${esc(a.naam)}<br>Het advies zorgt dat er na de levering minstens zoveel in het schap ligt. Leeg = geen minimum.</p><div class="form"><label>Minimaal in het schap (${u})</label><input type="number" id="mS" inputmode="decimal" value="${cur}" placeholder="Bijv. 6"><div class="row"><button class="btn sec" data-x style="flex:1">Annuleren</button><button class="btn" id="mO" style="flex:1">Opslaan</button></div></div>`);
  $('#mO').onclick = () => { const n = C.num($('#mS').value) || 0; write('schap_min', [{ bron: a.bron, nr: a.nr, min: n }]); M.min = S.min; log('minschap', `Min. schap ${a.naam}: ${n || 'geen'}`); ov.remove(); render(true); };
}
/* ---------- bel ---------- */
function belItemsBasis() {
  if (!M) return [];
  const out = []; const vandaag = C.today();
  for (const od of BESTEL_OD) {
    if (od === 'gm') { const g = mag('o_kw') && (mag('bestellen') || mag('afvinken')) && gmWaarde(); if (g && g.adv >= GM_MIN() && !g.besteld) out.push({ ic: '💊', t: 'Geneesmiddelen: minimum bestelbedrag gehaald', sub: `Advies € ${C.fmt(Math.round(g.adv))} van € ${C.fmt(GM_MIN())} · je kunt bestellen`, ga: 'gm' }); continue; }
    if (!mag('o_' + od)) continue; const cur = besteldag(od).cur;
    if (cur && (mag('bestellen') || mag('afvinken')) && cur.besteldag <= vandaag && (S.boeken[bronVan(od)] || lijstArtikelen(od).length)) { const st = voortgang(od, cur, cur.besteldag < vandaag); if (st.open) out.push({ ic: (ONDERDELEN.find(o => o[0] === od) || [])[2] || '🛒', t: `${odNaam(od)}: vandaag bestellen`, sub: `Nog ${st.open} te gaan · levering ${C.fmtDag(cur.L)}`, ga: od, n: st.open, laat: cur.besteldag < vandaag }); }
  }
  const at = assortTelling(); if (at.nieuw || at.uit || at.san) out.push({ ic: '🔄', t: 'Assortiment gewijzigd', sub: `${at.nieuw} nieuw · ${at.uit + at.san} schap opnieuw indelen`, ga: 'assort' });
  if (mag('saneren')) { const n = Object.values(M.art).filter(a => a.eigen && eigenInBoek(a)).length; if (n) out.push({ ic: '📘', t: `${n} eigen ${n === 1 ? 'artikel staat' : 'artikelen staan'} nu in het bestelboek`, sub: 'Neem het boekartikel over', ga: BESTEL_OD.find(od => Object.values(M.art).some(a => a.eigen && a.od === od && eigenInBoek(a))) || 'home' }); }
  if (mag('upload') && M.dagLijst.length) {
    const gister = C.add(vandaag, -1); const o = (M.st.open || [])[C.wd(gister)] || ['', '']; const dicht = (S.agenda || []).some(a => a.dag === gister && a.soort === 'gesloten') || (!o[0] && !o[1]);
    if (!dicht && !S.dagMeta[gister]) out.push({ ic: '📊', t: 'Dag-export ontbreekt', sub: `De verkoop van ${C.fmtDag(gister)} is nog niet geüpload`, ga: 'beheer' });
  }
  if (mag('o_overig')) { let n = 0; for (const ean in S.inout) { const io = S.inout[ean]; if (!(io.ingekocht > 0)) continue; const r = C.overig(M, 'e:' + ean, io); if (r.melding && r.melding.t === 'op') n++; } if (n) out.push({ ic: '📦', t: `${n} in/out-${n === 1 ? 'artikel' : 'artikelen'} bijna op`, sub: 'Telefonisch bijbestellen?', ga: 'overig' }); }
  const ovd = Object.values(S.overdracht || {}).filter(r => !r.klaar && !r.soort).length; if (ovd) out.unshift({ ic: '📋', t: `${ovd} ${ovd === 1 ? 'punt' : 'punten'} in de overdracht`, sub: 'Staat op Home', ga: 'home' });
  if (mag('upload') && onbekendLijst().length) out.push({ ic: '🔍', t: `${onbekendLijst().length} verkochte artikelen die de app niet kent`, sub: 'Tik om ze te koppelen of te negeren', ga: 'beheer', bsub: 'controle' });
  const pr = prijsLijst().length; if (pr) out.push({ ic: '🏷️', t: `${pr} schapkaartje${pr === 1 ? '' : 's'} controleren`, sub: 'Prijs gewijzigd in het bestelboek', ga: 'prijs' });
  const lv = leverRegels(C.today()); const lvOpen = lv.filter(x => !x.chk).length; if (lvOpen) out.push({ ic: '📦', t: 'Levering van vandaag controleren', sub: `Nog ${lvOpen} van ${lv.length} af te vinken`, ga: 'levering' });
  const tt = tafelTelling(); if (tt.ombouw && tt.open) out.push({ ic: '🗂️', t: 'Actietafels ombouwen', sub: `${tt.klaar} van ${tt.totaal} klaar`, ga: 'tafels' });
  extraBel(out, vandaag);
  out.push(...boBel());
  return out;
}
/* 11.75: vaste artikelen vergeten, folder zonder bestelling, levering op een feestdag */
function extraBel(out, vandaag) {
  if (!M || !(mag('bestellen') || mag('afvinken'))) return;
  const wk = {}, g = C.add(vandaag, -28), namen = l => l.slice(0, 3).map(a => a.naam).join(', ') + (l.length > 3 ? ' …' : '');
  for (const k in S.bestel) { const b = S.bestel[k]; if (!b || !(b.besteld || b.aantal > 0)) continue; const [key, d] = k.split('|'); if (d < g || d >= vandaag) continue; (wk[key] = wk[key] || new Set()).add(C.isoWeek(d).w); }
  const bronnen = new Set();
  for (const od of BESTEL_OD) {
    if (od === 'gm' || !mag('o_' + od)) continue; bronnen.add(bronVan(od)); const cur = besteldag(od).cur; if (!cur || cur.besteldag !== vandaag) continue;
    const arts = lijstArtikelen(od).filter(a => assStatus(a) === 'in' && !a.uit), nb = a => { const b = S.bestel[a.key + '|' + cur.besteldag]; return !(b && (b.besteld || b.aantal > 0)); };
    const verg = arts.filter(a => wk[a.key] && wk[a.key].size >= 3 && nb(a));
    if (verg.length) out.push({ ic: '🔁', t: `${odNaam(od)}: ${verg.length} ${verg.length === 1 ? 'vast artikel' : 'vaste artikelen'} nog niet besteld`, sub: 'Elke week besteld: ' + namen(verg), ga: od, extra: 1 });
    const fo = arts.filter(a => (M.actieArt[a.key] || []).some(p => p.folder && p.zon >= cur.L && p.mon < (cur.L2 || C.add(cur.L, 7))) && nb(a) && (C.advies(M, a.key, cur, vrVan(a.key), bestellingenVan(a.key)).adv || 0) >= 1);
    if (fo.length) out.push({ ic: '📰', t: `${odNaam(od)}: ${fo.length} folderartikel${fo.length === 1 ? '' : 'en'} zonder bestelling`, sub: namen(fo), ga: od, extra: 1 });
  }
  const gezien = new Set();
  for (const bron of bronnen) for (const lv of C.besteldagen(M, bron, 4) || []) {
    if (!lv || lv.besteldag > C.add(vandaag, 7)) continue; const f = [lv.besteldag, lv.L].map(d => M.bijz[d]).find(x => x && !x.voor && !/avond|oudejaars/i.test(x.naam || '') && (!x.eigen || x.soort === 'gesloten'));
    if (f && !gezien.has(bron + f.naam) && gezien.add(bron + f.naam)) out.push({ ic: '🎄', t: `${{ vers: 'Versunie', kw: 'Van Tol' }[bron] || bron}: ${f.naam} valt op een besteldag of leverdag`, sub: `Bestellen ${C.fmtDag(lv.besteldag)}, levering ${C.fmtDag(lv.L)} · vraag na of dit verandert`, ga: mag('instellingen') ? 'beheer' : 'home', bsub: 'dagen' });
  }
}
function belTel() { const el = $('#belN'); if (!el) return; let n = 0; try { if (THTDEEL) { const t = thtTel(); n = t.over + t.nu + t.leeg + t.pak; } else n = belItems().filter(belInfo).length; } catch (e) { } el.textContent = n > 9 ? '9+' : n; el.classList.toggle('hide', !n); }
/* ---------- uitleg ---------- */
function renderUitleg() {
  const km = kantoorMag(), bs = mag('bestellen') || mag('afvinken'), basis = ['home', 'tellen', 'taken', 'meer', 'scannen', 'eigen'], ww = ['Tellen', 'Schap leeg', 'Derving', 'Oefenen', 'Overdracht', 'Advies'];
  const keys = Object.keys(HULP).filter(k => !HULP_ZIJ.has(k) && k !== 'uitleg' && (km || basis.includes(k) || (bs && ['lijst', 'leverancier', 'levering', 'printen'].includes(k))));
  $('#view').innerHTML = `<div class="blk lijstblok">${keys.map(k => { const h = HULP[k]; return `<details class="uitleg"><summary><b>${h[0]}</b><span class="pijl">▾</span></summary><div class="hulptekst">${typeof h[1] === 'function' ? h[1]() : h[1]}</div></details>`; }).join('')}</div><details class="blk uitleg"><summary><b>📖 Woordenlijst</b><span class="pijl">▾</span></summary><div class="woorden">${WOORDEN.filter(w => km || ww.includes(w[0])).map(w => `<p><b>${w[0]}</b> – ${w[1]}</p>`).join('')}</div></details>`;
}
/* ---------- barcode scannen ---------- */
// 1.72: MSI-barcode van het schapkaartje (bestelnummer + 2 controlecijfers) zelf lezen uit een beeld
function msiLees(d, w, h, veel) {
  const rijen = veel ? Array.from({ length: 60 }, (_, i) => 0.05 + i * 0.015) : [0.5, 0.4, 0.6, 0.3, 0.7, 0.45, 0.55];
  const tel = {}; // 2.28: foto: pas een nummer als meerdere regels hetzelfde lezen; live: de camera moet het 2× achter elkaar lezen
  rij: for (const f of rijen) {
    const y = Math.round(h * f), g = new Float32Array(w), ps = new Float64Array(w + 1); for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; g[x] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; ps[x + 1] = ps[x] + g[x]; }
    const R = Math.max(8, Math.round(w / 40)), gem = new Float32Array(w); for (let x = 0; x < w; x++) { const a = Math.max(0, x - R), b = Math.min(w, x + R + 1); gem[x] = (ps[b] - ps[a]) / (b - a); }
    const bars = []; for (let x = 0; x < w;) { if (g[x] < gem[x] - 8) { const s = x; let k = 0; while (x < w && g[x] < gem[x] - 8) { k = Math.max(k, gem[x] - g[x]); x++; } bars.push([s, x - s, k]); } else x++; }
    for (let a = 0; a < bars.length - 10; a++) { // zoek een reeks met gelijke afstand tussen de streepjes
      const P = bars[a + 1][0] - bars[a][0]; if (P < 3) continue; const run = [bars[a], bars[a + 1]]; for (let e = a + 1; e + 1 < bars.length; e++) { const t = bars[e + 1][0] - bars[e][0]; if (Math.abs(t - 2 * P) <= P * 0.3) run.push([bars[e][0] + P, 0, 0]); else if (Math.abs(t - P) > P * 0.3) break; run.push(bars[e + 1]); } if (run.length < 19) continue;
      for (const kol of [1, 2]) { const ws = run.map(b => b[kol]), m = (Math.max(...ws) + Math.min(...ws)) / 2, bits = ws.map(v => v > m ? 1 : 0); // 2.28: breedte of donkerte (wazig beeld)
        if (bits[0] === 1) for (let n = (bits.length - 3) >> 2; n >= 7; n--) { if (bits[1 + 4 * n]) continue; // stop = smal streepje; daarna mag er rommel volgen (tekst naast de barcode)
          let c = ''; for (let i = 1; i < 1 + 4 * n; i += 4) { const v = bits[i] * 8 + bits[i + 1] * 4 + bits[i + 2] * 2 + bits[i + 3]; if (v > 9) { c = ''; break; } c += v; }
          if (c) { const nr = c.slice(0, -2); if (C.msiCode(nr) === c) { if (!veel) return nr; tel[nr] = (tel[nr] || 0) + 1; continue rij; } } } }
    }
  }
  const [z, y] = Object.entries(tel).sort((p, q) => q[1] - p[1]); return z && z[1] >= 3 && (!y || z[1] >= y[1] + 2) ? z[0] : null;
}
function vindCode(code) {
  code = String(code || '').trim(); if (!code) return null;
  const k = S.kassa[code]; if (k && k.b) for (const b of ['vers', 'kw']) { const a = M.art[b + ':' + k.b]; if (a) return a; }
  for (const a of Object.values(M.art)) if (a.eigen && String(a.ean || '').split(/[\s,;]+/).includes(code)) return a;
  const nr = code.replace(/^0+(?=\d{6})/, ''), s7 = /^\d{7}$/.test(code) ? code.slice(0, 6) : null; /* 11.81: schapkaartje = 6 cijfers artikelnummer + controlecijfer */
  const kand = [...new Set([code, nr, code.length === 8 ? code.slice(0, 6) : null, s7, s7 && s7.replace(/^0+/, ''), /^\d{3,5}$/.test(code) ? code.padStart(6, '0') : null, /^\d+$/.test(code) ? code.replace(/^0+/, '') : null].filter(Boolean))];
  for (const c of kand) { for (const b of ['vers', 'kw']) { const a = M.art[b + ':' + c]; if (a) return a; } for (const a of Object.values(M.art)) if (a.eigen && a.artNr === c) return a; }
  return null;
}
/* 2.19: onbekend gescand artikel (wel bestelbaar, niet in het bestelboek) direct toevoegen en bestellen */
function eigenSnel(code, od) {
  const nr = /^\d{8,14}$/.test(code) ? '' : code.replace(/\D/g, '').slice(0, 6), ean = nr ? '' : code; od = BESTEL_OD.includes(od) ? od : BESTEL_OD.includes(ui.tab) ? ui.tab : 'kw';
  const ov = sheet(`<h2 style="margin:0">➕ Toevoegen en bestellen</h2><p class="small">Staat niet in het bestelboek, maar is wel bestelbaar. ${nr ? 'Bestelnummer' : 'Barcode'} <b>${esc(code)}</b>.</p><div class="form">
    <label>Naam</label><input type="text" id="esN" value="Onbekend ${esc(code)}" placeholder="Bijv. Lay's chips paprika">
    <label>Afdeling</label><select id="esO">${BESTEL_OD.filter(o => mag('o_' + o)).map(o => `<option value="${o}"${o === od ? ' selected' : ''}>${esc(odNaam(o))}</option>`).join('')}</select></div>
    <div class="row" style="margin-top:10px"><button class="btn sec" data-x style="flex:1">Annuleren</button><button class="btn" id="esS" style="flex:1">Opslaan en bestellen</button></div>`);
  const i = ov.querySelector('#esN'); setTimeout(() => { i.focus(); i.select(); }, 150);
  ov.querySelector('#esS').onclick = () => { const naam = i.value.trim() || 'Onbekend ' + code, o = ov.querySelector('#esO').value || od, id = 'E' + Date.now().toString(36).toUpperCase();
    write('eigen_artikelen', [{ id, data: { naam, nr, ean, od: o, groep: 'Niet in bestelboek', perHE: false, he: 1, ehNaam: 'HE', lev: isKw(o) ? 'vantol' : 'versunie', prijs: '', foto: '', volgen: true, sinds: C.today() }, door: mijnNaam() }]);
    log('eigen', 'Artikel toegevoegd via scan: ' + naam); ov.remove(); rebuild(); const a = vindCode(code); toast('✓ Toegevoegd: ' + naam); if (a) naarArtikel(a); else render(true); };
}
function naarArtikel(a, scan) {
  const od = onderdeelVan(a); if (!mag('o_' + od)) return toast('Dit artikel hoort bij ' + odNaam(od) + ', dat mag je niet zien');
  if (!mag('bestellen') && !mag('afvinken') && mag('tellen')) return telModus(od, [a]);
  const vorig = ui.vanScan ? { m: ui.vanScan.m, fA: ui.vanScan.fA } : ui.tab === od && !ui.q ? { m: ui.modus, fA: ui.fAlles } : null; ga(od); ui.spring = null; ui.vanScan = Object.assign({ key: a.key, m: ui.modus, fA: ui.fAlles }, vorig); ui.q = a.eigen ? (a.artNr || a.naam) : a.nr; ui.modus = 'alles'; if (assStatus(a) !== 'in' || a.uit) ui.fAlles = true; ui.fAdv = false; ui.fOpen = false; ui.fActie = false; render();
  if (scan && (S.pref || {}).scan1 && mag('bestellen')) { const card = document.querySelector(`.card[data-k="${CSS.escape(a.key)}"]`), inp = card && card.querySelector('[data-in="b"]'), { cur } = besteldag(od), be = cur && S.bestel[a.key + '|' + cur.besteldag]; if (inp && inp.value === '' && !(be && (be.besteld || be.aantal))) { inp.value = '1'; opslaan(card, 'b', '1'); autoBesteld(card); } } /* 11.05: na scannen meteen 1 */
}
let scanStop = null;
async function scanStart(od, opVondst, rauw) {
  const ov = document.createElement('div'); ov.className = 'scanner';
  ov.innerHTML = `<video playsinline muted></video><div class="scankader"></div><div class="scanbalk"><div id="scM">Houd de telefoon 20 tot 30 cm van de barcode, recht in het kader</div><button class="btn" id="scNw" hidden style="width:100%;max-width:400px">➕ Toevoegen en bestellen</button><div class="row" style="width:100%;max-width:400px"><input type="text" id="scI" inputmode="numeric" placeholder="Of typ het nummer" style="flex:1"><button class="btn sm" id="scZ">Zoek</button></div><label class="btn" style="text-align:center">📸 Lukt het niet? Maak een foto<input type="file" id="scF" accept="image/*" capture="environment" class="hide"></label><button class="btn sec" id="scX" style="background:#fff">Sluiten</button></div>`;
  document.body.appendChild(ov);
  let strm = null; const stop = () => { try { strm && strm.getTracks().forEach(t => t.stop()); } catch (e) { } ov.remove(); scanStop = null; scanHook = null; };
  scanStop = stop;
  geluidKlaar();
  const gevonden = code => { if (rauw) { if (!String(code || '').replace(/\D/g, '')) return false; klank(true); stop(); rauw(code); return true; } const a = vindCode(code), m = $('#scM', ov), k = $('.scankader', ov); if (!a) { m.textContent = `❌ Onbekend artikel: ${code}`; m.className = 'fout'; const nw = $('#scNw', ov); if (!opVondst && (mag('bestellen') || mag('afvinken'))) { nw.hidden = false; nw.onclick = () => { stop(); eigenSnel(code, od); }; } k.classList.remove('fout'); void k.offsetWidth; k.classList.add('fout'); klank(false); return false; } { const v = vorigeBestel(a.key, besteldag(onderdeelVan(a)).cur); klank(v && v.weg ? 'let' : true); } stop(); if (opVondst) opVondst(a); else naarArtikel(a, 1); return true; };
  scanHook = c => gevonden(c);
  $('#scX', ov).onclick = stop; $('#scZ', ov).onclick = () => gevonden($('#scI', ov).value.trim()); $('#scI', ov).onkeydown = e => { if (e.key === 'Enter') gevonden(e.target.value.trim()); };
  try { // 1.71: zxing-cpp (WebAssembly) via BarcodeDetector; leest ook lastige barcodes op zakken en flessen. Alleen het kader wordt bekeken.
    await loadScript(LIB.bcd); const F = ['ean_13', 'ean_8', 'upc_a', 'upc_e']; let BD = window.BarcodeDetectionAPI.BarcodeDetector; window.BarcodeDetectionAPI.setZXingModuleOverrides({ locateFile: (f, p) => f.endsWith('.wasm') ? new URL('lib/zxing_reader.wasm', location.href).href : p + f }); // 2.27: scanner-onderdeel uit de app zelf (CSP)
    try { if (window.BarcodeDetector && (await window.BarcodeDetector.getSupportedFormats()).includes('ean_13')) BD = window.BarcodeDetector; } catch (e) { }
    const det = new BD({ formats: F }), v = $('video', ov);
    // foto met de gewone camera (scherpstellen werkt daar altijd) en die foto uitlezen
    $('#scF', ov).onchange = async e => { const f = e.target.files[0]; if (!f) return; const m = $('#scM', ov); m.textContent = 'Foto bekijken…'; m.className = ''; try { const bm = await createImageBitmap(f), r = await det.detect(bm); if (!r.length) { const s = Math.min(1, 1600 / bm.width), w = Math.round(bm.width * s), h = Math.round(bm.height * s); cv.width = w; cv.height = h; cx.drawImage(bm, 0, 0, w, h); const ms = msiLees(cx.getImageData(0, 0, w, h).data, w, h, true); if (ms) r.push({ rawValue: ms }); } if (r.length) gevonden(r[0].rawValue); else m.textContent = 'Geen barcode op de foto gevonden. Probeer opnieuw: recht en scherp.'; } catch (x) { m.textContent = 'Foto lukt niet. Typ het nummer hieronder.'; } e.target.value = ''; };
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    strm = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] } }); v.srcObject = strm; await v.play();
    try { const tr = strm.getVideoTracks()[0], cp = tr.getCapabilities ? tr.getCapabilities() : {}; if (cp.zoom) await tr.applyConstraints({ advanced: [{ zoom: Math.min(2, cp.zoom.max) }] }); } catch (e) { } // 2× inzoomen: verder weg houden = scherp
    let laatst = '', msV = '';
    const kijk = async () => { if (!ov.isConnected) return; try { const W = v.videoWidth, H = v.videoHeight; if (W) { const w = Math.round(W * 0.9), h = Math.round(H * 0.6); cv.width = w; cv.height = h; cx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, w, h);
      const r = await det.detect(cv); let ms = r.length ? null : msiLees(cx.getImageData(0, 0, w, h).data, w, h); if (ms && ms !== msV) { msV = ms; ms = null; } if (ms) r.push({ rawValue: ms }); if (r.length) { const t = r[0].rawValue; if (t !== laatst) { laatst = t; if (gevonden(t)) return; } } } } catch (e) { } setTimeout(kijk, 150); };
    kijk();
  } catch (e) { const m = $('#scM', ov); if (m) m.textContent = /Permission|NotAllowed/i.test(e && (e.name + e.message)) ? 'Geen toegang tot de camera. Typ het nummer hieronder.' : 'Camera lukt niet. Typ het nummer hieronder.'; }
}
/* ---------- 1.50: naar de terminal (QR per afgevinkt artikel) ---------- */
// 2.21: in de volgorde waarin je ze hebt afgevinkt (eerst besteld = eerst)
/* 11.94: onbekend in terminal = notitie 'ot:<key>' met datum */
function otZet(a, aan) { const t = aan ? C.today() : ''; write('notities', [{ sleutel: 'ot:' + a.key, tekst: t, wie: mijnNaam(), ts: new Date().toISOString() }]); M.ot = M.ot || {}; if (aan) M.ot[a.key] = t; else delete M.ot[a.key]; log('onbekend', `Onbekend in terminal ${a.naam}: ${aan ? 'ja' : 'nee'}`); }
const otDag = d => `${+d.slice(8)}-${+d.slice(5, 7)}`;
function terminalLijst(od, cur) { if (!cur) return []; const t = a => (S.bestel[a.key + '|' + cur.besteldag] || {}).besteld_om || ''; return lijstArtikelen(od).filter(a => { const b = S.bestel[a.key + '|' + cur.besteldag]; return b && b.besteld && C.num(b.aantal) > 0; }).sort((x, y) => t(x) < t(y) ? -1 : t(x) > t(y) ? 1 : 0); }
function terminalModus(od, cur, alles) {
  // 1.70: per artikel onthouden wat al op de terminal staat; opnieuw openen = alleen de rest
  const dk = 'cba-termok-' + od + '-' + cur.besteldag, ok = new Set(ls.get(dk) || []), bewaar = () => ls.set(dk, [...ok]);
  if (alles) { ok.clear(); bewaar(); }
  const totaal = terminalLijst(od, cur); if (!totaal.length) return toast('Vink eerst artikelen af als besteld');
  const arts = totaal.filter(a => !ok.has(a.key)); let i = 0, wl = null;
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => wl = w).catch(() => { }); } catch (e) { }
  const ov = document.createElement('div'); ov.className = 'telmodus termm'; document.body.appendChild(ov);
  const sluit = () => { try { wl && wl.release(); } catch (e) { } ov.remove(); render(true); };
  const verder = () => { if (arts[i]) { ok.add(arts[i].key); bewaar(); } i++; teken(); };
  const teken = () => {
    const a = arts[i], al = totaal.filter(x => ok.has(x.key)).length;
    if (!a) { ov.innerHTML = `<div class="telkop"><span></span><button id="tmX">Sluiten</button></div><div class="tmeind">✅<b>${arts.length ? 'Klaar' : 'Alles staat al op de terminal'}</b><span>${al} van ${totaal.length} artikelen op de terminal</span></div><div class="telacties tm2"><button id="tmA">Alles opnieuw tonen</button><button class="hoofd" id="tmK">Klaar</button></div>`; }
    else {
      const n = C.num(S.bestel[a.key + '|' + cur.besteldag].aantal), nr = String((a.eigen ? a.artNr : a.nr) || ''), qr = qrSvg(nr), pad = routePad(a);
      ov.innerHTML = `<div class="telkop"><span>${i + 1} van ${arts.length}${al ? ` · ${al} al ingevoerd` : ''}</span><button id="tmX">Sluiten</button></div><div class="telbalk"><div style="width:${i / arts.length * 100}%"></div></div>
      <div class="tmpad">${pad ? `Pad ${pad} · ` : ''}${esc(groepVan(a) || '')}</div>
      <div class="tmqr">${qr || '<span class="small">Geen bestelnummer: typ het artikel zelf in</span>'}</div><div class="tmnr">${esc(nr)}</div><div class="tmuitleg">Scan de code met de terminal, typ het aantal en tik ✓. Daarna hier Volgende of veeg.</div>
      <div class="telnaam">${esc(a.naam)}</div><div class="telsub">${esc(a.merk || '')}</div>
      <div class="tmaantal">Aantal: <b>${C.fmt(n)}</b> <span>${ehTxt(a, n)}${kwDoos(a) ? ` · ${C.fmt(n * a.he)} ${stukMv(a, n * a.he)}` : ''}</span></div>
      <div class="telacties tm2"><button id="tmO" class="tmot${(M.ot || {})[a.key] ? ' aan' : ''}">${(M.ot || {})[a.key] ? '✓ Onbekend gemeld · weghalen' : '⚠️ Onbekend in terminal'}</button><button id="tmV" ${i ? '' : 'disabled'}>‹ Vorige</button><button class="hoofd" id="tmN">Volgende ›</button></div>`;
    }
    const b = id => ov.querySelector(id); b('#tmX').onclick = sluit; if (b('#tmK')) b('#tmK').onclick = sluit; if (b('#tmA')) b('#tmA').onclick = () => { ov.remove(); terminalModus(od, cur, true); };
    if (b('#tmV')) b('#tmV').onclick = () => { if (i > 0) { i--; teken(); } }; if (b('#tmN')) b('#tmN').onclick = verder; if (b('#tmO')) b('#tmO').onclick = () => { const a = arts[i]; if ((M.ot || {})[a.key]) { otZet(a, false); teken(); } else { otZet(a, true); toast('Gemeld als onbekend in terminal'); verder(); } };
  };
  let x0 = null; ov.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  ov.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) < 60) return; if (d < 0 && i < arts.length) verder(); else if (d > 0 && i > 0) { i--; teken(); } });
  teken();
}
/* ---------- tel-modus ---------- */
function telDagen() { return +((S.inst || {}).telDagen || 28); }
function telModus(od, arts, vrij, ronde) {
  if (!arts.length && !vrij) return toast('Geen artikelen om te tellen');
  arts = arts.slice(); let i = 0, val = '', dz = 0, geteld = 0, zoek = arts.length ? null : ''; const besteller = mag('bestellen') || mag('afvinken');
  const lk = 'cba-tel-' + od + '-' + arts.length, oud = ls.get(lk), td = ronde ? telDagen() : 1, recent = a => { const v = S.voorraad[a.key]; return !!(v && v.dag && C.diff(v.dag, C.today()) < td); }, vrij0 = arts.findIndex(a => !recent(a));
  const heVan = a => a && a.perHE && a.he > 1 && eenheid(a) !== 'kg' ? a.he : 0, tot = () => C.r(dz * heVan(arts[i]) + C.num(val || '0'), 3), leeg0 = () => { val = ''; dz = 0; };
  const verder = () => { i++; leeg0(); if (ronde) while (i < arts.length && recent(arts[i])) i++; teken(); };
  i = Math.max(vrij0 < 0 ? 0 : vrij0, !ronde && oud && oud.dag === C.today() && oud.i < arts.length ? oud.i : 0); if (ronde && vrij0 < 0) i = arts.length; else if (i > 0) toast(`Verder bij ${i + 1} van ${arts.length}`, 2500);
  const ov = document.createElement('div'); ov.className = 'telmodus'; document.body.appendChild(ov);
  const curVan = a => besteldag(onderdeelVan(a)).cur;
  const opslaan = () => { const a = arts[i]; write('voorraad', [{ bron: a.bron, nr: a.nr, aantal: tot(), dag: C.today(), door: mijnNaam() }]); geteld++; };
  const naar = a => { const j = arts.findIndex(x => x.key === a.key); if (j >= 0) i = j; else { i = Math.min(i, arts.length); arts.splice(i, 0, a); } leeg0(); zoek = null; teken(); };
  const teken = () => {
    if (zoek !== null) {
      ov.innerHTML = `<div class="telkop"><button id="tX">Sluiten</button><span>${geteld ? geteld + ' geteld' : 'Tellen'}</span><button id="tS">📷</button></div>
      <div class="telnaam" style="margin-top:18px">${scannerGezien ? 'Scan een artikel' : 'Welk artikel?'}</div><div class="telsub">Scan een schapkaartje, product of het bestelboek, of typ het artikelnummer.</div>
      <div class="telwaarde">${zoek === '' ? '<span class="ph">Artikelnummer</span>' : esc(zoek)}</div><div class="teladv" id="tZm"></div>
      <div class="telblok">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-t="${n}">${n}</button>`).join('')}<button data-t="" disabled></button><button data-t="0">0</button><button data-t="w">⌫</button></div>
      <div class="telacties" style="grid-template-columns:1fr 2fr">${arts.length ? '<button id="tT">‹ Terug</button>' : '<span></span>'}<button class="hoofd" id="tZ">Zoek</button></div>`;
      ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; if (!t) return; zoek = t === 'w' ? zoek.slice(0, -1) : zoek.length < 14 ? zoek + t : zoek; teken(); });
      $('#tX', ov).onclick = sluit; const tt = $('#tT', ov); if (tt) tt.onclick = () => { zoek = null; teken(); };
      $('#tZ', ov).onclick = () => { const a = vindCode(zoek); if (!a) { piep(); $('#tZm', ov).textContent = `Niet gevonden: ${zoek}`; return; } naar(a); };
      $('#tS', ov).onclick = () => scanStart(od, naar);
      return;
    }
    if (i >= arts.length) { const ov2 = arts.length - geteld; ov.innerHTML = `<div class="telkop"><span></span><span></span></div><div style="margin:auto;text-align:center"><div style="font-size:64px">${ov2 > 0 && arts.length ? '👍' : '✓'}</div><div class="telnaam">${ov2 > 0 && arts.length ? 'Einde van de lijst' : 'Klaar'}</div><div class="telsub">${geteld} van ${arts.length || geteld} geteld${ov2 > 0 && arts.length ? ` · ${ov2} overgeslagen of al eerder geteld` : ''}${scannerGezien ? '<br>Scan nog een artikel om verder te tellen.' : ''}</div></div><button class="btn" id="tK">Klaar</button>`; $('#tK', ov).onclick = sluit; return; }
    const a = arts[i]; const vr = S.voorraad[a.key]; const u = eenheid(a); const cur = curVan(a);
    const he = heVan(a), leeg = val === '' && !dz, T = tot(), ad = besteller && cur && !leeg ? C.advies(M, a.key, cur, { aantal: T, dag: C.today() }, bestellingenVan(a.key)) : null, eh = u === 'kg' ? 'kilo' : T === 1 ? 'stuk' : 'stuks';
    ov.innerHTML = `<div class="telkop"><button id="tX">Sluiten</button><span>${i + 1} van ${arts.length}${ronde ? `<small class="telnog">nog ${arts.filter(x => !recent(x)).length} te tellen</small>` : ''}</span><span><button id="tN" aria-label="Artikelnummer typen">🔢</button> <button id="tS">📷</button></span></div><div class="telbalk"><div style="width:${Math.round(i / arts.length * 100)}%"></div></div>
    ${a.merk ? `<div class="telmerk">${esc(a.merk)}</div>` : ''}<div class="telnaam">${esc(a.naam)}</div><div class="telsub">${esc(a.eigen ? a.artNr || '' : a.nr)} · ${esc(groepVan(a))}${vr && vr.dag ? ` · laatst ${C.fmtDag(vr.dag)}: ${C.fmt(vr.aantal)}` : ''}</div>
    <div class="telwaarde">${leeg ? '<span class="ph">Hoeveel ' + (u === 'kg' ? 'kilo' : 'stuks') + '?</span>' : `${dz ? C.fmt(T, 3) : esc(val)} <small>${eh}</small>`}</div><div class="teladv">${dz ? `${dz} ${ehMv(a, dz)}${val !== '' ? ` + ${esc(val)} los` : ''}${ad ? ' · ' : ''}` : ''}${ad ? 'Advies ' + C.fmtDag(cur.besteldag) + ': ' + (ad.adv ? ad.adv + ' ' + ehTxt(a, ad.adv) : 'niets') : ''}</div>
    ${he ? `<div style="text-align:center"><button class="btn sm sec" id="tDoos">+ 1 ${ehMv(a, 1)} (${C.fmt(he)})</button></div>` : ''}
    ${val === '0' && !dz ? `<div style="text-align:center"><button class="btn sm sec" id="tLeeg">${S.leeg[a.key + '|' + C.today()] ? '✓ Leeg gemeld' : '🚫 Schap was leeg'}</button></div>` : ''}
    ${scannerGezien ? '<div class="telhint">📟 Volgende artikel scannen = opslaan · zelfde artikel scannen = +1</div>' : ''}
    <div class="telblok">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-t="${n}">${n}</button>`).join('')}<button data-t=",">,</button><button data-t="0">0</button><button data-t="w">⌫</button></div>
    <div class="telacties"><button id="tV" ${i ? '' : 'disabled'}>‹ Vorige</button><button id="tO">Overslaan</button><button class="hoofd" id="tB">Opslaan ›</button></div>`;
    ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; if (t === 'w') { if (val === '' && dz) dz--; else val = val.slice(0, -1); } else if (t === ',') { if (!val.includes(',')) val = (val || '0') + ','; } else if (val.length < 6) val = val === '0' ? t : val + t; teken(); });
    $('#tX', ov).onclick = () => { if (!leeg) { opslaan(); toast('✓ Opgeslagen: ' + a.naam, 1500); } sluit(); }; $('#tV', ov).onclick = () => { if (i) { i--; leeg0(); const v0 = S.voorraad[arts[i].key]; if (v0 && v0.dag === C.today()) val = String(v0.aantal).replace('.', ','); teken(); } }; $('#tO', ov).onclick = verder;
    const tdo = $('#tDoos', ov); if (tdo) tdo.onclick = () => { if (T + he > 99999) return; dz++; teken(); };
    const tl = $('#tLeeg', ov); if (tl) tl.onclick = () => { if (!S.leeg[a.key + '|' + C.today()]) { write('leeg', [{ bron: a.bron, nr: a.nr, dag: C.today(), door: mijnNaam(), ts: new Date().toISOString() }]); log('leeg', `Schap leeg: ${a.naam}`); } opslaan(); verder(); };
    $('#tN', ov).onclick = () => { if (!leeg) { opslaan(); toast('✓ ' + a.naam + ': ' + C.fmt(T, 3), 1500); leeg0(); } zoek = ''; teken(); };
    $('#tB', ov).onclick = () => { if (leeg) return toast('Tik eerst in hoeveel er liggen'); opslaan(); verder(); };
    $('#tS', ov).onclick = () => scanStart(od, naar);
  };
  telHook = code => {
    const a = vindCode(code); if (!a) { piep(); toast('Niet gevonden: ' + code); return; }
    if (zoek === null && i < arts.length && arts[i].key === a.key) { val = String(C.r(C.num(val || '0') + 1, 3)).replace('.', ','); if (navigator.vibrate) navigator.vibrate(30); teken(); return; }
    if (zoek === null && i < arts.length && (val !== '' || dz)) { opslaan(); toast('✓ ' + arts[i].naam + ': ' + C.fmt(tot(), 3), 1500); }
    if (navigator.vibrate) navigator.vibrate(60); naar(a);
  };
  const sluit = () => { if (arts.length && !vrij) ls.set(lk, { dag: C.today(), i }); ov.remove(); telHook = null; if (geteld) log('voorraad', `${geteld} artikelen geteld${vrij ? ' met scanner' : ` (${odNaam(od)})`}`); render(true); };
  teken();
}

function controle115() {
  const g28 = C.add(C.today(), -28);
  const mis = Object.values(S.lever || {}).filter(r => r.ok === false && r.lever >= g28 && M.art[r.bron + ':' + r.nr]).sort((a, b) => a.lever < b.lever ? 1 : -1);
  window.__afwTekst = `Niet of minder geleverd – ${(WINKEL && WINKEL.naam) || ''}\n` + mis.map(r => { const a = M.art[r.bron + ':' + r.nr]; return `${C.fmtDag(r.lever)}\t${a.eigen ? a.artNr || '' : a.nr}\t${a.naam}\tmist ${C.fmt(+r.mist || 0)}${a.perHE ? ' ' + ehMv(a, +r.mist || 0) : ''}\t${LEV_NAAM[levVan(a)] || ''}`; }).join('\n');
  const leegT = {}; for (const r of Object.values(S.leeg || {})) if (r.dag >= g28) { const k = r.bron + ':' + r.nr; leegT[k] = (leegT[k] || 0) + 1; }
  const leegL = Object.entries(leegT).filter(([k]) => M.art[k]).sort((a, b) => b[1] - a[1]).slice(0, 30);
  const red = {}; for (const k in S.bestel) { const b = S.bestel[k]; if (!b.reden || b.besteldag < g28) continue; const a = M.art[k.split('|')[0]]; if (!a) continue; const g = groepVan(a); red[g] = red[g] || {}; red[g][b.reden] = (red[g][b.reden] || 0) + 1; }
  const redL = Object.entries(red).map(([g, r]) => [g, r, Object.values(r).reduce((x, y) => x + y, 0)]).sort((a, b) => b[2] - a[2]).slice(0, 20);
  return `<div class="blk" data-sec="controle"><h2>Niet of minder geleverd (${mis.length})</h2><p class="small">Laatste 4 weken, uit de leveringscontrole.</p><div class="list">${mis.slice(0, 60).map(r => { const a = M.art[r.bron + ':' + r.nr]; return `<div class="it"><span style="flex:1">${esc(a.naam)}<br><span class="small">${C.fmtDag(r.lever)} · ${LEV_NAAM[levVan(a)] || ''} · mist ${C.fmt(+r.mist || 0)}${a.perHE ? ' ' + ehMv(a, +r.mist || 0) : ''}</span></span></div>`; }).join('') || '<div class="small">Niets gemist.</div>'}</div>${mis.length ? '<button class="btn sm sec" id="lcAfw" style="margin-top:8px">📤 Delen (voor het correctieformulier)</button>' : ''}</div>
  <div class="blk" data-sec="controle"><h2>Vaak leeg (${leegL.length})</h2><p class="small">Schap leeg gemeld in de laatste 4 weken. Vanaf 2 keer gaat het advies omhoog.</p><div class="list">${leegL.map(([k, n]) => `<div class="it"><span style="flex:1">${esc(M.art[k].naam)} <span class="small">· ${esc(groepVan(M.art[k]))}</span></span><b>${n}×</b></div>`).join('') || '<div class="small">Nog niets leeg gemeld.</div>'}</div></div>
  <div class="blk" data-sec="controle"><h2>Afwijken van het advies</h2><p class="small">Redenen die zijn gekozen, per groep, laatste 4 weken. Veel "Voorraad klopt niet" = vaker tellen.</p><div class="list">${redL.map(([g, r, n]) => `<div class="it"><span style="flex:1">${esc(g)}<br><span class="small">${REDENEN.filter(x => r[x[0]]).map(x => `${x[1]} ${r[x[0]]}×`).join(' · ')}</span></span><b>${n}</b></div>`).join('') || '<div class="small">Nog geen redenen gekozen.</div>'}</div></div>`;
}
function advies115() {
  const hb = (S.inst || {}).houdb || {}; const uit = new Set((S.inst || {}).weerUit || []); const wg = M.weerGroep || {};
  const opt = [0, 1, 2, 3, 4, 5, 7, 10, 14];
  const ods = BESTEL_OD.filter(od => od !== 'kw' && odGroepen(od).length);
  const pct = f => (f > 1 ? '+' : '−') + Math.round(Math.abs(f - 1) * 100) + '%';
  return `<div class="blk" data-sec="advies"><h2>Houdbaarheid per groep</h2><p class="small">Het advies bestelt nooit meer dan je verkoopt in deze dagen na de levering. Leeg = geen grens.</p>
  ${ods.map(od => { const gs = odGroepen(od); const n = gs.filter(g => hb[g]).length; return `<details class="hbd"><summary>${odNaam(od)}${n ? ` · ${n} ingesteld` : ''}</summary><div class="list">${gs.map(g => `<label class="it"><span style="flex:1">${esc(g)}</span><select data-hbg="${esc(g)}">${opt.map(o => `<option value="${o}" ${(+hb[g] || 0) === o ? 'selected' : ''}>${o ? o + (o === 1 ? ' dag' : ' dagen') : '–'}</option>`).join('')}</select></label>`).join('')}</div></details>`; }).join('')}</div>
  <div class="blk" data-sec="advies"><h2>Weer</h2><p class="small">Wat warm (22° of meer), koud (5° of minder) en regen (5 mm of meer) doet met de verkoop per groep, geleerd uit het weer van het afgelopen jaar. Het advies gebruikt de weersverwachting voor de leverdagen (max ±25%).</p>
  ${Object.keys(wg).length ? `<div class="list">${Object.entries(wg).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([g, m]) => `<label class="it"><span style="flex:1">${esc(g)}<br><span class="small">${[m.warm ? `warm ${pct(m.warm)}` : '', m.koud ? `koud ${pct(m.koud)}` : '', m.nat ? `regen ${pct(m.nat)}` : ''].filter(Boolean).join(' · ')}</span></span><input type="checkbox" class="schak" data-wg="${esc(g)}" ${uit.has(g) ? '' : 'checked'}></label>`).join('')}</div>` : `<p class="small">${ls.get('cba-weerhist') ? 'Nog geen duidelijk weer-effect gevonden. Daarvoor zijn een paar maanden actuele dag-exports nodig.' : 'Het weer van het afgelopen jaar wordt nog geladen.'}</p>`}</div>`;
}
