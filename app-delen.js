/* ---------- 10.67 Coop Winkelapp: keuzepagina en delen (Bestellen · Brood · Kantoor) ---------- */
let deel=null,deelVan=null;
const DELEN={bestellen:['🛒','Bestellen'],brood:['🥖','Brood'],kantoor:['🗂','Kantoor']};
const BA_URL='https://carloradici.github.io/Coop-Besteladvies/';
/* 10.73: deel Bestellen = Besteladvies zelf, in een frame van dezelfde site (eigen gegevens en database). Het frame blijft bestaan tussen schermen;
   andere persoon → nieuw frame (Besteladvies logt dan zelf uit). Besteladvies vraagt via postMessage om andere schermen van de Winkelapp. */
let baEl=null,baVoor=null,deelUrl=new URLSearchParams(location.search).get('deel');window.waWie=()=>L.sessie||null;window.waWinkel=()=>WK.id||null;
function baToon(aan){if(aan&&baEl&&baVoor!==L.sessie){baEl.remove();baEl=null}
  if(aan&&!baEl){baEl=document.createElement('div');baEl.id='baLaag';baEl.innerHTML='<iframe src="/Coop-Besteladvies/?inapp=1" title="Bestellen" allow="camera; publickey-credentials-get; clipboard-write"></iframe>';document.body.appendChild(baEl);baVoor=L.sessie}
  if(baEl)baEl.classList.toggle('uit',!aan)}
addEventListener('message',e=>{const f=baEl&&baEl.querySelector('iframe');if(!f||e.origin!==location.origin||e.source!==f.contentWindow||!isObj(e.data))return;const{wa,v}=e.data;
  if(wa==='deelkies'){deel='';tab='home';sub=null;terugL=[];render()}
  else if(wa==='sub'&&['dragers','vtretour'].includes(v)){terugL=[{tab:'home',sub:null}];tab='meer';sub=v;render()}
  else if(wa==='tab'&&['check','meer'].includes(v)){terugL=[];tab=v;sub=null;render()}});
/* alleen in Brood: deze onderdelen horen niet in Meer van Bestellen of Kantoor */
const BROOD_MEER=new Set(['afsluiten','materiaal','dervlijsten','ontdooi','pakbonnen','rapport','bestel','afwijkend','soorten','programmas','plu','nieuw','export']);
function delen(){if(!ik())return[];const d=[];if(isAdmin()||mag('besteladvies'))d.push('bestellen');d.push('brood');if(isAdmin())d.push('kantoor');return d}
function deelKies(){const g=ik();if(!g)return null;if(deelVan!==g.id){deelVan=g.id;deel=null}const d=delen();if(deelUrl&&d.includes(deelUrl)){deel=deelUrl;deelUrl=null;history.replaceState(null,'',location.pathname);tab='home';sub=null}
  if(deel==='')return null;if(deel&&d.includes(deel))return deel;if(d.length===1)return deel=d[0];
  const o=(L.deel||{})[g.id];return o&&d.includes(o)?deel=o:null}
function deelTabs(){const t={brood:[['home','Home'],['lijst','Klaarzetten'],...(mag('derving')?[['derving','Derving']]:[]),['check','Checklists'],['meer','Meer']],
  bestellen:[['home','Home'],['check','Checklists'],['meer','Meer']],kantoor:[['home','Kantoor'],...(urenMag()?[['uren','Uren']]:[]),['meer','Meer']]};return t[deel]||t.brood}
