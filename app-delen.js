/* ---------- 10.67 Coop Winkelapp: keuzepagina en delen (Bestellen · Brood · Kantoor) ---------- */
let deel=null,deelVan=null;
const DELEN={bestellen:['🛒','Bestellen'],tht:['📅','THT-controle'],brood:['🥖','Brood'],kantoor:['🗂','Kantoor'],instellingen:['⚙️','Instellingen'],statiegeld:['♻️','Statiegeld']};
/* 10.73: deel Bestellen = Besteladvies zelf, in een frame van dezelfde site (eigen gegevens en database). Het frame blijft bestaan tussen schermen;
   andere persoon → nieuw frame (Besteladvies logt dan zelf uit). Besteladvies vraagt via postMessage om andere schermen van de Winkelapp. */
let baEl=null,baVoor=null,baKlaar=0,baWacht=null,deelUrl=doelLees();window.waWie=()=>L.sessie||null;window.waHeeft=f=>{try{return heeft(f)}catch(e){return true}};window.waToestel=()=>{const s=document.createElement('div');s.innerHTML=statusHtml();const d=s.firstChild;return{st:d.textContent,ok:d.classList.contains('ok'),v:APP_BOUW,nb:nieuweBouw||'',kop:L.modus==='lokaal'?'Gegevens staan alleen op dit toestel.':WINKEL?`Gekoppeld met ${WINKEL.naam} als ${{eigenaar:'eigenaar',bedrijfsleider:'bedrijfsleider',winkel:'winkeltoestel'}[WINKEL.rol]||WINKEL.rol}.`:`Gekoppeld met de ${L.beheerder?'beheerders':'winkel'}-login.`,adm:L.modus!=='lokaal'&&isAdmin()}};window.waAlg=()=>{const s0=sub;meerAlg='lijst';sub=null;try{return(meerHtml()||[]).map(x=>[x[0],String(x[1]).replace(/<[^>]+>/g,'').trim(),String(x[2]||'').replace(/<[^>]+>/g,'')])}catch(e){return[]}finally{meerAlg=0;sub=s0}};window.waWinkel=()=>WK.id||null;window.waBb=()=>!!bbMag();window.waVersie=()=>APP_BOUW;window.waToken=async()=>{try{return(await db?.sessie?.())?.access_token||null}catch(e){return null}}; /* 10.81: Bestellen gebruikt dezelfde inlog en database */window.waBewijs=()=>{const g=ik();return g&&L.bewijs?.u===g.id?{t:L.bewijs.t,w:WINKEL?.id,naam:g.naam}:null}; /* 10.77: één inlog voor Bestellen (wa-login in bestellen/face.js) */
/* 11.50: één frame per deel ('' = Bestellen, 'tht'), blijven klaarstaan; voorladen op de achtergrond */
const BA={};function baToon(aan,m='',stil){for(const k in BA)if(BA[k]._voor!==L.sessie){if(BA[k]===baEl)baEl=null;BA[k].remove();delete BA[k]}
  if((aan||stil)&&!BA[m]){const el=document.createElement('div');el.id='baLaag';el.className='uit';el.dataset.m=m;el._voor=L.sessie;el.innerHTML='<iframe src="bestellen/?inapp=1'+(m?'&deel='+m:'')+'" title="Bestellen" allow="camera; publickey-credentials-get; clipboard-write"></iframe>';el._klaar=0;el.querySelector('iframe').onload=e=>{el._klaar=1;baVeilig(e.target);if(el===baEl)setTimeout(baStuur,1500)};document.body.appendChild(el);BA[m]=el}
  if(aan){baEl=BA[m];baKlaar=baEl._klaar;if(baKlaar)setTimeout(baStuur,50)}if(stil&&!aan)return;/* 11.72: voorladen verbergt nooit een open frame */for(const k in BA)BA[k].classList.toggle('uit',!(aan&&k===m))}
