/* ---------- login, koppelen, winkels en medewerkers ---------- */
const KLEMBORD = '<svg class="merkicoon" viewBox="0 0 100 110" aria-hidden="true"><rect x="10" y="12" width="80" height="94" rx="9" fill="#fff"/><rect x="31" y="4" width="38" height="18" rx="5" fill="#fff" stroke="#f17d04" stroke-width="3"/><g fill="none" stroke="#f17d04" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M23 44l7 7 12-14M23 66l7 7 12-14M23 88l7 7 12-14"/><path d="M54 46h24M54 68h24M54 90h24"/></g></svg>';
const LOGO_KAAL = 'data:image/png;base64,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';
function plaatsNu() { return ((S.inst && S.inst.plaats) || (S.winkel && S.winkel.plaats) || (WINKEL && WINKEL.plaats) || 'Vogelenzang').trim(); }
function logoSrc() { return /^vogelenzang$/i.test(plaatsNu()) ? LOGO : LOGO_KAAL; }
const ONDERDELEN = [['agf', 'AGF', '🥬'], ['vers', 'Vers', '🧀'], ['brood', 'Brood', '🥖'], ['diep', 'Diepvries', '🧊'], ['kw', 'KW', '🥫'], ['gm', 'Geneesmiddelen', '💊'], ['overig', 'Overig', '📦']];
const BESTEL_OD = ['agf', 'vers', 'brood', 'diep', 'kw', 'gm'];
/* 1.82: Geneesmiddelen = eigen lijst uit het KW-boek, volgt het KW-schema, geen deadlines of meldingen; bestellen op minimum bestelbedrag */
const isKw = od => od === 'kw' || od === 'gm', GM_MIN = () => +((S.inst || {}).gmMin ?? 340), GM_GROEP = () => (S.inst || {}).gmGroepen || ['Geneesmiddel-ehbo'];
const odNaam = k => (ONDERDELEN.find(o => o[0] === k) || [k, k])[1];
const RECHTEN = [['Afdelingen zien', [['o_agf', 'AGF'], ['o_vers', 'Vers'], ['o_brood', 'Brood'], ['o_diep', 'Diepvries'], ['o_kw', 'KW'], ['o_overig', 'Overig']]], ['Doen', [['tellen', 'Voorraad tellen'], ['bestellen', 'Bestelling aanpassen'], ['afvinken', 'Besteld afvinken'], ['schap', 'Schap aangepast afvinken'], ['saneren', 'Saneren en opnemen in assortiment'], ['heleboek', 'Hele bestelboek bekijken'], ['inout', 'In/out: ingekocht invullen']]], ['Beheer', [['inkoop', 'Inkoopprijzen zien'], ['upload', 'Bestanden uploaden'], ['instellingen', 'Instellingen, besteldagen en feestdagen'], ['team', 'Medewerkers en koppelcode'], ['tafels', 'Actietafels indelen']]]];
RECHTEN.push(['Weergave', [['beginner', 'Beginnersmodus: alleen bestellen en tellen']]]);
const ALLE_R = RECHTEN.flatMap(g => g[1].map(r => r[0])).filter(r => r !== 'beginner');
const PRESET = { medewerker: ['o_agf', 'o_vers', 'o_brood', 'o_diep', 'o_kw', 'o_overig', 'tellen', 'afvinken', 'schap'] };
PRESET.leider = PRESET.medewerker.concat(['bestellen', 'saneren', 'heleboek', 'inout', 'upload', 'inkoop', 'tafels']);
PRESET.beheerder = ALLE_R.slice();
const presetRechten = p => Object.fromEntries(ALLE_R.map(r => [r, PRESET[p].includes(r)]));
const DEMO_MW = [{ id: 'd1', naam: 'Carlo', rol: 'beheerder', rechten: presetRechten('beheerder'), heeft_pin: true }, { id: 'd2', naam: 'Medewerker A', rol: 'medewerker', rechten: Object.assign(presetRechten('medewerker'), { afvinken: false }), heeft_pin: true }, { id: 'd3', naam: 'Medewerker B', rol: 'medewerker', rechten: Object.assign(presetRechten('medewerker'), { o_kw: false, o_overig: false, o_diep: false }), heeft_pin: false }];
function mwLijst() { return DEMO ? DEMO_MW : S.medewerkers; }
function huidigeMw() { return mw ? mwLijst().find(x => x.id === mw.id) : null; }
function mag(r) { if (r === 'o_gm') r = 'o_kw'; if (eigenaar) return true; const m = huidigeMw(); if (!m) return false; if (m.rol === 'beheerder') return true; const R = DEMO ? Object.assign(presetRechten('medewerker'), m.rechten || {}) : m.rechten || {}; if (/^o_/.test(r) && !Object.keys(R).some(k => /^o_/.test(k) && R[k])) return true; return !!R[r]; } // geen afdeling aangevinkt = alle afdelingen zien // 3.0: rechten = de vinkjes Bestellen in de Winkelapp
const recht = mag;
function beginner() { if (isBeheer()) return false; const m = huidigeMw(); return !!(m && m.rechten && m.rechten.beginner); }
function isBeheer() { return eigenaar || (huidigeMw() || {}).rol === 'beheerder'; }
function mijnNaam() { if (mw) return mw.naam; if (!eigenaar) return 'Winkel'; { const e = sess && sess.email && String(sess.email).toLowerCase(); const me = e && mwLijst().find(m => m.email && String(m.email).toLowerCase() === e); if (me) return me.naam; } if (S.inst && S.inst.beheerNaam) return S.inst.beheerNaam; const b = mwLijst().filter(m => m.rol === 'beheerder'); return b.length === 1 ? b[0].naam : 'Beheerder'; }
function wieSleutel() { return eigenaar && !INAPP ? 'mail:' + ((sess && sess.email) || '') : mw ? 'mw:' + mw.id : 'toestel'; }
const ini = n => String(n || '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const hhmm = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const log = (wat, tekst) => write('activiteit', [{ wie: mijnNaam(), wat, tekst, dag: C.today(), ts: new Date().toISOString() }]);

function loginKader(onder, inhoud, compact) {
  document.body.classList.toggle('vast', !!compact); window.scrollTo(0, 0);
  document.body.classList.add('inlog'); $('nav.tabs').classList.add('hide'); $('#kop').classList.add('hide'); ['#updBalk', '#oefenBalk'].forEach(s => $(s) && $(s).remove());
  $('#app').innerHTML = compact ? `<div class="login compact"><img class="merklogo" src="${logoSrc()}" alt="Coop"><div class="merkregel">${KLEMBORD}<h1>Besteladvies</h1></div>${inhoud}` : `<div class="login"><img class="merklogo" src="${logoSrc()}" alt="Coop">${KLEMBORD}<h1>Besteladvies</h1><div class="ond">${onder}</div>${inhoud}<div class="versie">${esc((WINKEL && WINKEL.naam) || 'Coop Vogelenzang')} · versie ${VERSIE}</div></div>`;
}
function showLogin() { // 11.15: Bestellen opent alleen nog in de Coop Winkelapp (en als demo/test)
  if (DEMO) {
    loginKader('Testversie', `<p>Deze testversie gebruikt voorbeelddata. Kies hoe je wilt kijken:</p><div class="form"><button class="btn" id="dA">Bekijk als beheerder</button><button class="btn sec" id="dW">Bekijk als medewerker</button></div>`);
    $('#dA').onclick = () => startDemo('admin'); $('#dW').onclick = () => startDemo('winkel'); return;
  }
  loginKader('Bestellen', '<p>Bestellen zit in de Coop Winkelapp. Open de Winkelapp en kies Bestellen.</p><div class="form"><a class="btn" href="../?deel=bestellen">Open de Winkelapp</a></div>');
}
/* 2.25: bij ontkoppelen of uitloggen niets van de winkel op het toestel laten staan */
async function wisLokaal() { try { const d = await dbp; if (d) d.close(); } catch (e) { } for (const n of ['coop-besteladvies', 'cba-pdf']) try { indexedDB.deleteDatabase(n); } catch (e) { }
  try { Object.keys(localStorage).filter(k => k.startsWith('cba-') && k !== 'cba-updopen').forEach(k => localStorage.removeItem(k)); } catch (e) { } try { (await caches.keys()).forEach(k => k.startsWith('cba-data') && caches.delete(k)); } catch (e) { } }
/* ---------- inloggen: via de Winkelapp (demo: meteen binnen) ---------- */
function berekenEigenaar() { if (!WINKEL || WINKEL.rol !== 'beheer' || !mw) return false; return DEMO ? mw.id === 'd1' : (huidigeMw() || {}).rol === 'beheerder'; }
function opruimen() { const u = $('#undoBalk'); if (u) u.remove(); document.querySelectorAll('.sheet,.telmodus').forEach(x => x.remove()); telHook = null; }
async function inlogScherm(msg) {
  if (!DEMO) return INAPP ? waIn(msg) : showLogin();
  OPEN = false; mw = null; ls.del('cba-mw'); opruimen(); showLogin();
}
async function waIn(msg) { // 3.0: wie in de Winkelapp is ingelogd, is hier ook ingelogd (sessie maakt de server bij pincode/Face ID; schema ba)
  OPEN = false; mw = null; opruimen(); const w = waNu('waWinkel'); let p = null; try { p = w && await rpc('persoon', { w }); } catch (e) { }
  if (!p && !navigator.onLine) { const m = ls.get('cba-mw'); if (m && m.id === waNu('waWie') && ls.get('cba-w') === w) p = m; } // zonder internet: verder met wat op het toestel staat
  if (!p) { loginKader(THTDEEL ? 'THT-controle' : 'Bestellen', `<p>${esc(msg || `Log in de Winkelapp opnieuw in met je pincode of Face ID. Daarna opent ${THTDEEL ? 'THT-controle' : 'Bestellen'} vanzelf.`)}</p><div class="form"><button class="btn" id="waOpn">Opnieuw proberen</button></div>`); $('#waOpn').onclick = () => waIn(); return; }
  if (ls.get('cba-w') !== w) { outbox = []; await iset('outbox', []); } // andere database: oude wachtrij hoort niet meer bij deze winkel
  W = w; ls.set('cba-w', W); mw = { id: p.id, naam: p.naam }; ls.set('cba-mw', mw); VERS_IN = false; OPEN = true; start();
}
function ingelogd(g) { // alleen nog de demo/test
  mw = { id: g.id, naam: g.naam }; ls.set('cba-mw', mw); OPEN = true; VERS_IN = false; if (INAPP) ls.set('cba-wa-mw', { wa: waNu('waWie'), mw: g.id, t: Date.now() }); // 2.33: in de Winkelapp geen tweede slot
  eigenaar = berekenEigenaar(); rol = eigenaar ? 'admin' : 'winkel';
  if (!DEMO) return start();
  S.pref = Object.assign({}, (ls.get('cba-pref-' + wieSleutel()) || {})); pasPrefToe();
  shell(); if (!M) rebuild(); ui.tab = startTab(); render(); tourAlsNodig(); nieuwsNaStart(); setTimeout(weerHist, 2500); setTimeout(kwAutoHaal, 4000); setTimeout(boekAutoHaal, 12000); setTimeout(versAutoHaal, 6000); setTimeout(pdfOpruimen, 8000); setTimeout(boHaal, 3000);
}
document.addEventListener('click', e => { if (e.target && e.target.matches && e.target.matches('input[type=file]')) kiestBestand = true; }, true);
document.addEventListener('change', e => { if (e.target && e.target.matches && e.target.matches('input[type=file]')) kiestBestand = false; }, true);
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.scale !== undefined && e.scale !== 1) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault());
function slotMin() { const v = ls.get('cba-slot'); return v === null || v === undefined ? 10 : +v; } // 1.56: standaard 10 min
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { verborgen = Date.now(); return; }
  const lang = verborgen && slotMin() && Date.now() - verborgen > slotMin() * 60000; verborgen = 0;
  if (kiestBestand || buitenApp > 0 || scanStop) { kiestBestand = false; return; }
  if (lang && OPEN && !OEFEN && !INAPP) inlogScherm();
});
function startDemo(r) {
  const d = window.DEMO_DATA;
  Object.assign(S, { dagen: d.dagen, kassa: d.kassa, boeken: d.boeken, acties: d.acties, agenda: d.agenda, inst: d.inst, medewerkers: DEMO_MW, winkel: { code: 'K7MX4PQ2', tot: C.add(C.today(), 30) + 'T12:00:00Z', toestellen: 2, naam: 'Coop Vogelenzang', plaats: 'Vogelenzang' }, assort: d.assort || {}, notities: {}, act: [] });
  ['eigen', 'route', 'kwplan', 'versplan', 'tafels', 'indeling'].forEach(k => { if (d[k]) S[k] = d[k]; });
  S.dagMeta = {}; Object.keys(d.dagen).forEach(k => S.dagMeta[k] = 'demo'); S.bo = d.bo ? (o => Object.assign({}, d.bo, { nu: C.add(d.bo.nu, o), t: Date.now(), dagen: Object.fromEntries(Object.entries(d.bo.dagen).map(([k, v]) => [C.add(k, o), v])) }))(C.diff(d.bo.nu, C.today())) : null;
  W = 'demo'; WINKEL = { id: 'demo', naam: 'Coop Vogelenzang', plaats: 'Vogelenzang', rol: r === 'admin' ? 'beheer' : 'toestel' }; winkels = [WINKEL];
  sess = { email: r === 'admin' ? 'carlo@coopvogelenzang.nl' : '', kind: r === 'admin' ? 'email' : 'anon' };
  rebuild(); ingelogd(DEMO_MW[r === 'admin' ? 0 : 1]);
}
async function start() {
  if (!OPEN) updOpen();
  if (!INAPP && !DEMO) return loginKader('Bestellen', '<p>Bestellen zit in de Coop Winkelapp. Open de Winkelapp en kies Bestellen.</p>');
  if (!OPEN) return inlogScherm();
  shell();
  if (INAPP && window.__baMeld) { const m = window.__baMeld; window.__baMeld = 0; setTimeout(() => baOpen(m), 300); }
  if (INAPP && !DEMO) pushOpslaan().catch(e => { if (/weigert/.test(e.message)) inlogScherm('Log opnieuw in: je sessie op de server was afgelopen.'); }); // 2.33: meldingen via Coop Winkelapp; 2.35: weigert de server = sessie weg, dus opnieuw inloggen
  const had = await loadCache();
  eigenaar = berekenEigenaar(); rol = eigenaar ? 'admin' : 'winkel';
  S.pref = ls.get('cba-pref-' + wieSleutel()) || S.pref || {}; pasPrefToe();
  S.bo = await iget('bo:' + W) || null; if (S.bo) S.bo = JSON.parse(JSON.stringify(S.bo).replace(/[<>]/g, '')); S.route = ls.get('cba-route') || null;
  if (had) { rebuild(); ui.tab = startTab(); render(); }
  else $('#view').innerHTML = '<div class="empty">Gegevens laden…</div>';
  await sync(!had);
  if (document.body.classList.contains('inlog')) return;
  if (!M) { rebuild(); render(); }
  tourAlsNodig(); nieuwsNaStart(); toonUpdateBalk(); setTimeout(kwAutoHaal, 4000); setTimeout(boekAutoHaal, 12000); setTimeout(versAutoHaal, 6000); setTimeout(pdfOpruimen, 8000);
}
// 1.65: verder waar je was (per persoon, max 12 uur)
function plekBewaar() { if (!OPEN || !mw || !M) return; const u = {}; for (const k in ui) if (k !== 'q' && k !== 'kwWeek' && k !== 'tafelWeek' && ['string', 'number', 'boolean'].includes(typeof ui[k])) u[k] = ui[k]; ls.set('cba-plek-' + wieSleutel(), { u, y: Math.round(window.scrollY), ts: Date.now() }); }
let plekT = 0; window.addEventListener('scroll', () => { clearTimeout(plekT); plekT = setTimeout(plekBewaar, 400); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) plekBewaar(); });
function startTab() { const s = (S.pref && S.pref.start) || 'waar';
  if (s === 'waar') { const p = ls.get('cba-plek-' + wieSleutel()); if (p && p.u && p.u.tab && Date.now() - p.ts < 12 * 3600000) { Object.assign(ui, p.u); ui.blijf = null; SCROLL[schermSleutel()] = p.y; return p.u.tab; } return 'home'; }
  return s === 'home' || (BESTEL_OD.includes(s) && mag('o_' + s)) || (s === 'overig' && mag('o_overig')) ? s : 'home'; }
