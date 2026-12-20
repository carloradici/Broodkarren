/* ---------- start ---------- */
(f => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', f) : setTimeout(f))(() => {
  if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(l => l.forEach(r => /\/bestellen\/$/.test(r.scope) && r.unregister())).catch(() => { }); // 2.35: in de Winkelapp regelt die app het offline werken en bijwerken
  if (INAPP) { document.body.classList.add('inapp'); if (THTDEEL) document.body.classList.add('thtdeel'); document.documentElement.classList.add('inapp'); // 2.42: kop en onderbalk zoals Brood
    // 2.32: knop naar de delen van Coop Winkelapp; andere persoon in de Winkelapp = hier eerst uitloggen
    const r = $('.kopRij .ruimte'); if (r) r.insertAdjacentHTML('beforebegin', `<button class="wiebtn" id="deelB" style="margin-left:8px">⇄ ${THTDEEL ? 'THT' : 'Bestellen'}</button>`); $('#deelB').onclick = () => naarWA('deelkies');
    const wie = waNu('waWie'), oud = ls.get('cba-wa-wie'); ls.set('cba-wa-wie', wie);
    if (oud && wie !== oud && sess) return logout(true);
    addEventListener('message', e => { if (e.origin === location.origin && e.source === parent && e.data && ['meldingen', 'beheer', 'indeling', 'tht'].includes(e.data.ba)) OPEN ? baOpen(e.data.ba) : (window.__baMeld = e.data.ba); }); }
  if (DEMO) return showLogin();
  if (sess) start(); else showLogin();
});
window.__cba = { S, get M() { return M; }, ui, render, rebuild, meer: id => { const x = meerItems().find(y => y.id === id); if (x) x.go(); }, naar: sec => naarBeheer(sec), boArts: () => boArts().map(a => [a.key, a.naam]), hulpSleutel: () => hulpSleutel(), hulpHeeft: () => !!HULP[hulpSleutel()], vandaag: dl => { try { if (dl === 'tht') { if (!thtMag()) return []; const t = thtTel(), n = t.over + t.nu + t.leeg + t.pak; return n ? [{ ic: '📅', t: `THT: ${n} artikel${n === 1 ? '' : 'en'} controleren`, sub: [t.over + t.leeg ? `${t.over + t.leeg} over datum of zonder datum` : '', t.nu + t.pak ? `${t.nu + t.pak} afprijzen` : ''].filter(Boolean).join(' · ') }] : []; } return autoTaken().map(x => ({ ic: x.ic, t: x.ga && BESTEL_OD.includes(x.ga) && !x.extra ? `${odNaam(x.ga)} bestellen` : x.t, sub: x.sub })); } catch (e) { return null; } }, t: { extraBel: () => { const o = []; extraBel(o, C.today()); return o; }, schoon, wisLokaal, DEMO_MW, xlsxRijen, boHaal: () => boHaal(true), vrVan, restant, weerModel, ontbrekend, C, boekArch, boekArchHaal, onbekendLijst, pdfjs, gmWaarde, belItemsBasis } };
// 2.20: plek-label met actieweek opent de actieplanning van die week
document.addEventListener('click', e => { const b = e.target.closest('[data-kwwk]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const w = b.dataset.kwwk; if ((S.kwplan || {})[w]) { ui.kwWeek = w; ui.kwSel = null; ga('kwacties'); } else { ui.tafelWeek = w; ui.versStap = null; ga('tafels'); } }, true);