let baVoorT=0;function baVoorladen(){if(baVoorT||!L.sessie)return;baVoorT=setTimeout(()=>{baVoorT=0;try{const d=delen();if(d.includes('bestellen'))baToon(false,'',1);else if(d.includes('tht'))baToon(false,'tht',1)}catch(e){}},3000)}
// 10.91: frame over het hele scherm; de veilige ruimte (notch/streep) geven we door, want env() in een frame is op de iPhone niet betrouwbaar
function baVeilig(f){try{const p=document.createElement('div');p.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';document.body.appendChild(p);const s=getComputedStyle(p),r=f.contentDocument.documentElement.style;r.setProperty('--satop',s.paddingTop);r.setProperty('--sabottom',s.paddingBottom);p.remove()}catch(e){}}
function baStuur(){const f=baEl&&baEl.querySelector('iframe');if(baWacht&&f&&baEl._klaar){f.contentWindow.postMessage({ba:baWacht},location.origin);baWacht=null}}
function baNaar(v){if(v==='tht'&&delen().includes('tht')){deel='tht';tab='home';sub=null;terugL=[];return render()}baWacht=v;deel='bestellen';tab='home';sub=null;terugL=[];render();baStuur()}
/* 10.75: Bestellen haalt de broodgegevens rechtstreeks hier (zelfde vorm als brood-export, zonder retour) */
window.waBrood=()=>{const pl=(d,n)=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)},nu=iso(),van=pl(nu,-63);
  const soorten=(S.soorten||[]).filter(s=>s.type!=='vers'&&(s.naam||'').trim()).map(s=>({id:s.id,naam:s.naam.trim(),plu:s.plu||'',perDoos:s.perDoos||null})),ids=new Set(soorten.map(s=>s.id)),dagen={},uit=[];
  const kies=o=>{const r={};for(const[k,v]of Object.entries(o||{}))if(ids.has(k)&&v!=null)r[k]=+v||0;return r};
  for(const d of new Set(['historie','derving','vinkjes','bijbak'].flatMap(k=>Object.keys(S[k]||{}))))if(d>=van){const h=(S.historie||{})[d];dagen[d]={g:kies(h&&h.gezet),o:kies((S.derving||{})[d]),afw:!!(h&&h.afw)};
    for(const m of Object.values((S.vinkjes||{})[d]||{}))for(const[id,x]of Object.entries(m||{}))if(ids.has(id)&&x)uit.push([id,+x.t||0,+x.n||0]);
    for(const x of Object.values((S.bijbak||{})[d]||{}))for(const i of(Array.isArray(x&&x.items)?x.items:x&&x.soort?[{soort:x.soort,n:x.n}]:[]))if(ids.has(i.soort))uit.push([i.soort,+x.t||0,+i.n||0])}
  const voorraad={};for(const[id,v]of Object.entries(S.voorraad||{}))if(ids.has(id)&&v&&v.basis!=null)voorraad[id]={n:uit.reduce((n,[i,t,a])=>i===id&&t>v.t?n-a:n,+v.basis),geteld:v.t};
  const bb=S.bestelboeken||{},boeken=Object.values(bb.boeken||{}).map(b=>({naam:b.naam||'Boek',arts:Object.keys(b.arts||{})})),eigen=Object.values(bb.eigen||{}).filter(e=>e&&e.art).map(e=>({art:e.art,naam:e.naam||'',eh:e.eh||'',groep:e.groep||''}));
  return JSON.parse(JSON.stringify({ok:true,nu,winkel:WK.id||null,soorten,dagen,voorraad,boeken,eigen}))};
addEventListener('message',e=>{const f=baEl&&baEl.querySelector('iframe');if(!f||e.origin!==location.origin||e.source!==f.contentWindow||!isObj(e.data))return;const{wa,v}=e.data;
  if(wa==='deelkies'){deel='';tab='home';sub=null;terugL=[];render()}
  else if(wa==='deel'&&v==='tht'&&delen().includes('tht')){deel='tht';tab='home';sub=null;terugL=[];render()}
  else if(wa==='wissel'){const b=document.createElement('button');b.dataset.a='wissel';b.hidden=true;document.body.append(b);b.click();b.remove()} /* 10.83: persoon wisselen vanuit Bestellen */
  else if(wa==='sub'&&(['dragers','vtretour','vuretour','bestelboeken'].includes(v)||ALGEMEEN.has(v))){terugL=[{tab:'home',sub:null}];tab='meer';sub=v;render()}
  else if(wa==='actie'&&['updatecheck','ontkoppel','uitloggen'].includes(v)){if(v==='uitloggen'){deel='';tab='home';sub=null;render()}const b=document.createElement('button');b.dataset.a=v;b.hidden=true;document.body.append(b);b.click();if(v==='ontkoppel')b.click();b.remove()} /* 11.06: Dit toestel in Bestellen */
  else if(wa==='tab'&&['check','meer'].includes(v)){terugL=[];tab=v;sub=null;render()}});