function shell() {
  document.body.classList.remove('inlog', 'vast'); $('#kop').classList.remove('hide'); $('nav.tabs').classList.remove('hide');
  if (!$('#view')) $('#app').innerHTML = '<div id="view"></div>';
  document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => navKlik(b.dataset.t)); const hb = $('#hulpB'); if (hb) hb.onclick = hulp;
 $('#belB').onclick = () => THTDEEL ? thtBel() : ga('taken'); $('#terugB').onclick = () => { if (ui.tab === 'eerder' && ui.eTerug) return ga(ui.eTerug); if (ui.tab === 'meer' && ui.meerG) { ui.meerG = KANTOOR_G.includes(ui.meerG) ? 'kantoor' : null; return render(); } if (ui.tab === 'tafels' && ui.tafel) { ui.tafel = null; return render(); } if (ui.tab === 'acties') return ga('plekken'); if (ui.tab === 'beheer') { ui.meerG = BSUB_GROEP[ui.bsub] || 'data'; ui.bsub = null; return ga('meer'); } ga(MEER_SUB.includes(ui.tab) ? (ui.tab === 'mwedit' ? 'medewerkers' : 'meer') : 'home'); };
  $('#wieB').onclick = () => { if (OEFEN) return toast('Stop eerst met oefenen'); if (INAPP) return naarWA('wissel'); inlogScherm(); };
  $('.koplogo').src = logoSrc(); setSync(); oefenBalk();
}
const MEER_SUB = ['tafels', 'kwacties', 'rapport', 'gebruik', 'route', 'medewerkers', 'mwedit', 'winkel', 'meldingen', 'appinst', 'vandaag', 'export', 'beheer', 'uitleg', 'hoegoed', 'leverancier', 'levering', 'eerder', 'tht'];
const SCROLL = {}; let scrollSleutel = '';
function schermSleutel() { return [ui.tab, ui.bsub || '', ui.meerG || '', ui.tafel || '', ui.kwKop || '', ui.kwStap || '', ui.versStap || ''].join('|'); }
function zoekKruis(root) { (root || document).querySelectorAll('input[type=search]:not([data-kr])').forEach(i => { i.dataset.kr = 1; const w = document.createElement('span'); w.className = 'zwrap'; const cs = getComputedStyle(i); w.style.flex = cs.flex; if (i.style.width) w.style.width = i.style.width; i.parentNode.insertBefore(w, i); w.appendChild(i); i.style.width = '100%'; const k = document.createElement('button'); k.type = 'button'; k.className = 'zkruis'; k.textContent = '✕'; k.setAttribute('aria-label', 'Wissen'); k.onclick = () => { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); }; w.appendChild(k); w.classList.toggle('vol', !!i.value); }); }
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input[type=search]') && e.target.parentNode.classList.contains('zwrap')) e.target.parentNode.classList.toggle('vol', !!e.target.value); });
new MutationObserver(() => zoekKruis()).observe(document.documentElement, { childList: true, subtree: true });
addEventListener('scroll', () => { if (scrollSleutel) SCROLL[scrollSleutel] = window.scrollY; }, { passive: true });
function ga(tab) { if (tab === 'tht' && INAPP && !THTDEEL) return naarWA('deel', 'tht'); /* 11.27: THT is een eigen deel */ const u = $('#undoBalk'); if (u) u.remove(); if (tab === 'plekken') tab = ui.plekSoort === 'kop' ? 'kwacties' : 'tafels'; if (BESTEL_OD.includes(tab) && ui.tab !== tab && !window.__E2E_ALLES) { ui.modus = (ls.get('cba-modus-' + wieSleutel()) || {})[tab] || 'todo'; ui.spring = true; ui.vanScan = null; } ui.tab = tab; ui.q = ''; ui.groep = ''; ui.blijf = null; render(); }
async function logout(stil) {
  if (!stil && !ask(sess && sess.kind === 'anon' ? 'Dit toestel ontkoppelen? Daarna is de koppelcode weer nodig.' : 'Uitloggen op dit apparaat?')) return;
  if (!DEMO && sess && !INAPP) { const at = sess.at, pauze = new Promise(r => setTimeout(r, 3000)); // 2.29: ook op de server uitloggen
    await Promise.race([Promise.allSettled([rpc('uitloggen', { w: W, los: sess.kind === 'anon' }), fetch(`${SB_URL}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + at } })]), pauze]); }
  sess = null; mw = null; OPEN = false; outbox = []; await wisLokaal(); setTimeout(() => location.reload(), 300);
}