/* 10.70: acties die een (gesplitst) recht nodig hebben; bestelboek-acties behalve kijken/printen = bbaanpas */
const RECHT_ACTIE={aanpas:'aantal',snij:'aantal',extra:'aantal',ovenmodus:'oven',afbak:'oven',bijnieuw:'oven',bijklaar:'oven',bijweg:'oven',karweg:'karren',karkleur:'karren',karerbij:'karren',momentweg:'karren',momenterbij:'karren',versdag:'soorten',versuitzweg:'soorten',versuitznieuw:'soorten',leverdag:'bestellen',tel:'voorraad'};
const BB_KIJK=new Set(['bbpdf','bbdeel','bbfilter','bbgroep','bbsanopen','bbvb']);
/* 10.69: terugknop = vorige pagina (terugL), leeg na tikken in de balk */
let terugL=[];
function terugDoel(){const p=terugL[terugL.length-1];if(p&&!(p.tab===tab&&p.sub===sub))return p;return['dragers','vtretour'].includes(sub)?{tab:'home',sub:null}:KANTOOR.has(sub)&&isAdmin()?(deel==='kantoor'?{tab:'home',sub:null}:{tab:'meer',sub:'kantoor'}):{tab:'meer',sub:null}}
function terugKnop(){const p=terugDoel(),n=p.sub==='kantoor'?'Kantoor':p.sub?'Terug':p.tab==='home'?(deel==='kantoor'?'Kantoor':deel==='bestellen'?'Bestellen':'Home'):(deelTabs().find(x=>x[0]===p.tab)||[,'Terug'])[1];return`<button class="terug" data-a="terug">‹ ${n}</button>`}
function kiesHtml(){const g=ik(),u=new Date().getHours(),groet=u<12?'Goedemorgen':u<18?'Goedemiddag':'Goedenavond',{n,k}=homeKlaar(),o=betalenMag()?tbOpen().length:0;
  const sub={bestellen:'Besteladvies: advies, bestellen, tellen en acties',brood:n?(k===n?'✓ Alles klaargezet':`Nog ${n-k} klaar te zetten`):'Klaarzetten, derving en taken',kantoor:o?`${o} ${o===1?'factuur':'facturen'} te betalen`:'Facturen, uren, rooster en beheer'};
  return`<div class="kop"><div class="koprij"><h1>${groet} ${esc((g.naam||'').split(' ')[0])}</h1>${info('delen')}</div><p>Waar ga je mee aan de slag?</p></div>
  <div class="deeltegels">${delen().map(d=>`<button class="deeltegel deel-${d}" data-a="deel" data-v="${d}"><span class="deelic">${DELEN[d][0]}</span><span class="groei"><b>${DELEN[d][1]}</b><span class="sub">${esc(sub[d])}</span></span><span class="pijl">›</span></button>`).join('')}</div>
  <label class="deelonthoud"><input type="checkbox" id="deelOnthoud" ${(L.deel||{})[g.id]?'checked':''}> Onthoud mijn keuze op dit toestel</label>
  <p class="sub" style="text-align:center;margin:12px 20px">Wisselen kan altijd met de knop bovenin.</p>`}
function bestellenHomeHtml(){return`<div class="kop"><div class="koprij"><h1>🛒 Bestellen</h1>${info('bestellen')}</div><p>Bestellen, tellen en acties. De functies van Besteladvies komen hier stap voor stap bij.</p></div>
  <div class="sectie menu"><div class="rij"><a class="regel" href="${BA_URL}" target="_blank" rel="noopener"><div class="groei"><div class="naam">🧮 Besteladvies openen</div><div class="sub">Bestelboeken, advies, tellen, acties en retourbonnen</div></div><span class="pijl">›</span></a></div>
  <div class="rij"><button class="regel" data-a="sub" data-v="dragers"><div class="groei"><div class="naam">🛒 Karren tellen</div><div class="sub">${(()=>{const t=DR().tel[0];return t?`Laatst ${esc(datumTekst(t.d))}: ${t.k} karren · ${t.pl} planken`:'Karren en planken tellen en vergelijken met Van Tol'})()}</div></div><span class="pijl">›</span></button></div>
  ${betalenMag()?`<div class="rij"><button class="regel" data-a="sub" data-v="vtretour"><div class="groei"><div class="naam">🧾 Retourbonnen Van Tol</div><div class="sub">Scans, invullen, nakijken en claimen</div></div><span class="pijl">›</span></button></div>`:''}
  ${bbMag()?`<div class="rij"><button class="regel" data-a="sub" data-v="bestelboeken"><div class="groei"><div class="naam">📘 Bestelboeken</div><div class="sub">Eigen bestelboeken samenstellen en printen</div></div><span class="pijl">›</span></button></div>`:''}</div>`}
function kantoorHomeHtml(){const s=sub;sub='kantoor';try{return meerHtml().replace(/^<button class="terug"[^>]*>[^<]*<\/button>/,'')}finally{sub=s}}
function deelActie(a,v){
  if(a==='deel'){const g=ik();if(!g||!delen().includes(v))return true;const cb=document.getElementById('deelOnthoud');L.deel={...(L.deel||{})};if(cb&&cb.checked)L.deel[g.id]=v;else delete L.deel[g.id];bewaarL();deel=v;tab='home';sub=null;terugL=[];render();return true}
  if(a==='deelkies'){deel='';sub=null;tab='home';render();return true}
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