/* alleen in Brood: deze onderdelen horen niet in Meer van Bestellen of Kantoor */
const BROOD_MEER=new Set(['proef','afprijs','afsluiten','materiaal','dervlijsten','ontdooi','pakbonnen','rapport','bestel','afwijkend','soorten','karvolg','programmas','plu','nieuw','export']);
function delen(){if(!ik())return[];const d=[];if((isAdmin()||mag('besteladvies'))&&heeft('bestellen'))d.push('bestellen');if((isAdmin()||mag('ba_tht'))&&heeft('tht'))d.push('tht');d.push('brood');if(isAdmin())d.push('kantoor','instellingen');if(mag('rvm')&&heeft('statiegeld'))d.push('statiegeld');return d}
/* 11.08: melding of push opent het deel waar het scherm bij hoort (op de keuzepagina of in Bestellen bleef hij anders staan) */
function deelNaar(v){if(deelKies()&&deel!=='bestellen')return;const d=delen(),o=(L.deel||{})[ik()?.id];deel=(KANTOOR.has(v)||['tebetalen','vuretour','vtretour','dragers','klanten'].includes(v))&&d.includes('kantoor')?'kantoor':ALGEMEEN.has(v)&&o&&o!=='bestellen'&&d.includes(o)?o:'brood'}
/* 11.85: doel van een melding 10 min bewaren (ook over inloggen en herladen voor een update heen) */
function doelZet(d,h){try{localStorage.setItem('broodkarren-doel',JSON.stringify({d:d||null,h:h||'',t:Date.now()}))}catch(e){}}
function doelWeg(){try{localStorage.removeItem('broodkarren-doel')}catch(e){}}
function doelLees(){const d=new URLSearchParams(location.search).get('deel'),h=location.hash.length>1?location.hash:'';if(d||h){doelZet(d,h);return d}try{const o=JSON.parse(localStorage.getItem('broodkarren-doel')||'null');if(o&&Date.now()-o.t<600000){if(o.h)history.replaceState(null,'',location.pathname+location.search+o.h);return o.d||null}}catch(e){}doelWeg();return null}
function deelKies(){const g=ik();if(!g)return null;if(deelVan!==g.id){deelVan=g.id;deel=null}const d=delen();if(deelUrl&&d.includes(deelUrl)){deel=deelUrl;deelUrl=null;history.replaceState(null,'',location.pathname+location.hash);if(!location.hash)doelWeg();tab='home';sub=null}else if(deelUrl){deelUrl=null;if(!location.hash)doelWeg()}
  if(deel==='')return null;if(deel&&d.includes(deel))return deel;if(d.length===1)return deel=d[0];
  const o=(L.deel||{})[g.id];return o&&d.includes(o)?deel=o:null}
function deelTabs(){const t={brood:[['home','Home'],['lijst','Klaarzetten'],...(mag('derving')?[['derving','Derving']]:[]),['check','Checklists'],['meer','Meer']],
  bestellen:[['home','Home'],['check','Checklists'],['meer','Meer']],tht:[['home','THT'],['meer','Meer']],kantoor:[['home','Kantoor'],...(urenMag()?[['uren','Uren']]:[]),['meer','Meer']],instellingen:[['home','Instellingen'],['meer','Meer']],statiegeld:[['home','Live'],...(isAdmin()?[['gegevens','Vandaag'],['rapport','Rapporten']]:[]),['meer','Meer']]};return t[deel]||t.brood}
/* 10.70: acties die een (gesplitst) recht nodig hebben; bestelboek-acties behalve kijken/printen = bbaanpas */
const RECHT_ACTIE={aanpas:'aantal',snij:'aantal',extra:'aantal',ovenmodus:'oven',afbak:'oven',bijnieuw:'oven',bijklaar:'oven',bijweg:'oven',karweg:'karren',karkleur:'karren',karerbij:'karren',momentweg:'karren',momenterbij:'karren',versdag:'soorten',versuitzweg:'soorten',versuitznieuw:'soorten',leverdag:'bestellen',tel:'voorraad'};
const BB_KIJK=new Set(['bbpdf','bbdeel','bbfilter','bbgroep','bbsanopen','bbvb']);
/* 10.69: terugknop = vorige pagina (terugL), leeg na tikken in de balk */
let terugL=[];
function terugDoel(){const p=terugL[terugL.length-1];if(p&&!(p.tab===tab&&p.sub===sub))return p;return['dragers','vtretour','vuretour'].includes(sub)?{tab:'home',sub:null}:KANTOOR.has(sub)&&isAdmin()?(deel==='kantoor'?{tab:'home',sub:null}:{tab:'meer',sub:'kantoor'}):{tab:'meer',sub:null}}
function terugKnop(){const p=terugDoel(),n=p.sub==='kantoor'?'Kantoor':p.sub?'Terug':p.tab==='home'?(deel==='kantoor'?'Kantoor':deel==='instellingen'?'Instellingen':deel==='statiegeld'?'Statiegeld':deel==='bestellen'?'Bestellen':deel==='tht'?'THT':'Home'):(deelTabs().find(x=>x[0]===p.tab)||[,'Terug'])[1];return`<button class="terug" data-a="terug">‹ ${n}</button>`}
function kiesHtml(){const g=ik(),u=new Date().getHours(),groet=u<12?'Goedemorgen':u<18?'Goedemiddag':'Goedenavond',{n,k}=homeKlaar();
  const ondt={bestellen:'Besteladvies: advies, bestellen, tellen en acties',tht:'Houdbaarheid controleren en afprijzen',brood:n?(k===n?'✓ Alles klaargezet':`Nog ${n-k} klaar te zetten`):'Klaarzetten, derving en taken',kantoor:'Facturen, uren, rooster en rapporten',statiegeld:rvTegelTekst(),instellingen:'Medewerkers, winkels, toestellen en beheer'};
  return`<div class="kop"><div class="koprij"><h1>${groet} ${esc((g.naam||'').split(' ')[0])}</h1>${info('delen')}</div><p>Waar ga je mee aan de slag?</p></div>
  <div style="margin:0 16px 10px"><input class="veld" id="zoekAl" type="search" placeholder="🔍 Zoek in de hele app" autocomplete="off" style="width:100%"></div><div id="zoekAlR"></div>${vandaagBlok(vandaagRegels(),1)}<div class="deeltegels">${delen().map(d=>`<button class="deeltegel deel-${d}" ${d==='statiegeld'&&rvStatus()?.rood?'style="border-color:var(--rood)"':''} data-a="deel" data-v="${d}"><span class="deelic">${DELEN[d][0]}</span><span class="groei"><b>${DELEN[d][1]}</b><span class="sub">${esc(ondt[d]).replace(/\n/g,'<br>')}</span></span><span class="pijl">›</span></button>`).join('')}</div>
  <p class="sub" style="text-align:center;margin:6px 20px">Wisselen kan altijd met de knop bovenin.</p>`}
/* 11.76: Vandaag = wat er vandaag openstaat in alle delen (Bestellen/THT via het frame: __cba.vandaag) */
function vandaagRegels(){const R=[],d=delen(),add=(dl,ic,t,s,a,v)=>R.push({dl,ic,t,s,a,v});
  if(d.includes('brood')){const t=homeBasisTegels();for(const k of['lijst','derving','check','chat'])if(t[k]&&t[k].wl)add('brood',t[k].ic,t[k].l,t[k].s,t[k].a,t[k].v);
    if(mag('derving')&&new Date().getHours()>=16){const ap=afprijsLijst();if(ap.length)add('brood','🏷️','Afprijzen',`${ap.length} ${ap.length===1?'soort':'soorten'}, ± ${fmt(ap.reduce((t,x)=>t+x.n,0))} stuks`,'sub2','afprijs')}}
  for(const[m,dl]of[['','bestellen'],['tht','tht']]){if(!d.includes(dl))continue;let w=null;for(const k of[m,''])try{w=w||BA[k]?.querySelector('iframe')?.contentWindow?.__cba}catch(e){}
    const l=w&&w.vandaag?w.vandaag(dl):null;if(l)for(const x of l)if(!(dl==='bestellen'&&d.includes('tht')&&/THT/.test(x.t)))add(dl,x.ic,x.t,x.sub||'','deel',dl);else if(!w)add(dl,DELEN[dl][0],DELEN[dl][1],'Open dit deel om te zien wat er openstaat','deel',dl)}
  if(d.includes('statiegeld')&&rvStatus()?.rood)add('statiegeld','♻️','Statiegeld',rvTegelTekst(),'deel','statiegeld');
  if(d.includes('kantoor')&&betalenMag()){const n=tbAlle().filter(tbTeLaat).length;if(n)add('kantoor','💶','Te betalen',`${n} ${n===1?'factuur':'facturen'} te laat`,'sub2','tebetalen')}
  return R}
function vandaagBlok(R,kort){window.__vdg=R;const nm={brood:'Brood',bestellen:'Bestellen',tht:'THT',statiegeld:'Statiegeld',kantoor:'Kantoor'};
  if(!R.length)return`<div class="kaartje"><div class="naam">✓ Alles gedaan voor vandaag</div></div>`;
  const dicht=kort&&!vdgOpen();
  return`<div class="sectie">${kort?`<button class="karkop" data-a="vdgkop" style="width:100%;border:0;display:flex;flex-direction:row;justify-content:space-between;text-align:left;font:inherit;min-height:48px;cursor:pointer"><b>📋 Vandaag</b><span style="font-weight:600;white-space:nowrap">${R.length} ${R.length===1?'taak':'taken'} ${dicht?'▸':'▾'}</span></button>`:''}${dicht?'':R.map((x,i)=>`<button class="rij inv" data-a="vdg" data-v="${i}" style="width:100%;text-align:left;background:none;color:inherit;font:inherit;border:0;border-bottom:1px solid var(--lijn)"><span style="font-size:22px;width:30px;text-align:center">${x.ic}</span><div class="groei"><div class="naam">${esc(x.t)}</div><div class="sub">${esc(nm[x.dl]||'')}${x.s?' · '+esc(x.s):''}</div></div><span class="pijl">›</span></button>`).join('')}</div>`}
function vdgOpen(){try{return localStorage.getItem('broodkarren-vdgopen')===new Date().toDateString()}catch(e){return false}}
function vandaagHtml(){return`<div class="kop"><div class="koprij"><h1>📋 Vandaag</h1>${info('vandaag')}</div><p>Wat er vandaag nog openstaat, uit alle delen.</p></div>${vandaagBlok(vandaagRegels())}`}
/* 11.79: overal zoeken op de keuzepagina: schermen uit alle delen, broodsoorten, Bestellen-artikelen (frame), facturen (betalenMag) */
function zoekAlles(q){q=q.trim().toLowerCase();if(q.length<2)return[];const R=[],d=delen(),hit=t=>String(t||'').toLowerCase().includes(q),d0=deel;
  try{for(const dl of['kantoor','statiegeld','brood'].filter(x=>d.includes(x))){deel=dl;for(const x of Object.values(meerCatalogus()))if(hit(x.l)||hit(x.s)){const z=/^rv/.test(x.v)&&d.includes('statiegeld')?'statiegeld':(KANTOOR.has(x.v)||['tebetalen','vuretour','vtretour','dragers','klanten'].includes(x.v))&&d.includes('kantoor')?'kantoor':d.includes('brood')?'brood':dl;R.push({ic:x.ic,t:x.l,s:x.s||DELEN[z]?.[1]||'',dl:z,a:'sub2',v:x.v})}}}catch(e){}finally{deel=d0}
  const gz=new Set();const R2=R.filter(x=>!gz.has(x.v)&&gz.add(x.v));
  if(d.includes('brood'))for(const s of S.soorten)if(s.naam&&hit(s.naam))R2.push({ic:'🥐',t:s.naam,s:'Broodsoort',dl:'brood',a:'tab',v:'lijst'});
  if(d.includes('kantoor')&&betalenMag())for(const x of tbAlle())if(hit(x.lev)||hit(x.nr))R2.push({ic:'💶',t:`${x.lev||''} ${x.nr||''}`.trim(),s:tbIsBetaald(x)?'Factuur · betaald':'Factuur · open',dl:'kantoor',a:'sub2',v:'tebetalen'});
  if(d.includes('bestellen')){let w=null;try{w=BA['']?.querySelector('iframe')?.contentWindow?.__cba}catch(e){}if(w&&w.zoek)try{for(const x of w.zoek(q))R2.push({ic:'🛒',t:x.naam,s:x.s,dl:'bestellen',a:'ba',v:x.k})}catch(e){}}
  return R2.slice(0,40)}
function zoekRes(q){const R=zoekAlles(q);window.__vdg=R;return q.trim().length<2?'':R.length?`<div class="sectie">${R.map((x,i)=>`<button class="rij inv" data-a="vdg" data-v="${i}" style="width:100%;text-align:left;background:none;color:inherit;font:inherit;border:0;border-bottom:1px solid var(--lijn)"><span style="font-size:22px;width:30px;text-align:center">${x.ic}</span><div class="groei"><div class="naam">${esc(x.t)}</div><div class="sub">${esc(x.s)}</div></div><span class="pijl">›</span></button>`).join('')}</div>`:'<p class="leeg">Niets gevonden.</p>'}
document.addEventListener('input',e=>{if(e.target.id!=='zoekAl')return;const r=document.getElementById('zoekAlR');if(r)r.innerHTML=zoekRes(e.target.value)});
function bestellenHomeHtml(){return`<div class="kop"><div class="koprij"><h1>${deel==='tht'?'📅 THT-controle':'🛒 Bestellen'}</h1>${info('bestellen')}</div><p>Bestellen wordt geladen…</p></div>`}
function kantoorHomeHtml(){const s=sub;sub='kantoor';try{return meerHtml().replace(/^<button class="terug"[^>]*>[^<]*<\/button>/,'')}finally{sub=s}}
function deelActie(a,v){
  if(a==='deel'){const g=ik();if(!g||!delen().includes(v))return true;const cb=document.getElementById('deelOnthoud');L.deel={...(L.deel||{})};if(cb&&cb.checked)L.deel[g.id]=v;else delete L.deel[g.id];bewaarL();deel=v;tab='home';sub=null;terugL=[];render();return true}
  if(a==='deelkies'){deel='';sub=null;tab='home';render();return true}
  if(a==='bameld'){tab='meer';sub='push';render();return true}
  if(a==='bameldaan'){const f=pBa();if(f?.meldAan)f.meldAan().then(()=>{toast('Meldingen van Bestellen staan aan');render()}).catch(()=>toast('Aanzetten lukte niet'));return true}
  if(a==='batijd'){const f=pBa(),q=id=>document.getElementById(id)?.value;if(f?.meldTijd?.({uur:+q('btU')||3,bestel:q('btB')||'08:30',export:q('btE')||'10:00',inout:q('btI')||'11:00'}))toast('Tijden opgeslagen');return true}
  if(deel===''&&a==='sub'){const d=delen();deel=(L.deel||{})[L.sessie]||(d.includes('brood')?'brood':d[0]);tab='meer';sub=null;terugL=[]} // 10.76: Algemeen op de keuzepagina
  if(a==='terug'){let p;while((p=terugL.pop())&&p.tab===tab&&p.sub===sub);p=p||terugDoel();plekBewaar();tab=p.tab;sub=p.sub;render();plekTerug(false);return true}
  return drActie(a,v)}
/* ---------- 10.68 Bestellen: karren en planken tellen (S.dragers, gedeeld) en retourbonnen van Van Tol bekijken (uit de weekstaten, alleen beheerder) ---------- */
const DR=()=>isObj(S.dragers)&&Array.isArray(S.dragers.tel)?S.dragers:(S.dragers={tel:[]});
function vtWeken(){return Object.entries(isObj(S.vaste?.wk)?S.vaste.wk:{}).filter(([,w])=>isObj(w))}
function vtSaldo(){if(!betalenMag())return null;const l=vtWeken().filter(([,w])=>w.gd&&w.gd.d).sort((a,b)=>b[1].gd.d.localeCompare(a[1].gd.d))[0];if(!l)return null;
  const it=Object.entries(l[1].gd.items||{}),z=re=>{const e=it.find(([n])=>re.test(n));return e?+e[1]:null};return{d:l[1].gd.d,ws:l[0],k:z(/CONTAINER|KAR/i),pl:z(/PLANK/i)}}
function drHtml(){const s=vtSaldo(),T=DR().tel,oud=s?Math.round((new Date(iso())-new Date(s.d))/864e5):0;
  const rij=(k,nm,v)=>`<div class="kaartje"><h3 style="margin:0 0 8px">${nm}</h3><div class="drrij"><button class="knop rand" data-a="drmin" data-v="${k}" aria-label="Eén minder">−</button><input class="veld" id="dr-${k}" inputmode="numeric" placeholder="0" aria-label="Aantal ${nm.toLowerCase()}"><button class="knop rand" data-a="drplus" data-v="${k}" aria-label="Eén meer">+</button></div>
    <div class="sub" style="margin-top:6px">${v==null?(betalenMag()?'Saldo Van Tol nog niet bekend':'Het saldo van Van Tol ziet alleen de beheerder'):`Saldo Van Tol: <b>${v}</b>`}</div></div>`;
  return`<div class="kop"><div class="koprij"><h1>🛒 Karren tellen</h1>${info('dragers')}</div><p>Tel de karren en planken van Van Tol en tik Telling opslaan.</p></div>
  ${s?`<p class="sub" style="margin:0 20px 8px">Saldo Van Tol op ${esc(datumTekst(s.d))} (weekstaat ${esc(s.ws)})${oud>7?` · <span class="oranjetekst">${oud} dagen oud: tel het liefst op de dag dat de weekstaat binnenkomt</span>`:''}</p>`:''}
  ${rij('k','Karren',s?.k)}${rij('pl','Planken',s?.pl)}<div class="knoppen"><button class="knop" data-a="drsla">Telling opslaan</button></div>
  ${T.length?`<div class="sectie"><div class="karkop"><b>Eerdere tellingen</b></div>${T.slice(0,12).map(x=>`<div class="rij inv"><div class="groei"><div class="naam" style="font-size:15px">${esc(datumTekst(x.d))}</div><div class="sub">${x.k} karren${x.vk!=null&&betalenMag()?` (Van Tol ${x.vk})`:''} · ${x.pl} planken${x.vp!=null&&betalenMag()?` (Van Tol ${x.vp})`:''} · ${esc(x.wie||'')}</div></div></div>`).join('')}</div>`:''}`}
function drActie(a,v){
  if(a==='drplus'||a==='drmin'){const i=document.getElementById('dr-'+v);if(i)i.value=Math.max(0,(+i.value||0)+(a==='drplus'?1:-1));return true}
  if(a==='drsla'){const n=k=>{const x=document.getElementById('dr-'+k)?.value.replace(/\D/g,'');return x===''||x==null?null:+x},k=n('k'),pl=n('pl');if(k==null&&pl==null){toast('Vul eerst een aantal in');return true}
    const s=vtSaldo(),D=DR();D.tel.unshift({d:iso(),k:k??0,pl:pl??0,vk:s?.k??null,vp:s?.pl??null,wie:ik()?.naam||''});D.tel.splice(60);bewaar();render();
    toast(s&&s.k!=null&&k!=null&&s.k!==k?`Opgeslagen · karren ${Math.abs(s.k-k)} verschil met Van Tol`:'Telling opgeslagen');return true}
  return false}
