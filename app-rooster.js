/* ================= 10.17 rooster ================= */
/* S.uren.rooster={id:{id,uid,d,van,tot,pauze,not}} — maps, samenvoegen veilig */
let rsWeek=null,rsStap=null;
const roosterAlle=()=>Object.values(isObj(S.uren?.rooster)?S.uren.rooster:{}).filter(r=>isObj(r)&&r.uid&&r.d&&r.van&&r.tot);
const roosterDag=(uid,d)=>roosterAlle().filter(r=>r.uid===uid&&r.d===d).sort((a,c)=>String(a.van).localeCompare(String(c.van)));
function rsEind(r){let a=urenTijdstip(r.d,r.van),b=urenTijdstip(r.d,r.tot);if(b<=a)b+=864e5;return b}
const rsDuur=r=>Math.max(0,rsEind(r)-urenTijdstip(r.d,r.van)-(+r.pauze||0)*60000);
const rsTekst=r=>`${r.van}–${r.tot}${+r.pauze?` (pauze ${r.pauze} min)`:''}`;
function rsVergelijk(r){const start=urenTijdstip(r.d,r.van),eind=rsEind(r),nu=Date.now(),kl=urenDiensten(r.uid).filter(x=>iso(new Date(x.in))===r.d).sort((a,c)=>a.in-c.in);
  if(!kl.length){if(nu<start)return{st:'gepland',t:''};if(nu<start+15*60000)return{st:'gepland',t:''};return{st:nu>eind?'weg':'laat',t:nu>eind?'niet gekomen':'nog niet ingeklokt'}}
  const p=[],te=Math.round((kl[0].in-start)/60000),laatst=kl[kl.length-1],gew=kl.reduce((t,x)=>t+urenNetto(x),0);
  if(te>5)p.push(`${te} min te laat`);
  if(laatst.uit){const vr=Math.round((eind-laatst.uit)/60000);if(vr>5)p.push(`${vr} min eerder weg`);else if(vr<-15)p.push(`${-vr} min langer`)}else p.push('nog ingeklokt');
  return{st:p.some(x=>/te laat|eerder/.test(x))?'afw':'ok',t:`${hhmm(kl[0].in)}–${laatst.uit?hhmm(laatst.uit):'nu'}${p.length?' · '+p.join(' · '):''}`,gew}}
const rsGepland=(uid,d)=>roosterDag(uid,d);
function rsExtra(van,tot){const uit=[];for(const p of urenMensen(true))for(const x of urenDiensten(p.uid)){const d=iso(new Date(x.in));if(d>=van&&d<=tot&&!roosterDag(p.uid,d).length)uit.push({p,x,d})}return uit}
function roosterHtml(){const w=rsWeek||maandag(iso()),dagen=[...Array(7)].map((_,i)=>plusDagen(w,i)),naam=uid=>urenNaam(uid),extra=rsExtra(w,plusDagen(w,6));
  let h=`<button class="terug" data-u="view" data-v="klok">‹ Uren</button><div class="kop"><div class="koprij"><div><h1>Rooster</h1><p>Plan de diensten. Na de dienst zie je wat er echt is geklokt.</p></div></div></div>
   <div class="datumrij"><button data-rs="week" data-v="-7">‹</button><div style="flex:1;text-align:center;font-weight:800">Week ${weeknr(w)}<div class="sub" style="font-weight:400">${esc(datumTekst(w))} – ${esc(datumTekst(plusDagen(w,6)))}</div></div><button data-rs="week" data-v="7">›</button></div>
   <div class="knoppen" style="justify-content:flex-start;gap:8px;flex-wrap:wrap;padding-top:0"><button class="knop rand klein" data-rs="kopie">${rsStap==='kopie'?'Zeker? Tik nogmaals':'Kopieer vorige week'}</button></div>`;
  for(const d of dagen){const l=roosterAlle().filter(r=>r.d===d).sort((a,c)=>String(a.van).localeCompare(String(c.van))||naam(a.uid).localeCompare(naam(c.uid),'nl')),ex=extra.filter(e=>e.d===d);
    h+=`<div class="sectie"><div class="karkop"><b>${esc(dagNaamLang(d))}</b>${d===iso()?' <span class="pil">vandaag</span>':''}<button class="knop rand klein" style="margin-left:auto" data-rs="nieuw" data-v="${d}">+ Dienst</button></div>
     ${l.map(r=>{const v=rsVergelijk(r);return`<button class="rij inv rsrij ${v.st}" data-rs="bewerk" data-v="${esc(r.id)}" style="width:100%;text-align:left"><div class="groei"><div class="naam" style="font-size:16px">${esc(naam(r.uid))} · ${esc(rsTekst(r))}</div>${v.t||r.not?`<div class="sub">${v.t?esc(v.t):''}${v.t&&r.not?' · ':''}${r.not?esc(r.not):''}</div>`:''}</div><span>${v.st==='ok'?'✓':v.st==='afw'?'⚠️':v.st==='weg'?'✕':''}</span></button>`}).join('')}
     ${ex.map(e=>`<div class="rij inv rsrij extra"><div class="groei"><div class="naam" style="font-size:16px">${esc(e.p.naam)} · ${hhmm(e.x.in)}–${e.x.uit?hhmm(e.x.uit):'nu'}</div><div class="sub">niet ingeroosterd · ${urenDuur(urenNetto(e.x))} gewerkt</div></div></div>`).join('')}
     ${!l.length&&!ex.length?'<p class="leeg" style="margin:8px 14px">Geen diensten.</p>':''}</div>`}
  const per={};for(const r of roosterAlle().filter(r=>r.d>=w&&r.d<=plusDagen(w,6))){(per[r.uid]=per[r.uid]||{g:0,w:0}).g+=rsDuur(r)}
  for(const p of urenMensen(true)){const l=urenIn(p.uid,w,plusDagen(w,6));if(l.length)(per[p.uid]=per[p.uid]||{g:0,w:0}).w=l.reduce((t,x)=>t+urenNetto(x),0)}
  const ids=Object.keys(per).sort((a,c)=>naam(a).localeCompare(naam(c),'nl'));
  if(ids.length)h+=`<div class="sectie"><div class="karkop"><b>Deze week: gepland en gewerkt</b></div>${ids.map(u=>{const x=per[u],vs=x.w-x.g;return`<div class="rij inv"><div class="groei"><div class="naam" style="font-size:16px">${esc(naam(u))}</div><div class="sub">gepland ${urenDuur(x.g)} · gewerkt ${urenDuur(x.w)}</div></div><b class="${Math.abs(vs)>15*60000?(vs<0?'oranjetekst':'groentekst'):''}">${vs>=0?'+':'−'}${urenDuur(Math.abs(vs))}</b></div>`}).join('')}</div>`;
  return h}
function rsFormulier(r,d){const n=!r;r=r||{d,van:'08:00',tot:'16:30',pauze:30};const mensen=urenMensen(false);
  toonSheet(`<div class="pkop"><button data-a="sluit">Annuleren</button><b>${n?'Dienst plannen':'Dienst'}</b><button data-rs="bewaar" data-v="${esc(r.id||'')}" style="font-weight:700">Bewaren</button></div><div class="pinhoud">
   <label>Medewerker</label><select class="veld" id="rsWie">${mensen.map(p=>`<option value="${esc(p.uid)}" ${p.uid===r.uid?'selected':''}>${esc(p.naam)}${p.extern?' (geen account)':''}</option>`).join('')}</select>
   <label>Datum</label><input class="veld" type="date" id="rsD" value="${esc(r.d)}" style="width:190px">
   <div class="minmax"><div><label>Van</label><input class="veld" type="time" id="rsVan" value="${esc(r.van)}"></div><div><label>Tot</label><input class="veld" type="time" id="rsTot" value="${esc(r.tot)}"></div></div>
   <label>Pauze (minuten)</label><input class="veld" id="rsP" inputmode="numeric" value="${+r.pauze||0}" style="width:110px">
   <label>Opmerking</label><input class="veld" id="rsNot" maxlength="120" value="${esc(r.not||'')}" placeholder="Bijv. kassa, vakken vullen">
   <div class="fout" id="fout"></div>
   ${n?'':`<div class="knoppen" style="justify-content:flex-start;padding:12px 0 0"><button class="knop rand rood klein" data-rs="weg" data-v="${esc(r.id)}">Dienst verwijderen</button></div>`}</div>`)}
function rsSchrijf(){const u=urenBasis();if(!isObj(u.rooster))u.rooster={};return u.rooster}
function roosterExportRijen(van,tot){const r=[['Medewerker','Datum','Dag','Gepland van','Gepland tot','Pauze gepland','Gepland (uren)','Geklokt in','Geklokt uit','Gewerkt','Verschil','Opmerking']];
  const l=roosterAlle().filter(x=>x.d>=van&&x.d<=tot).sort((a,c)=>a.d.localeCompare(c.d)||urenNaam(a.uid).localeCompare(urenNaam(c.uid),'nl'));
  for(const x of l){const kl=urenDiensten(x.uid).filter(y=>iso(new Date(y.in))===x.d).sort((a,c)=>a.in-c.in),gew=kl.reduce((t,y)=>t+urenNetto(y),0),v=rsVergelijk(x);
    r.push([urenNaam(x.uid),x.d,vanIso(x.d).toLocaleDateString('nl-NL',{weekday:'short'}),x.van,x.tot,+x.pauze||0,urenDuur(rsDuur(x)),kl[0]?hhmm(kl[0].in):'',kl.length&&kl[kl.length-1].uit?hhmm(kl[kl.length-1].uit):'',kl.length?urenDuur(gew):'',kl.length?(gew>=rsDuur(x)?'+':'−')+urenDuur(Math.abs(gew-rsDuur(x))):v.t,x.not||''])}
  for(const e of rsExtra(van,tot))if(e.x.uit)r.push([e.p.naam,e.d,vanIso(e.d).toLocaleDateString('nl-NL',{weekday:'short'}),'','','','',hhmm(e.x.in),hhmm(e.x.uit),urenDuur(urenNetto(e.x)),'niet ingeroosterd','']);
  return r}
function roosterHomeHtml(){const u=ik();if(!u)return'';const nu=Date.now(),l=roosterAlle().filter(r=>r.uid===u.id&&r.d>=iso()&&r.d<=plusDagen(iso(),6)&&rsEind(r)>nu).sort((a,c)=>a.d.localeCompare(c.d)||String(a.van).localeCompare(String(c.van))).slice(0,3);
  if(!l.length)return'';const dg=d=>d===iso()?'vandaag':d===plusDagen(iso(),1)?'morgen':vanIso(d).toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'short'});
  return`<div class="kaartje rshome" style="margin:10px 16px 0"><b>📅 Je diensten</b>${l.map(r=>`<div class="sub"><b>${esc(dg(r.d))}</b> ${esc(r.van)}–${esc(r.tot)}${r.not?' · '+esc(r.not):''}</div>`).join('')}</div>`}
document.addEventListener('click',e=>{const el=e.target.closest('[data-rs]');if(!el||el.tagName==='INPUT'||el.tagName==='SELECT')return;if(!isAdmin())return;L.laatsteActie=Date.now();const c=el.dataset.rs,v=el.dataset.v||'';
  try{switch(c){
  case'week':rsWeek=plusDagen(rsWeek||maandag(iso()),+v);rsStap=null;render();return;
  case'nieuw':rsFormulier(null,v);return;
  case'bewerk':{const r=rsSchrijf()[v];if(r)rsFormulier(r);return}
  case'bewaar':{const uid=document.getElementById('rsWie').value,d=document.getElementById('rsD').value,van=document.getElementById('rsVan').value,tot=document.getElementById('rsTot').value,p=parseInt(document.getElementById('rsP').value||'0',10),not=document.getElementById('rsNot').value.trim();
    const f=t=>{document.getElementById('fout').textContent=t};if(!uid)return f('Kies een medewerker.');if(!d)return f('Kies een datum.');if(!van||!tot)return f('Vul van en tot in.');if(!isFinite(p)||p<0)return f('Vul de pauze in minuten in (0 mag).');
    const id=v||urenId(),r={id,uid,d,van,tot,pauze:p,not:not.slice(0,120)};if(rsDuur(r)<=0)return f('De pauze is langer dan de dienst.');if(rsEind(r)-urenTijdstip(d,van)>16*3600e3)return f('Een dienst kan niet langer dan 16 uur zijn.');
    rsSchrijf()[id]=r;bewaar();sluit();rsWeek=maandag(d);render();toast(v?'Opgeslagen':'Dienst gepland');return}
  case'weg':{if(rsStap!=='weg:'+v){rsStap='weg:'+v;el.textContent='Zeker? Tik nogmaals';return}rsStap=null;delete rsSchrijf()[v];bewaar();sluit();render();toast('Verwijderd');return}
  case'kopie':{if(rsStap!=='kopie'){rsStap='kopie';render();setTimeout(()=>{if(rsStap==='kopie'){rsStap=null;render()}},5000);return}rsStap=null;const w=rsWeek||maandag(iso()),vw=plusDagen(w,-7),rs=rsSchrijf();let n=0;
    for(const r of roosterAlle().filter(r=>r.d>=vw&&r.d<=plusDagen(vw,6))){const d=plusDagen(r.d,7);if(roosterDag(r.uid,d).some(x=>x.van===r.van&&x.tot===r.tot))continue;const id=urenId();rs[id]={...r,id,d};n++}
    bewaar();render();toast(n?`${n} diensten gekopieerd`:'Niets te kopiëren');return}
  }}catch(z){meldFout(z,'Rooster')}});
/* ================= 10.17 checklists ================= */
/* S.checklists={lijsten:{id:{id,naam,tijd,taken:[{id,t}],volg}},dag:{iso:{lijstId:{taakId:{wie,t}}}}} */
let clKeuze=null,clDatum=null;
const CL_STANDAARD={open:{id:'open',naam:'Openen',tijd:'',volg:1,taken:[{id:'o1',t:'Alarm uit'},{id:'o2',t:'Verlichting aan'},{id:'o3',t:"Kassa's opstarten"},{id:'o4',t:'Wisselgeld klaarleggen'},{id:'o5',t:'Deuren open'}]},
  sluit:{id:'sluit',naam:'Sluiten',tijd:'',volg:2,taken:[{id:'s1',t:"Kassa's afsluiten"},{id:'s2',t:'Afval weg'},{id:'s3',t:'Verlichting uit'},{id:'s4',t:'Deuren op slot'},{id:'s5',t:'Alarm aan'}]}};
function clLijsten(alle){const l=isObj(S.checklists?.lijsten)&&Object.keys(S.checklists.lijsten).length?S.checklists.lijsten:CL_STANDAARD;return Object.values(l).filter(x=>isObj(x)&&!x.weg&&(alle||(x.deel||'brood')===(deel||'brood'))).sort((a,c)=>(a.volg||0)-(c.volg||0)||String(a.naam).localeCompare(String(c.naam)))}
const clAf=(d,lid)=>isObj(S.checklists?.dag?.[d]?.[lid])?S.checklists.dag[d][lid]:{};
function clStand(d,l){const af=clAf(d,l.id),t=(l.taken||[]).filter(x=>x&&x.id);return{n:t.filter(x=>af[x.id]).length,tot:t.length}}
function clHomeStatus(){const l=clLijsten();if(!l.length)return['Geen lijsten',false];const nu=new Date(),hm=String(nu.getHours()).padStart(2,'0')+':'+String(nu.getMinutes()).padStart(2,'0');let let_=false;
  const t=l.map(x=>{const s=clStand(iso(),x);if(x.tijd&&hm>=x.tijd&&s.n<s.tot)let_=true;return`${x.naam} ${s.n}/${s.tot}`}).join(' · ');return[t,let_]}
function checkHtml(){const l=clLijsten();if(!l.length)return`<div class="kop"><h1>Checklists</h1></div><p class="leeg">Nog geen checklists.</p>${isAdmin()?'<div class="knoppen"><button class="knop" data-cl="beheer">Lijsten maken</button></div>':''}`;
  if(!l.some(x=>x.id===clKeuze))clKeuze=l[0].id;const lijst=l.find(x=>x.id===clKeuze),d=clDatum||iso(),af=clAf(d,lijst.id),s=clStand(d,lijst);
  let h=`<div class="kop"><div class="koprij"><div><h1>Checklists</h1><p>Vink af wat gedaan is. Je naam en de tijd komen erbij.</p></div>${isAdmin()?'<button class="knop wit klein" data-cl="beheer">Aanpassen</button>':''}</div></div>
   ${l.length>1?`<div class="segment">${l.map(x=>{const t=clStand(d,x);return`<button data-cl="lijst" data-v="${esc(x.id)}" class="${x.id===lijst.id?'aan':''}">${esc(x.naam)} ${t.n}/${t.tot}</button>`}).join('')}</div>`:''}
   <div class="datumrij"><button data-cl="dag" data-v="${plusDagen(d,-1)}">‹</button><div style="flex:1;text-align:center;font-weight:800">${d===iso()?'Vandaag':esc(datumTekst(d))}<div class="sub" style="font-weight:400">${esc(dagNaamLang(d))}</div></div><button data-cl="dag" data-v="${plusDagen(d,1)}" ${d>=iso()?'disabled style="opacity:.3"':''}>›</button></div>
   <div class="kaartje"><div class="naam">${s.n===s.tot&&s.tot?'✓ Alles gedaan':`${s.n} van ${s.tot} gedaan`}</div>${lijst.tijd?`<div class="sub">Klaar om ${esc(lijst.tijd)}</div>`:''}</div>
   <div class="sectie">${(lijst.taken||[]).filter(x=>x&&x.id).map(t=>{const a=af[t.id];return`<button class="rij inv clrij ${a?'af':''}" data-cl="vink" data-v="${esc(t.id)}" style="width:100%;text-align:left"><span class="clvak">${a?'✓':''}</span><div class="groei"><div class="naam">${esc(t.t)}</div>${a?`<div class="sub">${esc(a.wie)} · ${tijdTekst(a.t)}</div>`:''}</div></button>`}).join('')}</div>`;
  if(isAdmin()){const dagen=[...Array(14)].map((_,i)=>plusDagen(iso(),-i));
    h+=`<div class="sectie"><div class="karkop"><b>Afgelopen 14 dagen</b></div>${dagen.map(x=>{const st=l.map(y=>({y,...clStand(x,y)}));const mis=st.some(z=>z.n<z.tot);
      return`<button class="rij inv" data-cl="dag" data-v="${x}" style="width:100%;text-align:left"><div class="groei"><div class="naam" style="font-size:15px">${esc(dagNaamLang(x))}</div><div class="sub">${st.map(z=>`${esc(z.y.naam)} <b class="${z.n<z.tot?'oranjetekst':'groentekst'}">${z.n}/${z.tot}</b>`).join(' · ')}</div></div><span>${mis?'⚠️':'✓'}</span></button>`}).join('')}</div>`}
  return h}
function clBeheerSheet(){const l=clLijsten(true).map(x=>kloon(x));
  toonSheet(`<div class="pkop"><button data-a="sluit">Annuleren</button><b>Checklists aanpassen</b><button data-cl="bewaar" style="font-weight:700">Bewaren</button></div><div class="pinhoud" id="clBeheer">
   ${l.map(clBlok).join('')}<div class="knoppen" id="clBij" style="justify-content:flex-start"><button class="knop rand" data-cl="lijstbij">+ Nieuwe lijst</button></div>
   <p class="hulp">Eén taak per regel. Met “Klaar om” krijg je een pushmelding als de lijst om die tijd nog niet af is (leeg = geen melding).</p></div>`)}
const clBlok=x=>`<div class="kaartje clblok" data-id="${esc(x.id||'')}" style="margin:0 0 12px"><h3 class="clkop">${esc(x.naam||'Nieuwe lijst')}</h3><label>Naam</label><input class="veld clnaam" maxlength="40" value="${esc(x.naam||'')}">
  <label>Klaar om</label><input class="veld cltijd" type="time" value="${esc(x.tijd||'')}" style="width:140px">
  ${delen().length>1?`<label>Deel</label><select class="veld cldeel">${Object.entries(DELEN).filter(([k])=>delen().includes(k)).map(([k,[,n]])=>`<option value="${k}" ${(x.id?x.deel||'brood':deel||'brood')===k?'selected':''}>${n}</option>`).join('')}</select>`:''}
  <label>Taken</label><textarea class="veld cltaken" rows="6">${esc((x.taken||[]).map(t=>t.t).join('\n'))}</textarea>
  <div class="knoppen" style="justify-content:flex-start;padding:6px 0 0"><button class="knop rand rood klein" data-cl="lijstweg">Lijst verwijderen</button></div></div>`;
document.addEventListener('click',e=>{const el=e.target.closest('[data-cl]');if(!el||el.tagName==='INPUT')return;const u=ik();if(!u)return;L.laatsteActie=Date.now();const c=el.dataset.cl,v=el.dataset.v||'';
  try{switch(c){
  case'lijst':clKeuze=v;render();return;
  case'dag':if(v>iso())return;clDatum=v===iso()?null:v;render();document.getElementById('scherm').scrollTop=0;return;
  case'vink':{const d=clDatum||iso();if(!isObj(S.checklists))S.checklists={};if(!isObj(S.checklists.dag))S.checklists.dag={};const D=S.checklists.dag;if(!isObj(D[d]))D[d]={};if(!isObj(D[d][clKeuze]))D[d][clKeuze]={};const m=D[d][clKeuze];
    if(m[v]){if(m[v].wie!==u.naam&&!isAdmin()){toast(`Afgevinkt door ${m[v].wie}`);return}delete m[v]}else m[v]={wie:u.naam,t:Date.now()};
    for(const k of Object.keys(D))if(k<plusDagen(iso(),-120))delete D[k];bewaar();render();
    {const l=clLijsten().find(x=>x.id===clKeuze);if(l){const s=clStand(d,l);if(m[v]&&s.n===s.tot)bevestig(`✓ ${l.naam}: alles gedaan`)}}return}
  case'beheer':if(isAdmin())clBeheerSheet();return;
  case'lijstbij':{const k=document.getElementById('clBij');if(!k)return;k.insertAdjacentHTML('beforebegin',clBlok({naam:'',taken:[]}));const n=k.previousElementSibling;n?.scrollIntoView({block:'start',behavior:'smooth'});setTimeout(()=>n?.querySelector('.clnaam')?.focus(),350);return}
  case'lijstweg':{const b=el.closest('.clblok');if(!b)return;if(el.dataset.z!=='1'){el.dataset.z='1';el.textContent='Zeker? Tik nogmaals';return}b.remove();return}
  case'bewaar':{if(!isAdmin())return;const oud=clLijsten(true),nieuw={};let i=0;
    for(const b of document.querySelectorAll('#clBeheer .clblok')){const naam=b.querySelector('.clnaam').value.trim();if(!naam)continue;const id=b.dataset.id||'l'+urenId(),o=oud.find(x=>x.id===id),tk=[];
      for(const t of b.querySelector('.cltaken').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,40)){const bestaand=(o?.taken||[]).find(x=>x.t===t&&!tk.some(y=>y.id===x.id));tk.push({id:bestaand?.id||'t'+urenId(),t:t.slice(0,80)})}
      nieuw[id]={id,naam:naam.slice(0,40),tijd:b.querySelector('.cltijd').value||'',volg:++i,taken:tk,deel:b.querySelector('.cldeel')?.value||o?.deel||deel||'brood'}}
    for(const o of oud)if(!nieuw[o.id])nieuw[o.id]={...o,weg:true};
    if(!isObj(S.checklists))S.checklists={};S.checklists.lijsten=nieuw;if(!Object.values(nieuw).some(x=>!x.weg))clKeuze=null;bewaar();sluit();render();toast('Opgeslagen');return}
  }}catch(z){meldFout(z,'Checklists')}});
/* ================= 10.17 derving in euro's ================= */
/* ================= 10.27 kassaverkoop uit Coop Besteladvies ================= */
function kaalPlu(p){return String(p??'').trim().replace(/^0+(?=\d)/,'')}
var KV=(()=>{try{const o=localStorage.getItem('bo-kassa');if(o){localStorage.setItem('broodkarren-kassa',o);localStorage.removeItem('bo-kassa')}return JSON.parse(localStorage.getItem('broodkarren-kassa')||'null')}catch(e){return null}})();
function kassaVan(d,s){const p=kaalPlu(s.plu);if(!p||!KV||!KV.dagen||!KV.dagen[d])return null;return KV.dagen[d][p]??0}
async function kassaHaal(forceer){if(!S||OEFEN||L.modus==='lokaal'||!WINKEL)return;if(!forceer&&KV&&Date.now()-KV.t<3*36e5)return;
  const plus=[...new Set(S.soorten.map(s=>kaalPlu(s.plu)).filter(Boolean))];if(!plus.length){if(forceer)throw new Error('Vul eerst de PLU in bij de soorten');return}
  try{let tk='';try{tk=(await db?.sessie?.())?.access_token||''}catch(e){}if(!tk)throw new Error('Toestel is niet gekoppeld');
    const r=await fetch(SUPA_URL+'/functions/v1/verkoop?winkel='+encodeURIComponent(WINKEL.id)+'&plu='+plus.join(','),{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+tk}});const d=await r.json().catch(()=>({fout:'Geen antwoord ('+r.status+')'}));if(r.status===503)throw new Error('Nog niet ingesteld in Supabase (VERKOOP_URL en VERKOOP_SLEUTEL)');if(!d.ok)throw new Error(d.fout||r.status);
    KV={t:Date.now(),dagen:d.dagen||{}};try{localStorage.setItem('broodkarren-kassa',JSON.stringify(KV))}catch(e){}if(!forceer&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))render();return KV}catch(e){if(forceer)throw e}}
setTimeout(()=>kassaHaal(),5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)kassaHaal()});
function kassaHtml(){const zonder=S.soorten.filter(s=>s.type!=='vers'&&s.naam.trim()&&!kaalPlu(s.plu));
  return`<div class="kop"><div class="koprij"><h1>Kassaverkoop</h1>${info('kassa')}</div><p>Haalt de kassaverkoop per PLU uit Coop Besteladvies. Het advies voor klaarzetten rekent daarmee.</p></div>
  <div class="kaartje"><b>✓ Loopt via de server</b><div class="sub">VERKOOP_URL en VERKOOP_SLEUTEL staan in Supabase, niet op de telefoons.</div>
  <button class="knop" data-kv="1" style="width:100%;margin-top:12px">Nu ophalen</button><div class="sub" id="kvSt" style="margin-top:8px">${KV?`✓ Opgehaald ${new Date(KV.t).toLocaleString('nl-NL',{weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})} · ${Object.keys(KV.dagen).length} ${Object.keys(KV.dagen).length===1?'dag':'dagen'}`:'Nog niet opgehaald'}</div></div>
  ${zonder.length?`<div class="kaartje waarschuw"><b>${zonder.length} ${zonder.length===1?'soort heeft':'soorten hebben'} nog geen PLU</b><div class="sub">${zonder.map(s=>esc(s.naam)).join(', ')}. Vul de PLU in bij Soorten, anders rekent het advies voor die soort met de derving.</div></div>`:''}${kassaControleHtml()}`}
document.addEventListener('click',async e=>{if(!e.target.closest('[data-kv]')||!isAdmin())return;const st=document.getElementById('kvSt');st.textContent='Bezig…';
  try{const d=await kassaHaal(true);if(!d){st.textContent=OEFEN?'Niet in de oefenmodus':'Werkt alleen op een gekoppeld toestel';return}toast(`✓ Kassaverkoop van ${Object.keys(d.dagen).length} ${Object.keys(d.dagen).length===1?'dag':'dagen'} opgehaald`);render()}catch(x){st.textContent='✗ '+x.message}});
function kassaControleHtml(){if(!KV||!KV.dagen)return'';const van=plusDagen(iso(),-28),rs=[];
  for(const s of S.soorten.filter(x=>x.type!=='vers'&&x.naam.trim()&&kaalPlu(x.plu))){let k=0,w=0,n=0;for(const d of Object.keys(KV.dagen)){if(d<van||d>=iso())continue;const g=S.historie[d]?.gezet?.[s.id],o=S.derving[d]?.[s.id];if(g==null||o==null)continue;k+=kassaVan(d,s)||0;w+=Math.max(0,g-o);n++}if(n)rs.push({s,k,w})}
  return rs.length?`<div class="sectie"><div class="karkop"><b>Kassa-controle · laatste 4 weken</b></div><div class="tabelwrap"><table class="tabel"><tr><th>Soort</th><th>Kassa</th><th>Gezet − over</th></tr>${rs.map(r=>`<tr><td>${esc(r.s.naam)}</td><td>${fmt(r.k)}</td><td class="${Math.abs(r.k-r.w)>Math.max(3,0.15*Math.max(r.k,r.w))?'hoog':''}">${fmt(r.w)}</td></tr>`).join('')}</table></div><p class="hulp" style="margin:8px 12px">Oranje = groot verschil: er is iets kapot gegaan, opgegeten of verkeerd gescand.</p></div>`:''}
function dervEuroHtml(){const metPrijs=heeft('euro')&&Object.keys(S.prijzen||{}).length>0,w0=maandag(iso()),weken=[...Array(12)].map((_,i)=>plusDagen(w0,-7*(11-i))),c=weken.map(w=>({w,...weekCijfers(w)}));
  const waarde=x=>metPrijs?x.eur:x.over,max=Math.max(1,...c.map(waarde)),W=340,H=150,bw=W/12;
  let h=`<div class="kop"><div class="koprij"><h1>Derving in ${metPrijs?'euro’s':'stuks'}</h1></div><p>De laatste 12 weken${metPrijs?', met de inkoopprijzen':''}. ${metPrijs?'':'Vul inkoopprijzen in (Beheer → Inkoopprijzen) om bedragen te zien.'}</p></div>
   <div class="kaartje"><svg viewBox="0 0 ${W} ${H+28}" width="100%" role="img" aria-label="Derving per week">${c.map((x,i)=>{const v=waarde(x),hh=Math.round(v/max*H),xx=i*bw+4;
     return`<rect x="${xx}" y="${H-hh}" width="${bw-8}" height="${Math.max(hh,v?2:0)}" rx="3" fill="${x.w===w0?'var(--oranjeLicht,#fbd9b0)':'var(--oranje)'}"><title>Week ${weeknr(x.w)}: ${metPrijs?euro2(v):fmt(v)+' stuks'}</title></rect><text x="${xx+(bw-8)/2}" y="${H+14}" text-anchor="middle" font-size="10" fill="currentColor">${weeknr(x.w)}</text>`}).join('')}
     <text x="0" y="${H+27}" font-size="9" fill="currentColor" opacity=".6">weeknummer · deze week is licht</text></svg>
    <div class="sub">Gemiddeld per week (laatste 4 hele weken): <b>${(()=>{const l=c.slice(7,11),g=l.reduce((t,x)=>t+waarde(x),0)/4;return metPrijs?euro2(g):fmt(Math.round(g))+' stuks'})()}</b></div></div>`;
  const per={};for(const x of c.slice(7,11))for(const r of x.rij){const p=per[r.s.id]=per[r.s.id]||{s:r.s,g:0,o:0,e:0};p.g+=r.g;p.o+=r.o;p.e+=r.e}
  const rs=Object.values(per).filter(p=>p.o>0).sort((a,b)=>(metPrijs?b.e-a.e:b.o-a.o));
  h+=`<div class="sectie"><div class="karkop"><b>Per soort · laatste 4 weken</b></div>${rs.length?`<div class="tabelwrap"><table class="tabel"><tr><th>Soort</th><th>Over</th><th>%</th>${metPrijs?'<th>€</th>':''}</tr>${rs.map(p=>{const pct=p.g?Math.round(p.o/p.g*100):null;return`<tr><td>${esc(p.s.naam)}</td><td>${fmt(p.o)}</td><td class="${pct>=15?'hoog':''}">${pct==null?'–':pct+'%'}</td>${metPrijs?`<td>${euro2(p.e)}</td>`:''}</tr>`}).join('')}</table></div>`:'<p class="leeg" style="margin:10px">Geen derving in deze periode.</p>'}</div>`;
  const adv=dervAdvies();
  h+=`<div class="sectie"><div class="karkop"><b>Advies opzet</b></div>${adv.length?adv.map((a,i)=>`<div class="rij inv" style="flex-wrap:wrap"><div class="groei"><div class="naam" style="font-size:16px">${esc(a.s.naam)} op ${esc(GROEP[a.g])}</div><div class="sub">nu ${a.nu} per dag → advies <b>${a.a.aantal}</b> · gem. ${fmt(Math.round(a.a.gemDer*10)/10)} over${metPrijs&&prijs(a.s.id)?` · scheelt ± ${euro2((a.nu-a.a.aantal)*prijs(a.s.id)*(a.g==='mv'?5:1))} per week`:''}</div></div><button class="knop klein" data-de="toepas" data-v="${i}">Toepassen</button></div>`).join(''):`<p class="leeg" style="margin:10px">${heeft('advies')?'Geen aanpassingen nodig.':'Advies zit niet in het pakket.'}</p>`}</div>`;
  const vers=(typeof bestelAdvies==='function'?bestelAdvies():[]).filter(x=>x.soort==='minder');
  if(vers.length)h+=`<div class="kaartje"><h3>Vers brood (bestellen bij de bakker)</h3>${vers.map(x=>`<div class="sub"><b>${esc(x.s.naam)}</b> op ${WDL[x.w]}: ${esc(x.advies)} <span class="hulp" style="margin:0">(${Math.round(x.pct)}% over)</span></div>`).join('')}</div>`;
  h+=kassaControleHtml();
  return h+`<p class="hulp" style="margin:12px 20px">Advies op basis van de laatste weken van dezelfde soort dag${KV?', met de kassaverkoop uit Besteladvies':''}. Toepassen past de planning aan voor alle dagen in die groep.</p>`}
let deAdv=[];
function dervAdvies(){deAdv=[];if(!heeft('advies'))return deAdv;const groepen={mv:['ma','di','wo','do','vr'],za:['za'],zo:['zo']};
  for(const s of S.soorten.filter(x=>x.type!=='vers'&&x.naam.trim()))for(const[g,pks]of Object.entries(groepen)){const a=advies(s,g);if(!a||a.op)continue;const nu=Math.max(...pks.map(pk=>dagTotaal(pk,s)));if(a.aantal<nu)deAdv.push({s,g,pks,nu,a})}
  return deAdv}
document.addEventListener('click',e=>{const el=e.target.closest('[data-de]');if(!el||!isAdmin())return;if(el.dataset.de==='toepas'){const a=deAdv[+el.dataset.v];if(!a)return;
  for(const pk of a.pks)if(dagTotaal(pk,a.s)>a.a.aantal)verdeelAdvies(pk,a.s,a.a.aantal);log(`Advies toegepast: ${a.s.naam} ${GROEP[a.g]} → ${a.a.aantal}`);bewaar();render();toast(`${a.s.naam}: ${a.a.aantal} per dag`)}});
(function(){const st=document.createElement('style');st.textContent=`.rsrij.afw{border-left:4px solid var(--oranje)}.rsrij.weg{border-left:4px solid var(--rood)}.rsrij.ok{border-left:4px solid var(--groen)}.rsrij.extra{opacity:.85;border-left:4px dashed var(--grijs)}
.clrij{display:flex;align-items:center;gap:12px;min-height:58px}.clvak{width:30px;height:30px;border:2px solid var(--oranje);border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff;flex:none}
.clrij.af .clvak{background:var(--oranje)}.clrij.af .naam{text-decoration:line-through;opacity:.7}#paneel .clblok textarea.veld{width:100%;box-sizing:border-box;min-height:140px;background:var(--kaart)!important;color:var(--tekst)!important;border:1px solid var(--lijn);border-radius:10px;padding:12px 14px;-webkit-appearance:none;appearance:none}.clkop{margin:0 0 4px}`;document.head.appendChild(st)})();
document.addEventListener('input',e=>{if(e.target.classList?.contains('clnaam')){const k=e.target.closest('.clblok')?.querySelector('.clkop');if(k)k.textContent=e.target.value.trim()||'Nieuwe lijst'}});


/* ================= 10.22 Home zelf indelen ================= */
/* eigen indeling: S.profielen[uid].home={tegels:[{k,g}]} · medewerkers: S.homeTeam={alle:{tegels},per:{uid:{tegels}},zelf:bool} */
let homeEdit=null,homeSleep=null;
const homeToonTekst=x=>x.t!=null?!!x.t:!(String(x.k).startsWith('m:')&&MEER_GROEP[x.k.slice(2)]==='beheer');
const HOME_IC={materiaal:'📦',plu:'🏷️',notities:'🗒️',dervlijsten:'📋',ontdooi:'❄️',pakbonnen:'📄',afsluiten:'🔒',instellingen:'⚙️',uitleg:'❓',bestelboeken:'📚',afwijkend:'📅',bestel:'🛒',rapport:'📈',nieuw:'✨',export:'📤',gedaan:'✔️',log:'📜',soorten:'🥐',programmas:'🔥',team:'👥',vraag:'❔'};
const HOME_BASIS=['lijst','plan','derving','uren','check','chat'];
function homeBasisTegels(){const t={};
  {const{n,k}=homeKlaar();t.lijst={k:'lijst',a:'tab',v:'lijst',ic:'🥖',l:'Klaarzetten',s:n?(k===n?'✓ Alles klaar':`nog ${n-k} te gaan`):'Niets klaar te zetten',wl:n&&k<n}}
  if(mag('invullen'))t.plan={k:'plan',a:'tab',v:'plan',ic:'📝',l:'Invullen',s:'Planning en bestellen'};
  if(mag('derving')){const od=S.soorten.filter(s=>s.type==='vers'&&s.naam.trim()&&gezetOverDatum(iso(),s)>0).length,klaar=!!S.historie[iso()];
    t.derving={k:'derving',a:'tab',v:'derving',ic:'🗑',l:'Derving',s:klaar?'✓ Lijst van vandaag opgeslagen':od?`${od} over datum vandaag`:'Derving invullen',wl:!klaar&&od>0}}
  if(urenMag()){const n=urenNu().length;t.uren={k:'uren',a:'tab',v:'uren',ic:'⏱',l:'Uren',s:n?`${n} aan het werk`:'Niemand ingeklokt'}}
  {const[st,wl]=clHomeStatus();t.check={k:'check',a:'tab',v:'check',ic:'✅',l:'Checklists',s:st,wl}}
  {const o=chatTotaal();t.chat={k:'chat',a:'sub2',v:'berichten',ic:'💬',l:'Chat',s:o?`${o} ongelezen`:'Team en beheerder',wl:o>0}}
  return t}
function meerCatalogus(){const s=sub,t=tab;try{sub=null;window.__meerItems=[];meerHtml()}catch(e){}finally{sub=s;tab=t}
  const uit={};for(const x of window.__meerItems||[]){const[k,tl,sb,,,act]=x;if(act&&act!=='sub')continue;if(k==='berichten')continue;
    const tekst=String(tl).replace(/<[^>]+>/g,'').trim(),m=tekst.match(/^(\p{Extended_Pictographic}[️‍\p{Extended_Pictographic}]*)\s*(.*)$/u);
    uit['m:'+k]={k:'m:'+k,a:'sub2',v:k,ic:m?m[1]:(HOME_IC[k]||'📁'),l:m?m[2]:tekst,s:String(sb||'').replace(/<[^>]+>/g,'')}}
  return uit}
function homeCatalogus(uid){const s=L.sessie;if(uid&&uid!==s)L.sessie=uid;try{return{...homeBasisTegels(),...meerCatalogus()}}finally{L.sessie=s}}
function homeTeamCatalogus(){const c={};for(const g of S.gebruikers.filter(x=>x.rol!=='admin'&&x.actief!==false))Object.assign(c,homeCatalogus(g.id));
  if(!Object.keys(c).length){const s=L.sessie;Object.assign(c,homeBasisTegels())}return c}
const homeStd=cat=>HOME_BASIS.filter(k=>cat[k]).map(k=>({k,g:0}));
const homeTeam=()=>isObj(S.homeTeam)?S.homeTeam:{};
function homeIndeling(cat){const u=ik(),eigen=prof().home?.tegels,t=homeTeam();
  let l=null;if(Array.isArray(eigen)&&(isAdmin()||t.zelf))l=eigen;else if(!isAdmin())l=t.per?.[u?.id]?.tegels||t.alle?.tegels||null;
  l=(l||homeStd(cat)).filter(x=>x&&cat[x.k]);return l.length?l:homeStd(cat)}
function homeTegelHtml(x,c,edit,i,n){const g=x.g?'groot':'';
  const tt=homeToonTekst(x);
  if(!edit)return`<button class="hometegel ${g} ${c.wl?'let':''}" data-a="${c.a}" data-v="${esc(c.v)}"><span class="hti">${c.ic}</span><b>${esc(c.l)}</b>${tt&&c.s?`<span class="hts">${esc(c.s)}</span>`:''}</button>`;
  return`<div class="hometegel bewerk ${g}" data-hk="${esc(x.k)}"><button class="heye ${tt?'':'uit'}" data-h="tekst" data-v="${i}" aria-label="${tt?'Tekst verbergen':'Tekst tonen'}">${tt?'👁':'🙈'}</button><span class="hti">${c.ic}</span><b>${esc(c.l)}</b><span class="hts">${tt?esc(c.s||''):'<i>tekst verborgen</i>'}</span>
   <div class="hedit"><button data-h="op" data-v="${i}" ${i===0?'disabled':''} aria-label="Naar voren">▲</button><button data-h="neer" data-v="${i}" ${i===n-1?'disabled':''} aria-label="Naar achteren">▼</button><button data-h="groot" data-v="${i}" aria-label="Groot of klein" class="${x.g?'aan':''}">↔</button><button data-h="weg" data-v="${i}" aria-label="Verbergen">✕</button></div></div>`}
function homeTegelsHtml(){const cat=homeCatalogus();
  if(homeEdit&&homeEdit.ctx==='eigen'){const l=homeEdit.lijst.filter(x=>cat[x.k]);
    return`<div class="homebalk"><b>Home indelen</b><span>Houd een tegel vast en sleep, of gebruik ▲▼. ↔ = groot/klein, 👁 = tekst aan/uit, ✕ = verbergen.</span><div class="knoppen" style="padding:6px 0 0;gap:6px;flex-wrap:wrap;justify-content:flex-start"><button class="knop klein" data-h="klaar">Klaar</button><button class="knop rand klein" data-h="erbij">＋ Tegel toevoegen</button><button class="knop rand klein" data-h="std">${homeEdit.std?'Zeker? Tik nogmaals':'Standaard herstellen'}</button></div></div>
     <div class="hometegels" id="homeTegels">${l.map((x,i)=>homeTegelHtml(x,cat[x.k],true,i,l.length)).join('')}</div>`}
  const l=homeIndeling(cat),magEdit=isAdmin()||homeTeam().zelf;
  return`<div class="hometegels">${l.map(x=>homeTegelHtml(x,cat[x.k],false)).join('')}</div>${magEdit?'<div class="knoppen" style="padding-top:0"><button class="knop rand klein" data-h="start">✏️ Home indelen</button></div>':''}`}
/* ---------- beheer: home voor medewerkers ---------- */
let htKeuze='alle';
function homeTeamHtml(){if(!isAdmin())return'';const t=homeTeam(),mw=S.gebruikers.filter(g=>g.rol!=='admin'&&g.actief!==false).sort((a,c)=>a.naam.localeCompare(c.naam,'nl'));
  if(htKeuze!=='alle'&&!mw.some(g=>g.id===htKeuze))htKeuze='alle';
  const cat=htKeuze==='alle'?homeTeamCatalogus():homeCatalogus(htKeuze),eigen=htKeuze!=='alle'&&t.per?.[htKeuze]?.tegels;
  const bron=htKeuze==='alle'?t.alle?.tegels:(eigen||t.alle?.tegels);
  if(!homeEdit||homeEdit.ctx!=='team:'+htKeuze)homeEdit={ctx:'team:'+htKeuze,lijst:kloon((bron||homeStd(cat)).filter(x=>cat[x.k]))};
  const l=homeEdit.lijst;
  return`<div class="kop"><div class="koprij"><h1>Home voor medewerkers</h1></div><p>Welke tegels medewerkers op Home zien, en in welke volgorde. Ze zien alleen wat ze mogen.</p></div>
   <div class="kaartje"><label>Voor wie</label><select class="veld" id="htWie"><option value="alle">Alle medewerkers</option>${mw.map(g=>`<option value="${esc(g.id)}" ${htKeuze===g.id?'selected':''}>${esc(g.naam)}${t.per?.[g.id]?' (eigen indeling)':''}</option>`).join('')}</select>
    ${htKeuze!=='alle'?`<div class="sub" style="margin-top:6px">${eigen?'Deze medewerker heeft een eigen indeling.':'Gebruikt nu de indeling voor alle medewerkers. Pas je hier iets aan, dan krijgt deze medewerker een eigen indeling.'}</div>`:''}
    <label class="schakel" style="margin:12px 0 0;color:var(--tekst);font-weight:700">Medewerkers mogen hun Home zelf aanpassen<input type="checkbox" id="htZelf" ${t.zelf?'checked':''}></label></div>
   <div class="homebalk"><span>Houd een tegel vast en sleep, of gebruik ▲▼. ↔ = groot/klein, 👁 = tekst aan/uit, ✕ = verbergen. Wijzigingen worden meteen bewaard.</span><div class="knoppen" style="padding:6px 0 0;gap:6px;flex-wrap:wrap;justify-content:flex-start"><button class="knop rand klein" data-h="erbij">＋ Tegel toevoegen</button><button class="knop rand klein" data-h="std">${homeEdit.std?'Zeker? Tik nogmaals':'Standaard herstellen'}</button>${eigen?`<button class="knop rand klein" data-h="perweg">Zelfde als alle medewerkers</button>`:''}</div></div>
   <div class="hometegels" id="homeTegels">${l.map((x,i)=>homeTegelHtml(x,cat[x.k],true,i,l.length)).join('')}</div>`}
/* ---------- opslaan ---------- */
function homeBewaar(){if(!homeEdit)return;const l=homeEdit.lijst.map(x=>({k:x.k,g:x.g?1:0,...(x.t!=null?{t:x.t?1:0}:{})}));
  if(homeEdit.ctx==='eigen'){const id=L.sessie;S.profielen[id]={...(S.profielen[id]||{}),home:homeEdit.reset?null:{tegels:l}}}
  else{if(!isAdmin())return;const wie=homeEdit.ctx.slice(5);if(!isObj(S.homeTeam))S.homeTeam={};
    if(wie==='alle')S.homeTeam.alle=homeEdit.reset?null:{tegels:l};else{if(!isObj(S.homeTeam.per))S.homeTeam.per={};S.homeTeam.per[wie]=homeEdit.reset?null:{tegels:l}}}
  homeEdit.reset=false;bewaar()}
const homeCtxCat=()=>homeEdit.ctx==='eigen'?homeCatalogus():homeEdit.ctx==='team:alle'?homeTeamCatalogus():homeCatalogus(homeEdit.ctx.slice(5));
document.addEventListener('click',e=>{const el=e.target.closest('[data-h]');if(!el||!ik())return;const c=el.dataset.h,i=+el.dataset.v;L.laatsteActie=Date.now();
  try{
  if(c==='start'){if(!(isAdmin()||homeTeam().zelf))return;const cat=homeCatalogus();homeEdit={ctx:'eigen',lijst:kloon(homeIndeling(cat))};render();return}
  if(!homeEdit)return;const l=homeEdit.lijst;
  if(c==='klaar'){homeEdit=null;render();toast('Home bewaard');return}
  if(c==='op'&&i>0){[l[i-1],l[i]]=[l[i],l[i-1]];homeBewaar();render();return}
  if(c==='neer'&&i<l.length-1){[l[i+1],l[i]]=[l[i],l[i+1]];homeBewaar();render();return}
  if(c==='groot'){l[i].g=l[i].g?0:1;homeBewaar();render();return}
  if(c==='tekst'){l[i].t=homeToonTekst(l[i])?0:1;homeBewaar();render();return}
  if(c==='weg'){l.splice(i,1);homeBewaar();render();return}
  if(c==='std'){if(!homeEdit.std){homeEdit.std=true;render();setTimeout(()=>{if(homeEdit?.std){homeEdit.std=false;render()}},5000);return}
    const cat=homeCtxCat();homeEdit.lijst=homeStd(cat);homeEdit.std=false;homeEdit.reset=true;homeBewaar();render();toast('Standaard hersteld');return}
  if(c==='perweg'){const wie=homeEdit.ctx.slice(5);if(S.homeTeam?.per)S.homeTeam.per[wie]=null;bewaar();homeEdit=null;render();toast('Gebruikt nu de indeling voor alle medewerkers');return}
  if(c==='erbij'){const cat=homeCtxCat(),wel=new Set(l.map(x=>x.k)),rest=Object.values(cat).filter(x=>!wel.has(x.k));
    toonSheet(`<div class="pkop"><span style="width:70px"></span><b>Tegel toevoegen</b><button data-a="sluit" style="font-weight:700">Klaar</button></div><div class="pinhoud">
     ${rest.length?rest.map(x=>`<button class="rij inv" style="width:100%;text-align:left" data-h="voegtoe" data-k="${esc(x.k)}"><span style="font-size:24px;margin-right:10px">${x.ic}</span><div class="groei"><div class="naam">${esc(x.l)}</div><div class="sub">${esc(x.s||'')}</div></div><span>＋</span></button>`).join(''):'<p class="leeg">Alle tegels staan er al op.</p>'}</div>`);return}
  if(c==='voegtoe'){const k=el.dataset.k;if(!l.some(x=>x.k===k))l.push({k,g:0});homeBewaar();el.remove();render();toast('Toegevoegd');return}
  }catch(z){meldFout(z,'Home indelen')}});
document.addEventListener('change',e=>{if(!isAdmin())return;
  if(e.target.id==='htWie'){htKeuze=e.target.value;homeEdit=null;render()}
  if(e.target.id==='htZelf'){if(!isObj(S.homeTeam))S.homeTeam={};S.homeTeam.zelf=e.target.checked;bewaar();render()}});
/* slepen: vasthouden en schuiven (werkt op de iPhone) */
document.addEventListener('pointerdown',e=>{const t=e.target.closest('#homeTegels .hometegel.bewerk');if(!t||e.target.closest('[data-h]')||!homeEdit)return;
  const k=t.dataset.hk,x0=e.clientX,y0=e.clientY;homeSleep={k,x0,y0,aan:false,tm:setTimeout(()=>{if(homeSleep){homeSleep.aan=true;t.classList.add('sleept');try{navigator.vibrate?.(15)}catch(z){}}},250)}});
document.addEventListener('pointermove',e=>{if(!homeSleep)return;if(!homeSleep.aan){if(Math.hypot(e.clientX-homeSleep.x0,e.clientY-homeSleep.y0)>10){clearTimeout(homeSleep.tm);homeSleep=null}return}
  e.preventDefault();const onder=document.elementFromPoint(e.clientX,e.clientY)?.closest('#homeTegels .hometegel.bewerk');if(!onder||onder.dataset.hk===homeSleep.k)return;
  const l=homeEdit.lijst,a=l.findIndex(x=>x.k===homeSleep.k),b=l.findIndex(x=>x.k===onder.dataset.hk);if(a<0||b<0)return;const[x]=l.splice(a,1);l.splice(b,0,x);
  const cat=homeCtxCat(),g=document.getElementById('homeTegels');if(g){g.innerHTML=l.filter(y=>cat[y.k]).map((y,i,arr)=>homeTegelHtml(y,cat[y.k],true,i,arr.length)).join('');g.querySelector(`[data-hk="${CSS.escape(homeSleep.k)}"]`)?.classList.add('sleept')}},{passive:false});
document.addEventListener('pointerup',()=>{if(!homeSleep)return;clearTimeout(homeSleep.tm);const was=homeSleep.aan;homeSleep=null;if(was){homeBewaar();render()}});
document.addEventListener('pointercancel',()=>{if(homeSleep){clearTimeout(homeSleep.tm);homeSleep=null;render()}});
(function(){const st=document.createElement('style');st.textContent=`.hometegel.groot{grid-column:span 2;min-height:96px}
.hometegel.bewerk{position:relative;touch-action:none;user-select:none;-webkit-user-select:none;border:2px dashed var(--oranje);animation:hwiebel .35s ease-in-out infinite alternate}
.hometegel.bewerk.sleept{opacity:.75;transform:scale(1.04);animation:none;box-shadow:0 8px 20px rgba(0,0,0,.25);z-index:2}
@keyframes hwiebel{from{transform:rotate(-.6deg)}to{transform:rotate(.6deg)}}
.hedit{display:flex;gap:4px;margin-top:auto;padding-top:8px;flex-wrap:nowrap}.hedit button.aan{background:var(--oranje);color:#fff;border-color:var(--oranje)}.hedit button{width:32px;min-width:32px;height:38px;padding:0;border-radius:10px;border:1px solid var(--lijn);background:var(--achter);color:var(--tekst);font-size:16px}.hedit button:disabled{opacity:.3}
.heye{position:absolute;top:8px;right:8px;width:38px;height:38px;border-radius:10px;border:1px solid var(--lijn);background:var(--achter);font-size:18px;padding:0}.heye.uit{opacity:.7}
.homebalk{margin:6px 16px 4px;font-size:15px;color:var(--grijs)}.homebalk b{display:block;color:var(--tekst);font-size:17px}
@media (prefers-reduced-motion:reduce){.hometegel.bewerk{animation:none}}`;document.head.appendChild(st)})();

/* ================= 10.24 per soort melding aan/uit ================= */
const PUSH_B=[['rvm-bak','♻️ Statiegeld-automaat: bak (bijna) vol'],['rvm-rapport','♻️ Statiegeld: dagrapport 22:00 en weekrapport maandag'],['rvm-slim','♻️ Statiegeld: open saldo en lang stil (op proef)'],['rvm-storing','♻️ Statiegeld-automaat: storing en offline'],['mat-bijna','📦 Materiaal bijna op'],['mat-op','📦 Materiaal op!'],['chat-prive','💬 Chat: privéberichten van medewerkers'],['chat-team','👥 Chat: teamchat'],['chat-her','⏰ Melding staat nog open (herinnering)'],['levering','🥖 Levering nog niet ingevuld'],['week','📊 Weekoverzicht op maandag'],['tb-voor','💶 Factuur vervalt binnenkort'],['tb-dag','💶 Factuur vervalt vandaag'],['tb-week','💶 Deze week te betalen (maandag)'],['uit-bh','⏱ Medewerker nog ingeklokt'],['checklist','✅ Checklist niet op tijd af']];
const PUSH_M=[['rvm-bak','♻️ Statiegeld: bak (bijna) vol'],['rvm-storing','♻️ Statiegeld: storing en offline'],['levering','🥖 Levering nog niet ingevuld'],['chat-beheer','💬 Berichten van de beheerder'],['chat-team','👥 Teamchat'],['chat-med','📢 Mededelingen'],['uitklok','⏰ Vergeten uit te klokken']];
function pushSoortenHtml(){const uit=isObj(S.push?.uit)?S.push.uit:{};
  return`<div class="kaartje"><h3>Welke meldingen</h3><div class="sub">Zet uit wat je niet op je telefoon wilt krijgen.</div>${PUSH_B.map(([k,l])=>`<label class="schakel" style="margin:10px 0 0;color:var(--tekst);font-weight:400">${l}<input type="checkbox" data-pushsoort="${k}" ${uit[k]?'':'checked'}></label>`).join('')}</div>`}
function pushSoortenMHtml(){const uit=isObj(prof().pushUit)?prof().pushUit:{},l=PUSH_M.filter(([k])=>!k.startsWith('rvm')||mag('rvm')).filter(([k])=>k!=='levering'||mag('vinken')).filter(([k])=>k!=='uitklok'||urenMag()||roosterAlle().some(r=>r.uid===L.sessie));
  return`<details class="kaartje"><summary><b>Welke meldingen</b></summary><div class="sub" style="margin-top:6px">Werkt als pushmeldingen op deze telefoon aan staan.</div>${l.map(([k,t])=>`<label class="schakel" style="margin:10px 0 0;color:var(--tekst);font-weight:400">${t}<input type="checkbox" data-pushsoortm="${k}" ${uit[k]?'':'checked'}></label>`).join('')}</details>`}
document.addEventListener('change',e=>{const d=e.target.dataset||{};
  if(d.pushsoort&&isAdmin()){if(!isObj(S.push))S.push={};if(!isObj(S.push.uit))S.push.uit={};if(e.target.checked)delete S.push.uit[d.pushsoort];else S.push.uit[d.pushsoort]=true;bewaar();toast(e.target.checked?'Melding aan':'Melding uit')}
  if(d.pushsoortm){const id=L.sessie;if(!id)return;const u={...(isObj(prof().pushUit)?prof().pushUit:{})};if(e.target.checked)delete u[d.pushsoortm];else u[d.pushsoortm]=true;S.profielen[id]={...(S.profielen[id]||{}),pushUit:u};bewaar();toast(e.target.checked?'Melding aan':'Melding uit')}});


/* 10.96: statiegeld-automaat (Popitin/ThingsBoard) via Edge Function rvm: alleen lezen, sleutel TB_SLEUTEL op de server */
let RV={vk:null,lijst:null,id:null,laatste:null,fout:'',graf:null,per:'7',som:'SUM',reeks:null,bezig:0};
async function rvHaal(o){let tk='';try{tk=(await db?.sessie?.())?.access_token||''}catch(e){}if(!tk||!WINKEL||OEFEN)throw new Error('Werkt alleen op een gekoppeld toestel');
  const r=await fetch(SUPA_URL+'/functions/v1/rvm?'+new URLSearchParams({winkel:WINKEL.id,...o}),{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+tk}});const d=await r.json().catch(()=>({fout:'Geen antwoord ('+r.status+')'}));
  if(r.status===503)throw new Error('Nog niet ingesteld: zet TB_SLEUTEL in Supabase');if(!d.ok)throw new Error(d.fout||r.status);return d}
/* 10.106: één verzoek voor het scherm, laatst bekende cijfers meteen tonen, elke 30 s live bijwerken zolang het scherm open is */
/* 10.127: per = '7' (7 dagen) of het aantal dagen terug (0 = vandaag, max 30) */
function rvPer(){const p=RV.pl?.per||'0',d0=new Date();d0.setHours(0,0,0,0);if(p==='7')return{van:d0.getTime()-6*864e5,tot:Date.now()};const n=Math.min(30,Math.max(0,+p||0)),v=new Date(d0);v.setDate(v.getDate()-n);const e=new Date(v);e.setDate(e.getDate()+1);return{van:v.getTime(),tot:n?e.getTime():Date.now()}}
function rvPlZet(x){if(!x){RV.pl=null;return}const per=RV.pl?.per||'0';RV.pl={...x,per,evL:(x.evL||[]).sort((a,b)=>b.ts-a.ts),fltL:(x.fltL||[]).sort((a,b)=>b.ts-a.ts),extra:[]};RV.plT=Date.now()}
function rvBewaar(){try{localStorage.setItem('broodkarren-rvm',JSON.stringify({lijst:RV.lijst,id:RV.id,laatste:RV.laatste,pl:RV.pl,ap:RV.ap,vul:RV.vul,ov:RV.ov,ovT:RV.ovT}))}catch(e){}}
function rvUitCache(){try{const c=JSON.parse(localStorage.getItem('broodkarren-rvm')||'null');if(c&&!RV.lijst)Object.assign(RV,c,{oud:1})}catch(e){}}
/* 10.108: echt live via websocket (functie rvm-live ↔ Popitin); lukt dat niet: elke 5 s verversen */
let rvTik=null,rvWs=null,rvWsMis=0;const rvOpen=()=>sub==='rvm'||deel==='statiegeld'&&(tab==='home'||tab==='gegevens')&&!sub,rvDeelT=()=>sub==='rvm'?'alles':tab==='gegevens'?'g':'l';
function rvLive(){if(rvTik||rvWs||!rvOpen())return;if(rvWsMis<2&&WINKEL&&!OEFEN)rvWsStart();else rvPoll()}
function rvPlTeken(){const el=document.getElementById('rvPlBox');if(el&&!RV.graf)el.outerHTML=rvPlHtml()}
function rvPoll(){if(rvTik)return;rvTik=setInterval(async()=>{if(!rvOpen()||!RV.pl){clearInterval(rvTik);rvTik=null;return}if(document.hidden||RV.bezig)return;
  try{const x=await rvHaal({doe:'scherm',alleen:'pl',...rvPer()});RV.ap=x.ap;rvPlZet(x.pl);rvBewaar();rvPlTeken()}catch(e){}},5e3)}
async function rvWsStart(){let tk='';try{tk=(await db?.sessie?.())?.access_token||''}catch(e){}if(!tk){rvWsMis=9;return rvPoll()}
  let ok=0,ws;try{ws=rvWs=new WebSocket(SUPA_URL.replace(/^http/,'ws')+'/functions/v1/rvm-live?apikey='+encodeURIComponent(SUPA_KEY))}catch(e){rvWs=null;rvWsMis=9;return rvPoll()}
  ws.onopen=()=>ws.send(JSON.stringify({tk,winkel:WINKEL.id}));
  ws.onmessage=e=>{if(!rvOpen())return ws.close();let d;try{d=JSON.parse(e.data)}catch(x){return}if(d.fout){if(d.fout!=='dicht')rvWsMis=9;return}
    const P=RV.pl;if(!d.live||!P)return;ok=1;RV.live=1;
    for(const[k,a]of Object.entries(d.live)){if(k===P.ev||k===P.flt){if(P.per!=='0'&&P.per!=='7')continue;const L=k===P.ev?P.evL:P.fltL;for(const x of a)if(!L.some(y=>y.ts===x.ts))L.unshift(x)}else P.live[k]=a}
    RV.plT=Date.now();rvBewaar();rvPlTeken()};
  ws.onclose=()=>{rvWs=null;RV.live=0;if(!ok)rvWsMis++;if(rvOpen())setTimeout(rvLive,ok?1e3:0);else rvPlTeken()}}
async function rvLaad(st){RV.bezig=1;RV.fout='';render();try{
  if(st==='lijst'){const x=await rvHaal({doe:'scherm',...rvPer()});RV.ap=x.ap;if(x.vul?.length)RV.vul=x.vul;RV.lijst=x.apparaten||[];if(!RV.lijst.some(d=>d.id===RV.id))RV.id=x.asset||RV.lijst[0]?.id||null;rvPlZet(x.pl);
    if(RV.id===x.asset&&x.assetLaatste){RV.laatste=x.assetLaatste;RV.attr=0;RV.bezig=0;rvBewaar();render();if(!RV.ov||Date.now()-(RV.ovT||0)>9e5){await rvOv().catch(()=>{});RV.ovT=Date.now();rvBewaar()}return render()}}
  if(st==='verken'){RV.vk=await rvHaal({doe:'verken'});RV.bezig=0;return render()}
  if(st==='pl'){const x=await rvHaal({doe:'scherm',alleen:'pl',...rvPer()});RV.ap=x.ap;rvPlZet(x.pl);RV.bezig=0;return render()}
  if(RV.id&&st!=='graf'){const x=await rvHaal({doe:'laatste',id:RV.id});RV.laatste=x.waarden||{};RV.attr=!!x.attr;RV.ov=null;if(Object.keys(RV.laatste).some(k=>RV_N[k]))await rvOv()}
  if(st==='graf'&&RV.graf){const d0=new Date();d0.setHours(0,0,0,0);const iv=RV.per==='1'?36e5:864e5,van=d0.getTime()-(RV.per==='1'?0:(+RV.per-1)*864e5),h=(k,g)=>rvHaal({doe:'historie',id:RV.id,keys:k,van,tot:Date.now(),agg:g,interval:iv,limit:1000}).then(x=>(x.reeks||{})[k]||[]);
    /* 10.131: soort bepaalt de berekening: % = gemiddelde, aantal = teller (verschil) of per keer (som), zelf herkend; 10.132: bij Uitbetaald ook de ingeleverde waarde (verschil per dag) */
    const serie=async k=>{if(rvGrafSoort(k)==='pct')return(await h(k,'AVG')).map(x=>({ts:+x.ts,value:+x.value||0}));
      const[a,b,c]=await Promise.all([h(k,'MIN'),h(k,'MAX'),h(k,'SUM')]);return rvTelR(a,b,c)};
    const kc=/kpi_paid_cents$/.test(RV.graf)?RV.graf.replace(/kpi_paid_cents$/,'kpi_credited_cents'):null;
    const[r1,r2]=await Promise.all([serie(RV.graf),kc&&(RV.laatste||{})[kc]?serie(kc):null]);RV.reeks=r1.sort((a,b)=>a.ts-b.ts);RV.reeks2=r2;RV.iv=iv;RV.van=van;setTimeout(()=>document.getElementById('rvGraf')?.scrollIntoView({behavior:'smooth',block:'start'}),60)}
}catch(e){RV.fout=e.message||String(e)}RV.bezig=0;render()}
/* 10.131: teller (oplopend → verschil) of per periode (som), zelf herkend uit MIN/MAX/SUM per blok */
function rvTelR(a,b,c){const M=new Map(a.map(x=>[+x.ts,+x.value])),Z=new Map(c.map(x=>[+x.ts,+x.value])),B=b.map(x=>[+x.ts,+x.value]).sort((p,q)=>p[0]-q[0]);let p=0,g=0;
      for(let i=1;i<B.length;i++){p++;if((M.get(B[i][0])??B[i][1])>=B[i-1][1]-1e-9&&B[i][1]>=B[i-1][1])g++}const tel=p>=2&&g/p>=.8;let vo=null;
  return B.map(([t,mx])=>{let v=tel?(vo!=null?mx-vo:mx-(M.get(t)??mx)):(Z.get(t)||0);if(v<0)v=mx;vo=mx;return{ts:t,value:+v||0}})}
/* 10.138: tellers = totaal van vandaag (zelfde rekensom als de grafiek Vandaag), max 1× per 5 min opgehaald */
async function rvVd(){const ks=Object.keys(RV.laatste||{}).filter(k=>/kpi_/.test(k)),id=RV.id;if(!ks.length||RV.vdBezig||(RV.vd?.id===id&&Date.now()-RV.vd.t<3e5))return;RV.vdBezig=1;
  try{const d0=new Date();d0.setHours(0,0,0,0);const h=g=>rvHaal({doe:'historie',id,keys:ks.join(','),van:d0.getTime(),tot:Date.now(),agg:g,interval:36e5,limit:1000}).then(x=>x.reeks||{});
   const[A,B,C]=await Promise.all([h('MIN'),h('MAX'),h('SUM')]),d={};for(const k of ks)d[k]=rvTelR(A[k]||[],B[k]||[],C[k]||[]).reduce((t,x)=>t+x.value,0);RV.vd={t:Date.now(),id,d};render()}catch(e){RV.vd={t:Date.now(),id,d:{}}}RV.vdBezig=0}
/* 10.100: overzicht van de KPI's van de winkel-asset; per KPI zelf herkennen of het een oplopende teller is (dan verschil per dag) of een getal per periode (dan optellen) */
const RV_N={kpi_processed_count:['Ingeleverd (totaal)'],kpi_small_count:['Klein (flesjes)'],kpi_large_count:['Groot (flessen)'],kpi_can_count:['Blikjes'],kpi_rejected:['Geweigerd'],kpi_paid_cents:['Uitbetaald','€'],kpi_credited_cents:['Ingeleverde waarde','€'],kpi_donated_cents:['Gedoneerd','€'],kpi_successful_sessions:['Gelukte sessies'],kpi_failed_attempts:['Mislukte pogingen'],kpi_failures:['Storingen'],kpi_down_min:['Buiten gebruik','min'],kpi_down_bin_min:['Stil door volle bak','min'],kpi_hours:['Uren in bedrijf']};
async function rvOv(){const ks=Object.keys(RV_N).filter(k=>k in RV.laatste),d0=new Date();d0.setHours(0,0,0,0);const van=d0.getTime()-60*864e5,N=61,dag={},tel={};
  const h=(g,b)=>rvHaal({doe:'historie',id:RV.id,keys:b.join(','),van,tot:Date.now(),agg:g,interval:864e5,limit:1000}).then(x=>x.reeks||{});
  const B=[ks.slice(0,5),ks.slice(5,10),ks.slice(10)].filter(b=>b.length),R={};for(const g of['MIN','MAX','SUM'])R[g]=Object.assign({},...await Promise.all(B.map(b=>h(g,b))));
  const rij=(g,k)=>{const a=Array(N).fill(null);for(const x of R[g][k]||[]){const i=Math.floor((+x.ts-van)/864e5);if(i>=0&&i<N)a[i]=+x.value}return a};
  for(const k of ks){const mn=rij('MIN',k),mx=rij('MAX',k),sm=rij('SUM',k);let p=0,g=0,vor=null;
    for(let i=0;i<N;i++){if(mx[i]==null)continue;if(vor!=null){p++;if(mn[i]>=mx[vor]-1e-9&&mx[i]>=mx[vor])g++}vor=i}
    const t=tel[k]=p>=2&&g/p>=.8;let laatst=null;dag[k]=Array(N).fill(0);
    for(let i=0;i<N;i++){if(t){if(mx[i]==null)continue;let v=laatst!=null?mx[i]-laatst:mx[i]-mn[i];if(v<0)v=mx[i];dag[k][i]=v;laatst=mx[i]}else dag[k][i]=sm[i]||0}}
  RV.ov={ks,dag,tel,van}}
function rvOvHtml(){const o=RV.ov,p=RV.ovp||'1',n=+p,N=o.dag[o.ks[0]]?.length||31,w=(k,a=0)=>o.dag[k].slice(Math.max(0,N-n-a),N-a).reduce((t,x)=>t+x,0),vg=k=>{if(N<2*n+1&&n>1)return'';const a=w(k),b=w(k,n);if(!a&&!b)return'';const pc=b?Math.round((a-b)/b*100):null;return`<div class="sub">${a>b?'▲':a<b?'▼':'='} ${pc==null?'':Math.abs(pc)+'% · '}${n===1?'gisteren':'vorige '+n+' dgn'} ${f(k,b)}</div>`},f=(k,v)=>{const e=RV_N[k][1];return e==='€'?'€ '+(v/100).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2}):(Math.round(v*10)/10).toLocaleString('nl-NL')+(e?' '+e:'')};
  const g=o.dag.kpi_processed_count?.slice(-30),mx=g?Math.max(1,...g):1,lab=i=>{const d=new Date(o.van+(N-30+i)*864e5+432e5);return d.getDate()+'/'+(d.getMonth()+1)};
  return`<div class="sectie"><div class="karkop"><b>📈 Overzicht</b></div>${`<div class="chips" style="margin:8px 0">${[['1','Vandaag'],['7','7 dagen'],['30','30 dagen']].map(([k,t])=>`<button class="chip ${p===k?'aan':''}" data-a="rvm" data-v="ovp:${k}">${t}</button>`).join('')}</div>`}
  <div class="rvtegels">${o.ks.map(k=>`<div class="rvtegel"><div class="sub">${esc(RV_N[k][0])}</div><b>${f(k,w(k))}</b>${vg(k)}</div>`).join('')}</div>
  ${g?`<div class="sub" style="margin-top:10px">Ingeleverd per dag (30 dagen)</div><div class="rvgraf">${g.map((v,i)=>`<div class="rvb"><b></b><span style="height:${v/mx*100}%"></span><i>${i%5===3?lab(i):''}</i></div>`).join('')}</div>`:''}
  <p class="sub">Herkend als oplopende teller: ${o.ks.filter(k=>o.tel[k]).map(k=>esc(RV_N[k][0])).join(', ')||'geen'}. De rest is opgeteld per dag.</p></div>`}
/* 10.114: vandaag in het kort (uit de KPI's van de winkel); beschikbaarheid = minuten sinds 0:00 min minuten buiten gebruik */
function rvKortHtml(){const o=RV.ov;if(!o)return'';const d=k=>{const a=o.dag[k];return a?a[a.length-1]:null},e=c=>'€ '+(c/100).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
  const d0=new Date();d0.setHours(0,0,0,0);const m=(Date.now()-d0)/6e4,dn=d('kpi_down_min'),pr=d('kpi_processed_count'),rj=d('kpi_rejected');
  const t=[['♻️ Ingeleverd',pr!=null?Math.round(pr)+' st':null],['💶 Uitbetaald',d('kpi_paid_cents')!=null?e(d('kpi_paid_cents')):null],['❤️ Gedoneerd',d('kpi_donated_cents')!=null?e(d('kpi_donated_cents')):null],
    ['✅ Beschikbaar',dn!=null?Math.max(0,Math.round((m-dn)/m*100))+' %':null,dn>15],['🚫 Geweigerd',rj!=null&&pr!=null&&pr+rj?Math.round(rj/(pr+rj)*100)+' %':null,rj/(pr+rj)>.15]].filter(x=>x[1]!=null);
  return t.length?`<div class="sectie"><div class="karkop"><b>📅 Vandaag in het kort</b></div><div class="rvtegels" style="margin-top:8px">${t.map(([a,b,al])=>`<div class="rvtegel" ${al?'style="border-color:var(--rood)"':''}><div class="sub">${a}</div><b>${b}</b></div>`).join('')}</div></div>`:''}
/* 10.121: transacties per klant: inworpen tot en met de uitbetaling = één klant; tik = losse inworpen (RV.kOpen) */
function rvKlantHtml(ev,t,eu){if(!ev.length)return'<p class="sub">Geen transacties in deze periode.</p>';const G=[];let cur=[];
  for(const g of [...ev].reverse()){if(/^(Blik|Kleine PET|Grote PET)$/.test(g.soort))cur.push(g);else if(/^(Uitbetaald|Gedoneerd|Betaling )/.test(g.soort)){G.push({p:g,i:cur});cur=[]}else cur.push(g)}
  if(cur.length)G.push({p:null,i:cur});G.reverse();RV.kOpen=RV.kOpen||new Set();
  const tel=i=>{const n={Blik:0,'Kleine PET':0,'Grote PET':0};for(const g of i)if(g.soort in n)n[g.soort]++;return Object.entries(n).filter(x=>x[1]).map(([k,v])=>v+' '+({Blik:'blik','Kleine PET':'klein','Grote PET':'groot'}[k])).join(', ')};
  return`<div class="sub" style="margin:12px 0 4px"><b>Klanten</b> (${G.filter(x=>x.p).length}) · tik voor de inworpen</div>${G.slice(0,40).map(x=>{const id=String(x.p?.ts||'bezig'),o=RV.kOpen.has(id),fout=x.p&&/^Betaling /.test(x.p.soort),som=x.i.reduce((a,g)=>a+(g.bedrag||0),0);
    return`<div class="rij" ${fout?'style="border-left:4px solid var(--rood)"':''}><button class="regel" data-a="rvm" data-v="kl:${id}" style="width:100%"><div class="groei" style="text-align:left"><b ${fout?'style="color:var(--rood)"':''}>${x.p?t(x.p)+' · '+esc(x.p.soort):'⏳ Bezig (nog niet afgerekend)'}</b><div class="sub">${x.i.length} stuks${x.i.length?' ('+tel(x.i)+')':''}</div></div><b>${eu(x.p?.bedrag??som)}</b><span class="pijl">${o?'▾':'›'}</span></button>${o?x.i.slice().reverse().map(g=>`<div class="sub" style="padding:2px 12px">${t(g)} · ${esc(g.soort)} ${eu(g.bedrag)}</div>`).join(''):''}</div>`}).join('')}${G.length>40?`<p class="sub">+ ${G.length-40} eerder</p>`:''}`}
/* 10.114: uit de gebeurtenissen: drukste uren, per klant, niet gelukte betalingen */
function rvExtraHtml(ev,t,eu){const inw=ev.filter(g=>/^(Blik|Kleine PET|Grote PET)$/.test(g.soort)),bet=ev.filter(g=>g.soort==='Uitbetaald'),mis=ev.filter(g=>/^Betaling /.test(g.soort));let h='';
  if(inw.length){const u=Array(24).fill(0);for(const g of inw)u[new Date(+g.ts).getHours()]++;const mx=Math.max(1,...u),v=u.findIndex(x=>x>0),l=23-[...u].reverse().findIndex(x=>x>0),r=u.slice(Math.min(v,7),Math.max(l,21)+1),b=Math.min(v,7);
    h+=`<div class="sub" style="margin:12px 0 4px"><b>Drukste uren</b> (inworpen per uur)</div><div class="rvgraf">${r.map((x,i)=>`<div class="rvb"><b>${x||''}</b><span style="height:${x/mx*100}%"></span><i>${(b+i)%2?'':b+i}</i></div>`).join('')}</div>`}
  if(bet.length){const s=bet.reduce((a,g)=>a+(g.bedrag||0),0);h+=`<div class="sub" style="margin:12px 0 4px"><b>Per klant</b></div><div class="rvtegels"><div class="rvtegel"><div class="sub">Klanten</div><b>${bet.length}</b></div><div class="rvtegel"><div class="sub">Gemiddeld bedrag</div><b>${eu(s/bet.length)}</b></div><div class="rvtegel"><div class="sub">Gemiddeld stuks</div><b>${(Math.round(inw.length/bet.length*10)/10).toLocaleString('nl-NL')}</b></div></div>`}
  if(mis.length)h+=`<div class="sub" style="margin:12px 0 4px;color:var(--rood)"><b>Niet gelukte betalingen (${mis.length})</b></div>${mis.slice(0,10).map(g=>`<div class="sub" style="color:var(--rood)">✗ ${t(g)} · ${esc(g.soort)} ${eu(g.bedrag)}</div>`).join('')}`;
  return h}
/* 10.103: plaatsing (entity view popitin-placement-history): inworp- en betaalgebeurtenissen + storingscodes */
const rvVol=x=>{const v=x?.value;return v!=null&&!/^\s*(|\{\}|\[\]|null|"")\s*$/.test(String(v))};
/* 10.111: echte opbouw (Popitin): {kind:'credit',type:'can'|'small'|'large',value_cents} en {kind:'payment_closed',status,value_cents} */
function rvGeb(v){let o=v;try{o=typeof v==='string'?JSON.parse(v):v}catch(e){}if(!o||typeof o!=='object')return{soort:String(v??'?'),bedrag:null,ruw:String(v??'')};
  const k=String(o.kind||''),t=String(o.type||''),b=o.value_cents!=null?(+o.value_cents)/100:null;
  const soort=k==='credit'?({can:'Blik',small:'Kleine PET',large:'Grote PET'}[t]||(/can/i.test(t)?'Blik':/small/i.test(t)?'Kleine PET':/large/i.test(t)?'Grote PET':'Inworp '+t)):/payment/i.test(k)?(/success/i.test(o.status||'')?'Uitbetaald':'Betaling '+({failed:'mislukt',cancelled:'geannuleerd',canceled:'geannuleerd',timeout:'verlopen',expired:'verlopen'}[o.status]||o.status||'?')):/donat/i.test(k)?'Gedoneerd':/reject/i.test(k)?'Geweigerd':k||'?';
  return{soort,bedrag:b,ruw:/^(Blik|Kleine PET|Grote PET|Uitbetaald|Gedoneerd|Geweigerd)$/.test(soort)?'':JSON.stringify(o).slice(0,160)}}
/* 10.104: live status uit de laatste waarden van de plaatsing (namen nog onbekend: herkennen op naam) */
/* 10.111: live-waarden van de plaatsing (namen bekend): live_battery, live_network, live_fill (BiB %), live_credit_cents, live_heartbeat (ms), live_intake/hatch/press/eject, live_faults */
const RV_MOD=[['intake','Inname',{waiting:'Klaar voor inname',busy:'Bezig',blocked:'Geblokkeerd'}],['hatch','Acceptatieluik',{closed:'Dicht',open:'Open'}],['press','Pers',{home:'Thuispositie',busy:'Bezig'}],['eject','Uitworp',{home:'Thuispositie',busy:'Bezig'}]];
/* 10.113: eigen tekening van de automaat (indeling volgens Carlo); deel rood bij storing (code begint met I = inname, H of L = luik, P = pers, M = mes, E of U = uitvoer; anders alles rood), oranje = bezig */
/* 10.119: codelijst op dit toestel (code → uitleg van het apparaat), onderdeel uit de uitleg (anders eerste letter) */
const rvCodes=()=>{let l={};try{l=JSON.parse(localStorage.getItem('broodkarren-rvcodes')||'{}')||{}}catch(e){}return{...l,...(isObj(S.rvLog.c)?S.rvLog.c:{})}},rvCodesZet=L=>{S.rvLog.c=L;bewaar()};/* 10.135: codes + 'Wat te doen' (w) gesynct in rvlog.c */
function rvLeer(A){const c=String(A?.w?.fout_last_code?.value||'').trim().toUpperCase(),m=String(A?.w?.fout_last_message?.value||'').trim(),ts=+A?.w?.fout_last_message?.ts||+A?.w?.fout_last_code?.ts||0;if(!c||!/^[A-Z0-9_-]{2,12}$/.test(c))return;
  const L=rvCodes(),o=L[c]||{n:0,ts:0};if(ts&&ts<=o.ts&&(!m||o.t===m))return;L[c]={...o,t:o.eigen?o.t:m||o.t||'',n:o.n+(ts>o.ts?1:0),ts:Math.max(ts,o.ts)};rvCodesZet(L);}
function rvDeelVan(c){const t=String(rvCodes()[c]?.t||'');return/pers|compact/i.test(t)?'pe':/luik|hatch|klep/i.test(t)?'lu':/uitwor|uitvoer|eject/i.test(t)?'ui':/\bmes\b|snij|knife|cutter/i.test(t)?'me':/inname|intake|invoer|herken|scan|\bID\b/i.test(t)?'in':/^I/.test(c)?'in':/^[HL]/.test(c)?'lu':/^P/.test(c)?'pe':/^M/.test(c)?'me':/^[EU]/.test(c)?'ui':''}
const RV_OK=['waiting','ready','idle','closed','home','ok','rust','dicht','gesloten','thuis','klaar','wachten'];
function rvTekening(W){const fl=String(W.live_faults??'').trim().toUpperCase(),cs=fl?fl.split(/[^A-Z0-9_-]+/).filter(Boolean):[],ds=cs.map(rvDeelVan),fill=parseFloat(W.live_fill),R='#c62828',O='#ef6c00',Z='currentColor';
  const st=(d,v)=>cs.length&&(ds.includes(d)||ds.includes(''))?R:v==null||v===''||RV_OK.includes(String(v).toLowerCase())?Z:O;
  const c={in:st('in',W.live_intake),lu:st('lu',W.live_hatch),pe:st('pe',W.live_press),me:st('me',null),ui:st('ui',W.live_eject),bak:isNaN(fill)?Z:fill>=80?R:fill>=60?O:'#2e7d32'};
  const v=x=>x===Z?'none':x+'33',h=isNaN(fill)?0:Math.max(0,Math.min(100,fill))*0.26;
  return`<svg viewBox="0 0 320 192" style="width:100%;max-width:420px;display:block;margin:6px auto;color:var(--tekst,#222)" role="img" aria-label="Tekening van de automaat">
  <g transform="translate(0 18)"><g stroke-width="2.5" stroke-linejoin="round" fill="none">
   <g transform="translate(170 95) rotate(32)">
    <path d="M0 -15 L-58 -20 L-58 20 L0 15Z" stroke="${c.pe}" fill="${v(c.pe)}"/>
    <rect x="-66" y="-25" width="8" height="50" rx="2" stroke="${c.lu}" fill="${v(c.lu)}"/>
    <g stroke="${c.in}" fill="${v(c.in)}"><rect x="-100" y="-28" width="34" height="56" rx="2"/><rect x="-126" y="-33" width="26" height="66" rx="2"/><rect x="-136" y="-28" width="10" height="56" rx="2"/></g>
   </g>
   <path d="M30 92 h44 v18" stroke="${Z}"/>
   <g stroke="${Z}"><rect x="196" y="70" width="11" height="8" rx="1"/><path d="M199 78 v14 M204 78 v14 M207 74 L258 100"/><rect x="186" y="92" width="30" height="18"/><rect x="216" y="100" width="38" height="10"/></g>
   <rect x="254" y="94" width="10" height="16" rx="1" stroke="${c.me}" fill="${v(c.me)}"/>
   <rect x="66" y="110" width="216" height="14" rx="3" stroke="${c.ui}" fill="${v(c.ui)}"/>
   <g stroke="${Z}"><circle cx="70" cy="122" r="11"/><circle cx="70" cy="122" r="3"/><circle cx="278" cy="122" r="11"/><circle cx="278" cy="122" r="3"/></g>
   <rect x="86" y="128" width="178" height="32" rx="12" stroke="${c.bak}"/><rect x="89" y="${157-h}" width="172" height="${h}" rx="9" fill="${c.bak===Z?'#2e7d32':c.bak}" fill-opacity=".3" stroke="none"/>
  </g>
  <g font-size="11" fill="currentColor"><text x="4" y="-4">Inname</text><text x="136" y="36">Luik</text><text x="160" y="62">Pers</text><text x="268" y="86">Mes</text><text x="316" y="150" text-anchor="end">Uitvoer</text><text x="175" y="148" text-anchor="middle">Bak ${isNaN(fill)?'':Math.round(fill)+'%'}</text></g></g></svg>
  <div class="sub" style="text-align:center;margin-bottom:6px">Zwart = in orde · 🟠 bezig · 🔴 storing${fl?' ('+esc(fl)+')':''}</div>`}
/* 10.118: gegevens van het apparaat zelf (zoekvraag zoals het dashboard; RV.ap.s 403 = niet toegestaan) */
function rvApHtml(){const A=RV.ap;if(!A||A.s!==200||!A.w||!Object.values(A.w).some(v=>v?.value!=null&&v.value!==''))return'';rvLeer(A);const W=k=>A.w[k]?.value,T=k=>+W(k)||+A.w[k]?.ts||0,tijd=t=>{if(!t)return'–';const m=Math.round((Date.now()-t)/6e4);return m<1?'net nu':m<60?m+' min geleden':m<1440?Math.round(m/60)+' uur geleden':new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'numeric'})};
  const on=String(W('active'))==='true',msg=String(W('fout_last_message')||'').trim(),act=String(W('fout_codes')||'').replace(/[\[\]"]/g,'').trim(),n=x=>W(x)!=null&&W(x)!==''?W(x):null;
  const t=[[on?'🟢 Online':'🔴 Offline',on?'verbonden '+tijd(T('lastConnectTime')):'verbroken '+tijd(T('lastDisconnectTime'))],['🚪 Luik','laatste actie '+tijd(T('metric_last_luikje_ts'))],['🗜 Pers','laatste actie '+tijd(T('metric_last_pers_ts'))],['📤 Uitworp','laatste actie '+tijd(T('metric_last_uitworp_ts'))]];
  if(n('payment_phase'))t.push(['💳 Betaalfase',esc(W('payment_phase'))]);if(n('payment_count_total'))t.push(['🧾 Lopende sessie',`${W('payment_count_total')} st${n('payment_can_count')?' · '+W('payment_can_count')+' blik':''}${n('payment_small_count')?' · '+W('payment_small_count')+' klein':''}${n('payment_large_count')?' · '+W('payment_large_count')+' groot':''}${n('payment_total_eur')?' · € '+(+W('payment_total_eur')).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2}):''}`]);
  return`<div class="sub" style="margin:10px 0 4px"><b>📟 Van het apparaat</b></div>${act||msg?`<div class="kaartje" style="border:2px solid var(--rood);margin:4px 0 8px">⚠️ <b>${esc(act||W('fout_last_code')||'Storing')}</b>${msg?'<br>'+esc(msg):''}${n('fout_count')?`<div class="sub">${esc(W('fout_count'))} meldingen</div>`:''}</div>`:''}
  <div class="rvtegels">${t.map(([a,b])=>`<div class="rvtegel"><div class="sub">${a}</div><b style="font-size:15px">${b}</b></div>`).join('')}</div>
  ${!act&&msg?`<div class="sub" style="margin-top:6px">Laatste melding (${esc(W('fout_last_code')||'')}): ${esc(msg)}</div>`:''}`}
function rvLiveHtml(P){if(RV.ap?.s===200)rvLeer(RV.ap);const L=P.live||{},kaal=k=>k.replace(/^popitin_placement_[0-9a-f]+_?/i,''),W={};for(const k of Object.keys(L))W[kaal(k)]=L[k]?.[0]?.value;
  const ago=t=>{const s=Math.round((Date.now()-t)/1e3),m=Math.round(s/60);return s<60?s+' s geleden':m<60?m+' min geleden':m<1440?Math.round(m/60)+' uur geleden':Math.round(m/1440)+' dagen geleden'};
  const ts=+W.live_heartbeat||Math.max(0,...Object.values(L).map(a=>+(a?.[0]?.ts)||0)),kl=!ts?'⚪':Date.now()-ts<5*6e4?'🟢':Date.now()-ts<30*6e4?'🟠':'🔴';
  const n=x=>parseFloat(x),fill=n(W.live_fill),tg=[['🔋 Batterij',W.live_battery!=null?Math.round(n(W.live_battery))+' %':null],['📶 Netwerk',W.live_network!=null?Math.round(n(W.live_network))+' %':null],['🗑 Bak vol (BiB)',isNaN(fill)?null:Math.round(fill)+' %',fill>=80],['💶 Creditsaldo',W.live_credit_cents!=null?'€ '+(n(W.live_credit_cents)/100).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2}):null]].filter(x=>x[1]!=null);
  const fl=String(W.live_faults??'').trim(),A=RV.ap?.s===200?RV.ap.w||{}:{},av=k=>{const v=A[k]?.value;return v==null||v===''?null:v},ac=String(av('fout_codes')||'').replace(/[\[\]"]/g,'').trim();
  const WT={...W,live_intake:av('inname_status')??W.live_intake,live_hatch:av('luikje_status')??W.live_hatch,live_press:av('pers_status')??W.live_press,live_eject:av('uitworp_status')??W.live_eject,live_faults:ac||fl};
  return`${rvTakenHtml(WT)}<div class="sub" style="margin:4px 0"><b>Live status</b></div>${rvTekening(WT)}<div style="margin-bottom:6px">${kl} Laatste signaal: <b>${ts?ago(ts):'onbekend'}</b></div>
  ${tg.length?`<div class="rvtegels">${tg.map(([t,w,al])=>`<div class="rvtegel" ${al?'style="border-color:var(--rood)"':''}><div class="sub">${t}</div><b>${esc(w)}</b>${al?'<div class="sub">⚠️ bijna vol</div>':''}</div>`).join('')}</div>`:''}
  ${(v=>v?`<div class="sub" style="margin-top:6px">📈 ${v}</div>`:'')(rvVoorspelTekst())}
  <div style="margin-top:8px">${fl?`⚠️ Storing nu: <b>${esc(fl)}</b>`:'✓ Geen storingscodes'}</div>
  ${rvApHtml()}${RV_MOD.some(([k])=>W['live_'+k]!=null)?`<div class="rvtegels" style="margin-top:8px">${RV_MOD.filter(([k])=>W['live_'+k]!=null).map(([k,t,m])=>{const v=String(W['live_'+k]);return`<div class="rvtegel"><div class="sub">${t}</div><b>${esc(m[v]||v)}</b></div>`}).join('')}</div>`:''}`}
const rvKort=n=>String(n||'').replace(/^.*?(PL-[A-Za-z]+\d+)-\d{8,}.*$/i,'$1');
function rvPlHtml(){const P=RV.pl;if(!P)return'';const t=x=>{const d=new Date(+x.ts);return(P.per==='7'?d.getDate()+'/'+(d.getMonth()+1)+' ':'')+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')},eu=b=>b==null?'':'€ '+b.toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
  const ev=(P.evL||[]).map(x=>({ts:x.ts,...rvGeb(x.value)})),tot={};for(const g of ev){const q=tot[g.soort]=tot[g.soort]||{n:0,b:0};q.n++;q.b+=g.bedrag||0}
  const T=rvDeelT(),kop=`<div class="karkop"><b>📍 ${esc(rvKort(P.naam))}</b> <span class="sub" style="font-weight:400">${RV.live?'· 🟢 live':RV.plT?'· ↻ '+new Date(RV.plT).toTimeString().slice(0,8):''}</span></div>`;
  if(T==='l')return`<div class="sectie" id="rvPlBox">${kop}${P.fout?`<p class="sub">⚠️ ${esc(P.fout)}</p>`:''}${rvLiveHtml(P)}<div class="knoppen" style="margin-top:10px"><button class="knop rand" data-a="rvm" data-v="naar:rvmeld">⚠️ Probleem melden</button></div></div>`;
  return`<div class="sectie" id="rvPlBox">${kop}${(()=>{const n=P.per==='7'?0:+P.per||0,d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);const ds=x=>x.toISOString().slice(0,10),mn=new Date();mn.setDate(mn.getDate()-30);
   return`<div class="rvdag"><button class="chip" data-a="rvm" data-v="pld:1" ${P.per!=='7'&&n>=30?'disabled':''} aria-label="Dag terug">‹</button><label class="chip ${P.per!=='7'?'aan':''} rvdatum">📅 ${P.per==='7'?'Kies dag':n===0?'Vandaag':n===1?'Gisteren':esc(d.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'numeric'}))}<input type="date" id="rvDatum" value="${ds(d)}" min="${ds(mn)}" max="${ds(new Date())}"></label><button class="chip" data-a="rvm" data-v="pld:-1" ${P.per==='7'||n===0?'disabled':''} aria-label="Dag vooruit">›</button><button class="chip ${P.per==='7'?'aan':''}" data-a="rvm" data-v="plp:7">7 dagen</button></div>`})()}
  ${P.fout?`<p class="sub">⚠️ ${esc(P.fout)}</p>`:''}${T==='alles'?rvLiveHtml(P):''}
  <div class="sub" style="margin:10px 0 4px"><b>Eerdere storingscodes</b></div>${!P.flt?'<p class="sub">Geen storingscodes-gegevens bij deze plaatsing.</p>':(P.fltL||[]).filter(rvVol).length?(P.fltL||[]).filter(rvVol).slice(0,10).map(x=>{const c=String(x.value).trim().toUpperCase(),u=rvCodes()[c]?.t;return`<div class="sub">⚠️ ${t(x)} · <b>${esc(String(x.value).slice(0,40))}</b>${u?' · '+esc(u):''}</div>`}).join(''):'<p class="sub">✓ Geen storingscodes in deze periode.</p>'}
  <div class="sub" style="margin:10px 0 4px"><b>Transacties</b> (${ev.length}${ev.length>=1000?', max':''})</div>
  ${Object.keys(tot).length?`<div class="rvtegels">${Object.entries(tot).map(([k,q])=>`<div class="rvtegel"><div class="sub">${esc(k)}</div><b>${q.n}×</b>${q.b?`<div class="sub">${eu(q.b)}</div>`:''}</div>`).join('')}</div>`:''}
  ${rvExtraHtml(ev,t,eu)}
  ${rvKlantHtml(ev,t,eu)}
  ${P.extra?.length?`<p class="sub" style="margin-top:8px">Ook beschikbaar: ${esc(P.extra.slice(0,12).join(', '))}</p>`:''}</div>`}
/* 10.109: voorbeeld van de ruwe gegevens kopiëren voor Claude (geen sleutel, geen persoonsgegevens) */
/* 10.115: ruwe Popitin-namen en -waarden leesbaar maken (lijst laatste waarden) */
function rvLees(k,v){const c=k.replace(/^popitin_placement_[0-9a-f]+_?/i,''),e=x=>'€ '+(x/100).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2}),n=parseFloat(v),m=RV_MOD.find(x=>'live_'+x[0]===c);
  if(!c){const g=rvGeb(v);return['Laatste transactie',g.soort+(g.bedrag!=null?' '+e(g.bedrag*100):'')]}
  if(RV_N[c]){const u=RV_N[c][1];return[RV_N[c][0],isNaN(n)?String(v??'–'):u==='€'?e(n):(Math.round(n*10)/10).toLocaleString('nl-NL')+(u?' '+u:'')]}
  if(m)return[m[1],m[2][v]||String(v??'–')];
  const L={live_battery:['Batterij','%'],live_network:['Netwerk','%'],live_fill:['Bak vol (BiB)','%'],live_credit_cents:['Creditsaldo','€'],live_heartbeat:['Laatste signaal','t'],live_faults:['Storing nu','s']}[c]||(/^live_(screen|scherm|display|ui|ui_state|view|page)$/i.test(c)?['Scherm nu','s']:/^live_faults?_(text|message|msg|desc|description|reason|tekst)$/i.test(c)?['Storingstekst','s']:null);
  if(L)return[L[0],L[1]==='%'?(isNaN(n)?'–':Math.round(n)+' %'):L[1]==='€'?(isNaN(n)?'–':e(n)):L[1]==='t'?(isNaN(n)?'–':new Date(n).toLocaleString('nl-NL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'})):(String(v??'').trim()||'geen')];
  const t=c.replace(/^(live|kpi)_/,'').replace(/_/g,' ');return[t.charAt(0).toUpperCase()+t.slice(1),String(v??'–').slice(0,80)]}
/* 10.120: ook codes uit de storingshistorie; uitleg zelf invullen (eigen:1 = niet overschrijven) */
function rvCodeZet(c){c=String(c||'').trim().toUpperCase();if(!/^[A-Z0-9_-]{2,12}$/.test(c))return toast('Ongeldige code');const L=rvCodes(),o=L[c]||{n:0,ts:0},t=prompt('Wat betekent '+c+'? (bv. Pers vast)',o.t||'');if(t==null)return;
  L[c]={...o,t:t.trim().slice(0,200),eigen:t.trim()?1:0};rvCodesZet(L);render()}
/* 10.126: lijst met storingen (begin/einde/duur) uit de storingsgeschiedenis, notities in S.rvLog.n (gesynct, sleutel rvlog), delen als PDF */
const rvDuur=m=>m<1?'< 1 min':m<60?Math.round(m)+' min':Math.floor(m/60)+' u '+String(Math.round(m%60)).padStart(2,'0');
async function rvStLaad(p){RV.stp=p;RV.st=null;RV.stF='';render();try{const d=new Date();d.setHours(0,0,0,0);const x=await rvHaal({doe:'storingen',van:d.getTime()-(p-1)*864e5});RV.st=x.pl||[];
  const C=rvCodes();let nw=0;for(const o of rvStLijst())if(o.tx&&!C[o.c]?.t){C[o.c]={...(C[o.c]||{n:0,ts:0}),t:o.tx.slice(0,200)};nw=1}if(nw)rvCodesZet(C)}catch(e){RV.stF=e.message||String(e)}render()}
/* 10.139: scherm en storingstekst van Popitin (als ze meegestuurd worden) bij de storing: laatste waarde tot 1 min na het begin (tekst: binnen 2 min) */
const rvBij=(L,t,v)=>{let w='';for(const x of L||[]){if(x.ts>t+6e4)break;if(x.ts>=t-(v||864e5))w=x.value}return w.trim()};
function rvStLijst(){const r=[],pls=(RV.st||[]).slice().sort((a,b)=>String(a.naam).localeCompare(String(b.naam)));
  pls.forEach((pl,pi)=>{let o=null;for(const x of pl.l){const c=String(x.value||'').trim().toUpperCase();if(o&&c===o.c)continue;if(o){o.e=x.ts;r.push(o);o=null}if(c)o={c,b:x.ts,pl:rvKort(pl.naam),sc:rvBij(pl.s,x.ts),tx:rvBij(pl.t,x.ts,12e4)}}
    if(o){if(pi===pls.length-1)o.loopt=1;else o.e=null;r.push(o)}});
  return r.sort((a,b)=>b.b-a.b).map(o=>({...o,id:o.b+':'+o.c,m:((o.e||Date.now())-o.b)/6e4}))}
const rvStFotos=o=>Object.values(isObj(S.rvLog.p)?S.rvLog.p:{}).filter(p=>p.foto&&S.notfotos[p.foto]&&p.code===o.c&&p.ts>=o.b-9e5&&p.ts<=(o.e||Date.now())+9e5);
function rvStHtml(){const p=RV.stp||7;if(!RV.st&&!RV.stF&&!RV.stBezig){RV.stBezig=1;setTimeout(()=>rvStLaad(p).finally(()=>RV.stBezig=0))}
  const L=RV.st?rvStLijst():[],C=rvCodes(),N=S.rvLog.n||{},dg=t=>new Date(t).toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'numeric'}),u=t=>t?new Date(t).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'}):'…';
  const tel={};for(const o of L)tel[o.c]=(tel[o.c]||0)+1;const top=Object.entries(tel).sort((a,b)=>b[1]-a[1])[0],tot=L.reduce((a,o)=>a+o.m,0);let dag='';
  return`<div class="kop"><div class="koprij"><h1>📋 Storingen</h1>${info('rvstoringen')}</div><p>Statiegeld-automaat · met notities, om te delen.</p></div>
  <div class="chips" style="margin:8px 16px">${[[7,'7 dagen'],[30,'30 dagen']].map(([k,n])=>`<button class="chip ${p===k?'aan':''}" data-a="rvm" data-v="stl:${k}">${n}</button>`).join('')}</div>
  ${RV.stF?`<div class="kaartje" style="border:2px solid var(--rood)">⚠️ ${esc(RV.stF)}</div>`:''}${!RV.st&&!RV.stF?'<p class="sub" style="margin:0 16px">Ophalen…</p>':''}
  ${RV.st?`<div class="sectie"><div class="rvtegels" style="margin-top:4px"><div class="rvtegel"><div class="sub">Storingen</div><b>${L.length}</b></div><div class="rvtegel"><div class="sub">Totale stilstand</div><b>${rvDuur(tot)}</b></div><div class="rvtegel"><div class="sub">Vaakst</div><b>${top&&top[1]>1?esc(top[0])+' ('+top[1]+'×)':'–'}</b>${top&&top[1]>1&&C[top[0]]?.t?`<div class="sub">${esc(C[top[0]].t)}</div>`:''}</div></div>
   ${L.length?`<div class="knoppen" style="margin-top:10px"><button class="knop" data-a="rvm" data-v="stpdf">📤 Delen als PDF</button></div>`:''}</div>
  <div class="sectie menu">${L.length?L.map(o=>{const d=dg(o.b),k=d!==dag?(dag=d,`<div class="karkop" style="border-radius:0"><b>${esc(d)}</b></div>`):'',n=N[o.id]?.t,x=C[o.c]?.t;
    return k+`<div class="rij" ${o.loopt?'style="border-left:4px solid var(--rood)"':''}><div style="padding:10px 6px;width:100%"><div style="display:flex;justify-content:space-between;gap:8px"><b ${o.loopt?'style="color:var(--rood)"':''}>${u(o.b)}–${o.loopt?'loopt nog':u(o.e)} · ${rvDuur(o.m)}</b><b>${esc(o.c)}</b></div>
     <div class="sub">${x?esc(x):'Geen uitleg (vul in bij Storingscodes)'}${o.pl&&L.some(y=>y.pl!==o.pl)?' · '+esc(o.pl):''}</div>${o.sc||(o.tx&&o.tx!==x)?`<div class="sub">${o.sc?'🖥 Scherm: '+esc(o.sc):''}${o.sc&&o.tx&&o.tx!==x?' · ':''}${o.tx&&o.tx!==x?'💬 '+esc(o.tx):''}</div>`:''}${rvStFotos(o).map(p=>`<img src="${veiligSrc(S.notfotos[p.foto])}" alt="Foto" data-a="rvm" data-v="pf:${esc(p.foto)}" style="max-width:90px;border-radius:8px;margin:4px 4px 0 0">`).join('')}${n?`<div style="margin-top:4px">📝 ${esc(n)}</div>`:''}
     <button class="knop rand" style="margin-top:6px;padding:6px 12px;min-height:0" data-a="rvm" data-v="stn:${esc(o.id)}">📝 ${n?'Notitie wijzigen':'Notitie'}</button> <button class="knop rand" style="margin-top:6px;padding:6px 12px;min-height:0" data-a="rvm" data-v="mfc:${esc(o.c)}">📷 Foto van scherm</button></div></div>`}).join(''):'<p class="sub" style="padding:10px">✓ Geen storingen in deze periode.</p>'}</div>`:''}`}
function rvStNotitie(id){const N=S.rvLog.n=isObj(S.rvLog.n)?S.rvLog.n:{},t=prompt('Notitie bij deze storing (wat was er, wat heb je gedaan?)',N[id]?.t||'');if(t==null)return;if(t.trim())N[id]={t:t.trim().slice(0,500),ts:Date.now(),wie:ik()?.naam||''};else delete N[id];bewaar();render()}
async function rvStPdf(){const L=rvStLijst(),C=rvCodes(),N=S.rvLog.n||{},p=RV.stp||7;toast('PDF maken…');try{await laadPdf();const{jsPDF}=window.jspdf,doc=new jsPDF(),f=t=>t?new Date(t).toLocaleString('nl-NL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'loopt nog';
  const tot=L.reduce((a,o)=>a+o.m,0),tel={};for(const o of L)tel[o.c]=(tel[o.c]||0)+1;
  doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('Storingen statiegeld-automaat',14,18);doc.setFont('helvetica','normal');doc.setFontSize(10);
  doc.text(`${winkelNaam()} · ${[...new Set(L.map(o=>o.pl))].join(', ')} · laatste ${p} dagen · gemaakt ${new Date().toLocaleString('nl-NL')}`,14,25);
  doc.text(`${L.length} storingen · totale stilstand ${rvDuur(tot)} · per code: ${Object.entries(tel).sort((a,b)=>b[1]-a[1]).map(([c,n])=>c+' '+n+'×').join(', ')}`,14,31);
  doc.autoTable({startY:36,margin:{left:10,right:10},theme:'striped',headStyles:{fillColor:[241,125,4]},styles:{fontSize:8.5,cellPadding:1.6},columnStyles:{0:{cellWidth:24},1:{cellWidth:24},2:{cellWidth:16},3:{cellWidth:14},4:{cellWidth:45}},
   head:[['Begin','Einde','Duur','Code','Uitleg','Notitie']],body:L.map(o=>[f(o.b),o.loopt?'loopt nog':f(o.e),rvDuur(o.m),o.c,[C[o.c]?.t||o.tx||'',o.sc?'Scherm: '+o.sc:''].filter(Boolean).join(' · '),N[o.id]?.t||''])});
  const fl=new File([doc.output('blob')],`storingen-statiegeld-${iso()}.pdf`,{type:'application/pdf'});
  try{if(navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:fl.name});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(fl);a.download=fl.name;a.click()}catch(e){toast('PDF lukt niet: '+(e.message||e))}}
function rvCodesHtml(){const C=rvCodes();for(const x of RV.pl?.fltL||[]){const c=String(x.value||'').trim().toUpperCase();if(/^[A-Z0-9_-]{2,12}$/.test(c)){const o=C[c]=C[c]||{t:'',n:0,ts:0,uit:1};if(o.uit){o.n++;o.ts=Math.max(o.ts,+x.ts||0)}}}
  const L=Object.entries(C).sort((a,b)=>b[1].ts-a[1].ts),d=t=>t?new Date(t).toLocaleString('nl-NL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'–',nm={in:'Inname',lu:'Luik',pe:'Pers',me:'Mes',ui:'Uitvoer'};
  return`<div class="kop"><div class="koprij"><h1>🔢 Storingscodes</h1>${info('rvcodes')}</div><p>Wat elke code van de automaat betekent. Vul de uitleg zelf in.</p></div>
  <div class="sectie menu">${L.length?L.map(([c,o])=>`<div class="rij"><div style="padding:10px 4px"><div class="naam"><b>${esc(c)}</b>${rvDeelVan(c)?` <span class="sub">· ${nm[rvDeelVan(c)]}${o.t?'':' (gok)'}</span>`:''}</div><div>${o.t?esc(o.t):'<span class="sub">Nog geen uitleg</span>'}</div>${o.w?`<div style="margin-top:4px">🛠 ${esc(o.w)}</div>`:''}<div class="sub">${o.uit?o.n+'× in de gekozen periode':(o.n||1)+'×'} · laatst ${d(o.ts)}${o.eigen?' · zelf ingevuld':''}</div><button class="knop rand" style="margin-top:6px;padding:6px 12px;min-height:0" data-a="rvm" data-v="code:${esc(c)}">✏️ Uitleg</button> <button class="knop rand" style="margin-top:6px;padding:6px 12px;min-height:0" data-a="rvm" data-v="wtd:${esc(c)}">🛠 Wat te doen</button></div></div>`).join(''):'<p class="sub" style="padding:10px">Nog geen codes.</p>'}</div><div class="knoppen"><button class="knop rand" data-a="rvm" data-v="code:+">＋ Code toevoegen</button></div>`}
/* 10.128: vulling per uur (RV.vul) → legen + voorspelling; status voor de tegel; taken met ✓ Gedaan (S.rvLog.t); archief (S.rvArchief, server) en analyse */
const rvW=P=>{const L=P?.live||{},W={};for(const k of Object.keys(L))W[k.replace(/^popitin_placement_[0-9a-f]+_?/i,'')]=L[k]?.[0]?.value;return W};
function rvVulA(){const V=(RV.vul||[]).filter(x=>x&&!isNaN(x[1])).sort((a,b)=>a[0]-b[0]),f=parseFloat(rvW(RV.pl).live_fill);if(!isNaN(f))V.push([Date.now(),f]);const leeg=[];
  for(let i=1;i<V.length;i++)if(V[i][1]<V[i-1][1]-25&&V[i][1]<40)leeg.push({ts:V[i][0],voor:V[i-1][1],na:V[i][1]});
  const s0=leeg.length?leeg[leeg.length-1].ts:V[0]?.[0],P=V.filter(x=>x[0]>=s0),a=P[0],b=P[P.length-1];let vp=null;
  if(a&&b&&b[0]-a[0]>=12*36e5&&b[1]-a[1]>=2){const r=(b[1]-a[1])/(b[0]-a[0]),t=x=>b[1]>=x?0:b[0]+(x-b[1])/r;vp={t80:t(80),t100:t(100),dag:r*864e5,nu:b[1]}}
  return{leeg,vp,V}}
const rvWanneer=t=>{if(!t)return'nu';const d=new Date(t),n=new Date(),dd=Math.round((new Date(d).setHours(0,0,0,0)-new Date(n).setHours(0,0,0,0))/864e5);return(dd===0?'vandaag':dd===1?'morgen':d.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'numeric'}))+' '+d.toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})};
function rvVoorspelTekst(kort){const{vp}=rvVulA();if(!RV.vul?.length)return'';if(!vp)return kort?'':'Voorspelling: nog te vroeg om te schatten (te kort sinds legen)';
  return kort?(vp.nu>=100?'vol':'vol rond '+rvWanneer(vp.t100)):`${vp.nu<80?'80% rond '+rvWanneer(vp.t80)+' · ':''}${vp.nu>=100?'Vol':'vol (100%) rond '+rvWanneer(vp.t100)} · gemiddeld +${Math.round(vp.dag)}% per dag`}
function rvStatus(){const P=RV.pl;if(!P)return null;const W=rvW(P),hb=+W.live_heartbeat||0,fl=String(W.live_faults??'').trim(),f=parseFloat(W.live_fill),off=hb&&Date.now()-hb>30*6e4;
  const ev=P.per==='0'?(P.evL||[]).map(x=>rvGeb(x.value)):null,k=ev?ev.filter(g=>g.soort==='Uitbetaald'):[];return{fl,off,hb,f,k:ev?k.length:null,eur:k.reduce((a,g)=>a+(g.bedrag||0),0),rood:!!fl||!!off}}
function rvTegelTekst(){if(!RV.pl&&!RV.gestart)rvUitCache();if(mag('rvm')&&Date.now()-(RV.plT||0)>3e5&&!RV.kb){RV.kb=1;rvHaal({doe:'scherm',...rvPer()}).then(x=>{RV.ap=x.ap;if(x.vul?.length)RV.vul=x.vul;RV.lijst=x.apparaten||RV.lijst;rvPlZet(x.pl);rvBewaar();if(document.querySelector('.deeltegels'))render()}).then(()=>setTimeout(()=>RV.kb=0,3e5),()=>setTimeout(()=>RV.kb=0,3e4))}
  const s=rvStatus();if(!s)return'Live status, inworpen en storingen';
  const v=rvVoorspelTekst(true),e=b=>'€ '+b.toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
  return`${s.fl?'🔴 Storing '+s.fl:s.off?'📴 Geen signaal sinds '+new Date(s.hb).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'}):'🟢'}${isNaN(s.f)?'':' · Bak '+Math.round(s.f)+'%'}${v&&!s.fl&&!s.off?' · '+v:''}${s.k!=null?`\nVandaag ${s.k} ${s.k===1?'klant':'klanten'} · ${e(s.eur)}`:''}`}
function rvTakenHtml(W){const T=S.rvLog.t||{},l=[],f=parseFloat(W.live_fill),fl=String(W.live_faults??'').trim(),{leeg}=rvVulA(),C=rvCodes();
  if(f>=80)l.push(['bak:'+(leeg.length?leeg[leeg.length-1].ts:0),`🗑 Bak legen (${Math.round(f)}%)`]);
  if(fl){const x=(RV.pl?.fltL||[]).find(y=>String(y.value).trim()===fl);l.push(['st:'+fl+':'+(x?.ts||iso()),`🔧 Kijk bij de automaat: storing ${fl}${C[fl.toUpperCase()]?.t?' · '+C[fl.toUpperCase()].t:''}`,C[fl.toUpperCase()]?.w,fl])}
  return l.map(([k,t,w,fc])=>{const g=T[k];return`<div class="kaartje" style="border:2px solid ${g?'var(--groen)':'var(--rood)'};margin:6px 0"><b>${esc(t)}</b>${w?`<div style="margin-top:4px">🛠 ${esc(w)}</div>`:fc?'<div class="sub">Nog geen stappen (vul in bij Storingscodes › 🛠 Wat te doen)</div>':''}${fc&&!g?`<div class="chips" style="margin-top:6px"><button class="chip" data-a="rvm" data-v="mfc:${esc(fc)}">📷 Foto van het scherm</button></div>`:''}${g?`<div class="sub">✓ Gedaan door ${esc(g.wie||'?')} · ${new Date(g.ts).toLocaleString('nl-NL',{weekday:'short',hour:'2-digit',minute:'2-digit'})}</div>`:`<div class="knoppen" style="margin-top:6px"><button class="knop" data-a="rvm" data-v="tk:${esc(k)}">✓ Gedaan</button></div>`}</div>`}).join('')}
function rvLegenHtml(){if(!RV.pl&&!RV.gestart)rvUitCache();const{leeg,vp}=rvVulA(),A=S.rvArchief.d||{},N=S.rvLog.l||{},d=t=>new Date(t).toLocaleString('nl-NL',{weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});
  const stuks=(a,b)=>{let n=0,ok=0;for(const[k,x]of Object.entries(A)){const t=new Date(k+'T12:00').getTime();if(t>a&&t<b){n+=x.n.b+x.n.s+x.n.g;ok=1}}return ok?n:null};
  const L=leeg.map((x,i)=>({...x,dg:i?(x.ts-leeg[i-1].ts)/864e5:null,n:i?stuks(leeg[i-1].ts,x.ts):null})).reverse(),gi=L.filter(x=>x.dg),gn=L.filter(x=>x.n!=null);
  return`<div class="kop"><div class="koprij"><h1>🗑 Bak legen</h1>${info('rvlegen')}</div><p>Automatisch herkend uit de vulling (BiB).</p></div>
  <div class="sectie"><div class="rvtegels" style="margin-top:4px"><div class="rvtegel"><div class="sub">Nu</div><b>${vp?Math.round(vp.nu)+'%':'–'}</b></div><div class="rvtegel"><div class="sub">Gemiddeld</div><b>${gi.length?'elke '+(Math.round(gi.reduce((a,x)=>a+x.dg,0)/gi.length*10)/10).toLocaleString('nl-NL')+' dagen':'–'}</b>${gn.length?`<div class="sub">± ${Math.round(gn.reduce((a,x)=>a+x.n,0)/gn.length)} stuks per bak</div>`:''}</div></div>
   <div class="sub" style="margin-top:8px">📈 ${rvVoorspelTekst()||'Nog geen vulgegevens. Open eerst het Statiegeld-scherm.'}</div></div>
  <div class="sectie menu">${L.length?L.map(x=>`<div class="rij"><div style="padding:10px 6px;width:100%"><div style="display:flex;justify-content:space-between"><b>${d(x.ts)}</b><b>${Math.round(x.voor)}% → ${Math.round(x.na)}%</b></div><div class="sub">${x.dg?(Math.round(x.dg*10)/10).toLocaleString('nl-NL')+' dagen na de vorige keer':'eerste in deze periode'}${x.n!=null?' · ± '+x.n+' stuks':''}</div>${N[x.ts]?`<div>📝 ${esc(N[x.ts].t)}</div>`:''}<button class="knop rand" style="margin-top:6px;padding:6px 12px;min-height:0" data-a="rvm" data-v="ln:${x.ts}">📝 ${N[x.ts]?'Notitie wijzigen':'Notitie'}</button></div></div>`).join(''):'<p class="sub" style="padding:10px">Nog geen keer legen gezien in de laatste 30 dagen.</p>'}</div>`}
const RV_TAR={b:15,s:15,g:25},rvE=c=>'€ '+(c/100).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
function rvWeken(){const A=S.rvArchief.d||{},W={};for(const[k,x]of Object.entries(A)){const d=new Date(k+'T12:00'),m=new Date(d);m.setDate(d.getDate()-((d.getDay()+6)%7));const w=m.toISOString().slice(0,10);
  const o=W[w]||(W[w]={ma:w,dagen:[],k:0,n:{b:0,s:0,g:0},eur:0,uit:0,mis:0,f:0,stmin:0});o.dagen.push([k,x]);o.k+=x.k;o.eur+=x.eur;o.uit+=x.uit;o.mis+=x.mis;o.f+=x.f.length;o.stmin+=x.stmin;for(const s of'bsg')o.n[s]+=x.n[s]}
  return Object.values(W).sort((a,b)=>b.ma.localeCompare(a.ma)).map(o=>({...o,dagen:o.dagen.sort((a,b)=>b[0].localeCompare(a[0])),verw:o.n.b*RV_TAR.b+o.n.s*RV_TAR.s+o.n.g*RV_TAR.g}))}
const rvWkNr=ma=>{const d=new Date(ma+'T12:00');d.setDate(d.getDate()+3);const j=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-j)/864e5-3+((j.getDay()+6)%7))/7)};
function rvArchiefHtml(){const W=rvWeken(),dl=k=>new Date(k+'T12:00').toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'numeric'}),st=x=>x.n.b+x.n.s+x.n.g;RV.awOpen=RV.awOpen||new Set();
  return`<div class="kop"><div class="koprij"><h1>📚 Archief</h1>${info('rvarchief')}</div><p>Per week en per dag · wordt elke nacht bijgewerkt.</p></div>
  ${W.length?W.slice(0,26).map(w=>{const o=RV.awOpen.has(w.ma),z=new Date(w.ma+'T12:00');z.setDate(z.getDate()+6);
   return`<div class="sectie"><button class="regel" data-a="rvm" data-v="aw:${w.ma}" style="width:100%;text-align:left"><div class="groei"><b>Week ${rvWkNr(w.ma)} · ${dl(w.ma)} – ${dl(z.toISOString().slice(0,10))}</b><div class="sub">${w.k} klanten · ${st(w)} stuks (${w.n.b} blik, ${w.n.s} klein, ${w.n.g} groot) · ${w.f?w.f+(w.f===1?' storing':' storingen')+' ('+rvDuur(w.stmin)+')':'geen storingen'}</div></div><span class="pijl">${o?'▾':'›'}</span></button>
    <div class="rvtegels" style="margin-top:6px"><div class="rvtegel"><div class="sub">Aan klanten uitbetaald</div><b>${rvE(w.uit)}</b></div><div class="rvtegel" ${w.mis?'style="border-color:var(--rood)"':''}><div class="sub">Mislukte betalingen</div><b ${w.mis?'style="color:var(--rood)"':''}>${w.mis}</b></div></div>
    ${o?`<div style="margin-top:6px">${w.dagen.map(([k,x])=>`<div class="rij"><div style="padding:6px 4px;width:100%;display:flex;justify-content:space-between;gap:8px"><span><b>${dl(k)}</b> <span class="sub">${x.k} kl · ${st(x)} st${x.f.length?' · ⚠️ '+x.f.map(f=>esc(f[0])).join(', '):''}${x.mis?' · <span style="color:var(--rood)">'+x.mis+' mislukt</span>':''}</span></span><b>${rvE(x.uit)}</b></div>${rvMisL({dagen:[[k,x]]}).map(r=>`<div class="sub" style="padding:0 4px 6px;color:var(--rood)">❌ ${r.t} · ${rvE(r.c)}${r.r?' · '+esc(r.r):''}${r.f?' · storing '+esc(r.f):''}</div>`).join('')}</div>`).join('')}</div>`:''}
    <div class="knoppen" style="margin-top:6px"><button class="knop rand" data-a="rvm" data-v="awpdf:${w.ma}">📤 Weekrapport PDF</button></div></div>`}).join(''):'<p class="sub" style="margin:0 16px">Het archief is nog leeg. De server vult het bij de volgende meldingsronde (30 dagen terug).</p>'}`}
// 10.137: mislukte betalingen per dag (x.m = [[startminuut, centen, reden]]) met storing die op dat moment liep
const rvMisL=w=>w.dagen.slice().reverse().flatMap(([k,x])=>(x.m||[]).map(([mn,c,r])=>({d:new Date(k+'T12:00').toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'numeric'}),t:String(Math.floor(mn/60)).padStart(2,'0')+':'+String(mn%60).padStart(2,'0'),c,r:({cancelled:'geannuleerd',canceled:'geannuleerd',timeout:'time-out',failed:'mislukt',expired:'verlopen'})[String(r).toLowerCase()]||r,f:(x.f||[]).filter(f=>{const s=f[3]??f[1]*60;return mn>=s-5&&mn<=s+f[2]+5}).map(f=>f[0]).join(', ')})));
async function rvWeekPdf(ma){const w=rvWeken().find(x=>x.ma===ma);if(!w)return;toast('PDF maken…');try{await laadPdf();const{jsPDF}=window.jspdf,doc=new jsPDF(),C=rvCodes(),st=x=>x.n.b+x.n.s+x.n.g,z=new Date(ma+'T12:00');z.setDate(z.getDate()+6);
  doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(`Weekrapport statiegeld-automaat – week ${rvWkNr(ma)}`,14,18);doc.setFont('helvetica','normal');doc.setFontSize(10);
  doc.text(`${winkelNaam()} · ${new Date(ma+'T12:00').toLocaleDateString('nl-NL')} t/m ${z.toLocaleDateString('nl-NL')}`,14,25);
  doc.text(`${w.k} klanten · ${st(w)} stuks (${w.n.b} blik, ${w.n.s} klein, ${w.n.g} groot) · aan klanten uitbetaald ${rvE(w.uit)}`,14,31);
  doc.text(`Storingen: ${w.f?w.f+' ('+rvDuur(w.stmin)+')':'geen'} · mislukte betalingen: ${w.mis||'geen'}`,14,37);
  doc.autoTable({startY:42,margin:{left:10,right:10},theme:'striped',headStyles:{fillColor:[241,125,4]},styles:{fontSize:9,cellPadding:1.6},head:[['Dag','Klanten','Blik','Klein','Groot','Uitbetaald','Mislukt','Storingen']],
   body:w.dagen.slice().reverse().map(([k,x])=>[new Date(k+'T12:00').toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'numeric'}),x.k,x.n.b,x.n.s,x.n.g,rvE(x.uit),x.mis||'',x.f.map(f=>`${f[0]} ${String(f[1]).padStart(2,'0')}u (${f[2]} min)`).join(', ')])});
  const MI=rvMisL(w);if(MI.length||w.mis)doc.autoTable({startY:doc.lastAutoTable.finalY+6,margin:{left:10,right:10},theme:'striped',headStyles:{fillColor:[200,40,40]},styles:{fontSize:9,cellPadding:1.6},head:[['Mislukte betaling','Tijd','Bedrag','Reden','Storing op dat moment']],body:MI.length?MI.map(r=>[r.d,r.t,rvE(r.c),r.r||'–',r.f||'–']):[['Details komen na de nacht van de update','','','','']]});
  const fs=w.dagen.flatMap(([k,x])=>x.f.map(f=>f[0]));if(fs.length){const t={};for(const c of fs)t[c]=(t[c]||0)+1;doc.autoTable({startY:doc.lastAutoTable.finalY+6,margin:{left:10,right:10},theme:'plain',styles:{fontSize:9},head:[['Code','Aantal','Uitleg']],body:Object.entries(t).sort((a,b)=>b[1]-a[1]).map(([c,n])=>[c,n,C[c]?.t||''])})}
  const fl=new File([doc.output('blob')],`weekrapport-statiegeld-week${rvWkNr(ma)}.pdf`,{type:'application/pdf'});
  try{if(navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:fl.name});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(fl);a.download=fl.name;a.click()}catch(e){toast('PDF lukt niet: '+(e.message||e))}}
function rvAnalyseHtml(){const A=Object.entries(S.rvArchief.d||{});if(!A.length)return`<div class="kop"><div class="koprij"><h1>📈 Analyse</h1>${info('rvanalyse')}</div></div><p class="sub" style="margin:0 16px">Nog geen archief. Kom morgen terug.</p>`;
  const WD=['ma','di','wo','do','vr','za','zo'],wd=Array.from({length:7},()=>({n:0,k:0,s:0})),uur=Array(24).fill(0),fu=Array(24).fill(0),fc={};
  for(const[k,x]of A){const i=(new Date(k+'T12:00').getDay()+6)%7;wd[i].n++;wd[i].k+=x.k;wd[i].s+=x.n.b+x.n.s+x.n.g;(x.u||[]).forEach((v,h)=>uur[h]+=v);for(const[c,h,m]of x.f||[]){fu[h]++;const o=fc[c]||(fc[c]={n:0,m:0});o.n++;o.m+=m}}
  const bars=(l,lab,vn)=>{const mx=Math.max(1e-9,...l);return`<div class="rvgraf">${l.map((v,i)=>`<div class="rvb"><b>${v?vn(v):''}</b><span style="height:${v/mx*100}%"></span><i>${lab(i)}</i></div>`).join('')}</div>`};
  const gk=wd.map(x=>x.n?x.k/x.n:0),gs=wd.map(x=>x.n?x.s/x.n:0),gu=uur.map(v=>v/A.length),r1=v=>Math.round(v),top=a=>a.indexOf(Math.max(...a)),h0=uur.findIndex(v=>v>0),h1=23-[...uur].reverse().findIndex(v=>v>0),hs=h0<0?[]:gu.slice(h0,h1+1);
  return`<div class="kop"><div class="koprij"><h1>📈 Analyse</h1>${info('rvanalyse')}</div><p>Uit ${A.length} dagen archief.</p></div>
  <div class="sectie"><b>Per weekdag</b><div class="sub">Drukste dag: <b>${WD[top(gs)]}</b> · gemiddeld ${r1(Math.max(...gs))} stuks en ${r1(Math.max(...gk))} klanten</div>${bars(gs,i=>WD[i],r1)}<div class="sub">Gemiddeld aantal stuks per dag</div></div>
  ${hs.length?`<div class="sectie"><b>Per uur</b><div class="sub">Drukste uur: <b>${h0+top(hs)}:00–${h0+top(hs)+1}:00</b></div>${bars(hs,i=>(h0+i)%2?'':h0+i,v=>v>=10?r1(v):Math.round(v*10)/10)}<div class="sub">Gemiddeld aantal stuks per uur</div></div>`:''}
  <div class="sectie"><b>Storingen</b>${Object.keys(fc).length?`<div class="sub">Meeste storingen rond <b>${top(fu)}:00</b></div>${bars(fu,i=>i%3?'':i,v=>v)}${Object.entries(fc).sort((a,b)=>b[1].n-a[1].n).map(([c,o])=>`<div class="rij"><div style="padding:6px 4px;width:100%;display:flex;justify-content:space-between"><span><b>${esc(c)}</b> <span class="sub">${esc(rvCodes()[c]?.t||'')}</span></span><span>${o.n}× · ${rvDuur(o.m)}</span></div></div>`).join('')}`:'<div class="sub">✓ Geen storingen in het archief.</div>'}</div>`}
const rvGrafSoort=k=>{const c=String(k||'').replace(/^popitin_placement_[0-9a-f]+_?/i,'');return/^kpi_/.test(c)?'tel':/^live_(battery|network|fill)$/.test(c)?'pct':c==='live_faults'?'storing':null};
const rvGNum=(k,v)=>{const c=String(k).replace(/^popitin_placement_[0-9a-f]+_?/i,'');return rvGrafSoort(k)==='pct'?Math.round(v)+'%':/_cents$/.test(c)?'€ '+(v/100).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2}):(Math.round(v*10)/10).toLocaleString('nl-NL')};
/* 10.134: pilot-logboek – meldingen van personeel (S.rvLog.p, gesynct in rvlog; foto in S.notfotos 'rvp…'), verbeterlijst met status, terugkerende codes uit het archief, pilotrapport per week (PDF) */
const RV_PS=[['geweigerd','🚫','Goed product geweigerd'],['vast','🧱','Vastgelopen / hapert'],['betaling','💳','Betaling / uitbetaling'],['bak','🗑','Bak / vulling'],['scherm','🖥','Scherm / bediening'],['anders','❓','Anders']],RV_ST={open:['🔴','Open'],gemeld:['📨','Gemeld bij Popitin'],opgelost:['✅','Opgelost']};
const rvP=()=>S.rvLog.p=isObj(S.rvLog.p)?S.rvLog.p:{};
function rvAutoP(){const A=S.rvArchief.d||{},t={},grens=iso(new Date(Date.now()-30*864e5));for(const[k,x]of Object.entries(A))if(k>=grens)for(const[c,,m]of x.f||[]){const o=t[c]||(t[c]={n:0,m:0,ts:0});o.n++;o.m+=m;o.ts=Math.max(o.ts,new Date(k+'T12:00').getTime())}
  /* 10.138: vast pilotpunt geweigerd door wegen (uitleg Carlo 1-12-2026), met % geweigerd van de laatste afgeronde week */
  const m0=(d=>{d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)})(new Date()),wk=rvWeekKpi(rvWeken().find(w=>w.ma<m0)),wg={id:'code:weging',auto:1,ts:Date.parse('2026-12-01T13:01:00+01:00'),soort:'geweigerd',t:`Geweigerd door wegen terwijl de klant nog vasthoudt; automaat scant niet opnieuw na loslaten${wk?.rejP!=null?` · ${(Math.round(wk.rejP*10)/10).toLocaleString('nl-NL')}% geweigerd vorige week`:''}`,nt:'Legt een klant het product zachtjes in en laat niet snel los, dan gaat het wegen mis en scant de automaat het artikel niet opnieuw zodra de klant loslaat. Graag pas wegen na loslaten, of opnieuw wegen en scannen.'};
  return[wg,...Object.entries(t).filter(([,o])=>o.n>=3).map(([c,o])=>({id:'code:'+c,auto:1,ts:o.ts,soort:'storing',code:c,t:`Terugkerende storing ${c}${rvCodes()[c]?.t?' – '+rvCodes()[c].t:''} · ${o.n}× in 30 dagen · ${rvDuur(o.m)} stil`}))]}
function rvPLijst(){const P=rvP(),L=Object.entries(P).filter(([id])=>!id.startsWith('code:')).map(([id,x])=>({id,...x}));for(const a of rvAutoP())L.push({...a,...(P[a.id]||{})});return L.sort((a,b)=>b.ts-a.ts)}
function rvMeldHtml(){const M=RV.mf=RV.mf||{soort:'',t:'',foto:null},fl=M.code||String(rvW(RV.pl).live_faults??'').trim();
  return`<div class="kop"><div class="koprij"><h1>⚠️ Probleem melden</h1>${info('rvmeld')}</div><p>Statiegeld-automaat · gaat in het pilot-logboek.</p></div>
  <div class="sectie"><b>Wat is er?</b><div class="chips" style="margin:8px 0;flex-wrap:wrap">${RV_PS.map(([k,i,n])=>`<button class="chip ${M.soort===k?'aan':''}" data-a="rvm" data-v="ms:${k}">${i} ${n}</button>`).join('')}</div>
   <b>Wat gebeurde er?</b><textarea id="rvMeldT" rows="4" maxlength="500" style="width:100%;margin-top:6px" placeholder="Bv. klant had 3 blikjes, alle 3 geweigerd. Blik was niet gedeukt.">${esc(M.t)}</textarea>
   <div style="margin-top:8px">${M.foto?`<img src="${veiligSrc(M.foto)}" alt="Foto" style="max-width:100%;border-radius:10px"><div class="knoppen"><button class="knop rand" data-a="rvm" data-v="mfweg">Foto weghalen</button></div>`:`<label class="knop rand" style="display:inline-block">📷 Foto toevoegen<input type="file" id="rvMeldF" accept="image/*" style="display:none"></label>`}</div>
   <div class="sub" style="margin-top:8px">Tijd (${new Date().toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})})${fl?' en storingscode '+esc(fl):''} gaan er vanzelf bij.</div>
   <div class="knoppen" style="margin-top:10px"><button class="knop" data-a="rvm" data-v="mopslaan">✓ Melden</button></div></div>`}
function rvMeldOpslaan(){const M=RV.mf||{},t=(document.getElementById('rvMeldT')?.value||M.t||'').trim();if(!M.soort)return toast('Kies eerst wat er is');if(!t&&!M.foto)return toast('Schrijf kort wat er gebeurde');
  const id='p'+Date.now().toString(36),P=rvP();let foto=null;if(M.foto){foto='rvp'+id;S.notfotos[foto]=M.foto}
  const cd=M.code||String(rvW(RV.pl).live_faults??'').trim()||'';P[id]={ts:Date.now(),wie:ik()?.naam||'',soort:M.soort,t:(t||`Foto van het scherm${cd?' bij storing '+cd:''}`).slice(0,500),code:cd,foto,st:'open'};RV.mf=null;bewaar();toast('✓ Gemeld in het pilot-logboek');sub='rvpilot';render()}
// 10.136: cijfers alleen binnen openingstijden (RV_OPEN, uren per weekdag), stilstand = storingen + offline (samen geteld per minuut), volle bak (bin) apart
const RV_OPEN={0:[12,17],1:[8,19],2:[8,19],3:[8,19],4:[8,19],5:[8,19],6:[8,18]};
function rvDagKpi(k,x){const[a,b]=RV_OPEN[new Date(k+'T12:00').getDay()],M=new Uint8Array(1440),zet=(s,m)=>{for(let i=Math.max(0,s);i<Math.min(1440,s+m);i++)M[i]=1};
  for(const f of x.f||[])zet(f[3]??f[1]*60,f[2]);for(const o of x.o||[])zet(o[0],o[1]);let st=0;for(let i=a*60;i<b*60;i++)st+=M[i];return{open:(b-a)*60,st,bin:Math.min(x.bin||0,(b-a)*60)}}
function rvWeekKpi(w){if(!w)return null;let open=0,stO=0,bin=0,rej=0,lang=null;for(const[k,x]of w.dagen){const d=rvDagKpi(k,x);open+=d.open;stO+=d.st;bin+=d.bin;rej+=x.rej||0;for(const f of x.f||[])if(!lang||f[2]>lang[2])lang=f}
  const st=w.n.b+w.n.s+w.n.g;return{dg:w.dagen.length,st,f:w.f,besch:open?Math.max(0,100-stO/open*100):null,stO,bin,per1000:st?w.f/st*1000:null,mtbf:w.f?(open-stO)/60/w.f:null,mttr:w.f?w.stmin/w.f:null,lang,rejP:st+rej?rej/(st+rej)*100:null,rej,mis:w.mis,k:w.k,offline:w.dagen.some(([,x])=>x.o)}}
function rvSamenvat(k,v,w){if(!k)return[];const pc=x=>(Math.round(x*10)/10).toLocaleString('nl-NL'),fc={};for(const[,x]of w.dagen)for(const[c,,m]of x.f||[]){const o=fc[c]||(fc[c]={n:0,m:0});o.n++;o.m+=m}
  const top=Object.entries(fc).sort((a,b)=>b[1].m-a[1].m)[0],L=rvPLijst().filter(x=>(x.st||'open')!=='opgelost'),C=rvCodes();
  return[k.besch==null?'Nog geen cijfers.':`Beschikbaar ${pc(k.besch)}% tijdens openingstijden${v?.besch!=null?` (vorige week ${pc(v.besch)}%): ${Math.abs(k.besch-v.besch)<0.5?'gelijk':k.besch>v.besch?'beter 🟢':'slechter 🔴'}`:''}.`,
   top?`Grootste probleem: ${top[0]}${C[top[0]]?.t?' ('+C[top[0]].t+')':''} – ${top[1].n}× samen ${rvDuur(top[1].m)} stil.`:'Geen storingen deze week. ✓',
   L.length?`Open punten: ${L.length} (${L.filter(x=>x.st==='gemeld').length} gemeld bij Popitin).`:'Geen open punten. ✓']}
function rvTrendHtml(W){const R=W.slice(0,8).reverse().map(w=>[rvWkNr(w.ma),rvWeekKpi(w)]);if(R.length<2)return'';const mx=Math.max(1,...R.map(r=>r[1].per1000||0)),bar=(h,kl,t)=>`<div title="${t}" style="height:${Math.max(2,h)}px;background:${kl};border-radius:3px 3px 0 0"></div>`;
  const rij=(n,f)=>`<div class="sub" style="margin-top:6px">${n}</div><div style="display:flex;gap:4px;align-items:flex-end;height:48px">${R.map(([nr,k])=>`<div style="flex:1">${f(k,nr)}</div>`).join('')}</div>`;
  return`<div style="margin-top:8px"><b>📈 Trend (${R.length} weken)</b>${rij('Beschikbaar tijdens openingstijden (80–100%)',(k,nr)=>bar(Math.max(0,(k.besch??0)-80)*2.3,k.besch>=98?'var(--groen)':k.besch>=90?'var(--oranje)':'var(--rood)',`wk ${nr}: ${Math.round(k.besch??0)}%`))}${rij('Storingen per 1.000 inworpen',(k,nr)=>bar((k.per1000||0)/mx*46,'var(--rood)',`wk ${nr}: ${Math.round((k.per1000||0)*10)/10}`))}
  <div style="display:flex;gap:4px">${R.map(([nr])=>`<div class="sub" style="flex:1;text-align:center">${nr}</div>`).join('')}</div></div>`}
function rvPilotHtml(){const L=rvPLijst(),WA=rvWeken(),m0=(d=>{d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)})(new Date()),W=WA.filter(w=>w.ma<m0),k=rvWeekKpi(W[0]),v=rvWeekKpi(W[1]),pc=x=>x==null?'–':(Math.round(x*10)/10).toLocaleString('nl-NL'),
  d=t=>new Date(t).toLocaleString('nl-NL',{weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}),ic=s=>(RV_PS.find(x=>x[0]===s)||['','⚠️'])[1];RV.pOpen=RV.pOpen||new Set();
  const tg=(n,a,b,goed,eh='')=>`<div class="rvtegel"><div class="sub">${n}</div><b>${pc(a)}${eh}</b>${b!=null&&a!=null&&a!==b?`<div class="sub">${(a>b)===goed?'🟢':'🔴'} vorige week ${pc(b)}${eh}</div>`:''}</div>`;
  const rij=x=>{const s=x.st||'open',o=RV.pOpen.has(x.id);return`<div class="rij" style="border-left:4px solid ${s==='opgelost'?'var(--groen)':s==='gemeld'?'var(--oranje)':'var(--rood)'}"><div style="padding:8px 6px;width:100%"><button class="regel" data-a="rvm" data-v="po:${esc(x.id)}" style="width:100%;text-align:left;padding:0"><div class="groei"><b>${ic(x.soort)} ${esc(x.t)}</b><div class="sub">${RV_ST[s][0]} ${RV_ST[s][1]}${x.gm&&s!=='open'?' '+new Date(x.gm).toLocaleDateString('nl-NL'):''} · ${x.auto?'automatisch':esc(x.wie||'?')+' · '+d(x.ts)}${x.code&&!x.auto?' · code '+esc(x.code):''}</div></div><span class="pijl">${o?'▾':'›'}</span></button>
   ${o?`${x.foto&&S.notfotos[x.foto]?`<img src="${veiligSrc(S.notfotos[x.foto])}" alt="Foto" data-a="rvm" data-v="pf:${esc(x.foto)}" style="max-width:160px;border-radius:8px;margin-top:6px">`:''}${x.nt?`<div style="margin-top:6px">📝 ${esc(x.nt)}</div>`:''}
   <div class="chips" style="margin-top:6px;flex-wrap:wrap">${s!=='gemeld'?`<button class="chip" data-a="rvm" data-v="pst:gemeld:${esc(x.id)}">📨 Gemeld</button>`:''}${s!=='opgelost'?`<button class="chip" data-a="rvm" data-v="pst:opgelost:${esc(x.id)}">✅ Opgelost</button>`:''}${s!=='open'?`<button class="chip" data-a="rvm" data-v="pst:open:${esc(x.id)}">🔴 Weer open</button>`:''}<button class="chip" data-a="rvm" data-v="pnt:${esc(x.id)}">📝 Notitie</button>${!x.auto&&kanBeheren()?`<button class="chip" data-a="rvm" data-v="pweg:${esc(x.id)}">🗑</button>`:''}</div>`:''}</div></div>`};
  const grp=s=>L.filter(x=>(x.st||'open')===s);
  return`<div class="kop"><div class="koprij"><h1>🧪 Pilot-logboek</h1>${info('rvpilot')}</div><p>Problemen vastleggen, opvolgen en elke week rapporteren aan Popitin.</p></div>
  <div class="knoppen" style="margin:0 16px 8px"><button class="knop" data-a="rvm" data-v="naar:rvmeld">⚠️ Probleem melden</button></div>
  ${k?`<div class="sectie" style="border-left:4px solid var(--oranje)"><b>📝 Kort gezegd (week ${rvWkNr(W[0].ma)})</b>${rvSamenvat(k,v,W[0]).map(t=>`<div style="margin-top:4px">${esc(t)}</div>`).join('')}</div>`:''}
  <div class="sectie"><div style="display:flex;justify-content:space-between"><b>📊 Pilotcijfers ${W[0]?'week '+rvWkNr(W[0].ma)+' (afgerond)':''}</b><span class="sub">${k?k.dg+' dagen':''}</span></div>
   ${k?`<div class="rvtegels k3" style="margin-top:6px">${tg('Beschikbaar (open)',k.besch,v?.besch,true,'%')}${tg('Storingen per 1.000',k.per1000,v?.per1000,false)}${tg('Uren tussen storingen',k.mtbf,v?.mtbf,true)}${tg('Storingen',k.f,v?.f,false)}${tg('Min. tot opgelost (gem.)',k.mttr,v?.mttr,false)}${tg('Geweigerd',k.rejP,v?.rejP,false,'%')}${tg('Stil door storing (min)',k.stO,v?.stO,false)}${tg('Stil door volle bak (min)',k.bin,v?.bin,false)}${tg('Afgehaakt (betaling mislukt)',k.mis,v?.mis,false)}</div>
   <div class="sub" style="margin-top:6px">${k.lang?`Langste storing: ${esc(k.lang[0])} ${rvDuur(k.lang[2])}`:''}${k.offline?'':' · offline-tijd telt mee na de nacht van de update'} · ${k.k} klanten</div>${rvTrendHtml(W)}
   <div class="chips" style="margin-top:8px;flex-wrap:wrap">${WA.slice(0,4).map(w=>`<button class="chip" data-a="rvm" data-v="ppdf:${w.ma}">📤 Pilotrapport wk ${rvWkNr(w.ma)}${w.ma>=m0?' (tot nu)':''}</button>`).join('')}</div>`:'<p class="sub">Nog geen archief; de cijfers komen na de eerste nacht.</p>'}</div>
  ${['open','gemeld','opgelost'].map(s=>{const g=grp(s);return g.length?`<div class="sectie menu"><div class="karkop"><b>${RV_ST[s][0]} ${RV_ST[s][1]} (${g.length})</b></div>${g.slice(0,s==='opgelost'?20:60).map(rij).join('')}</div>`:''}).join('')||'<p class="sub" style="margin:0 16px">Nog geen problemen gemeld. ✓</p>'}`}
async function rvPilotPdf(ma){const W=rvWeken(),i=W.findIndex(x=>x.ma===ma),w=W[i];if(!w)return;const k=rvWeekKpi(w),v=rvWeekKpi(W[i+1]),L=rvPLijst(),C=rvCodes(),z=new Date(ma+'T12:00');z.setDate(z.getDate()+6);const van=new Date(ma+'T00:00').getTime(),tot=z.getTime()+12*36e5;
  toast('Pilotrapport maken…');try{await laadPdf();const{jsPDF}=window.jspdf,doc=new jsPDF(),pc=x=>x==null?'–':(Math.round(x*10)/10).toLocaleString('nl-NL'),pl=(a,b,eh='')=>`${pc(a)}${eh}${b!=null?` (vorige week ${pc(b)}${eh})`:''}`;
  doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(`Pilotrapport statiegeld-automaat – week ${rvWkNr(ma)}`,14,18);doc.setFont('helvetica','normal');doc.setFontSize(10);
  doc.text(`${winkelNaam()} · ${new Date(ma+'T12:00').toLocaleDateString('nl-NL')} t/m ${z.toLocaleDateString('nl-NL')} · ${rvKort(RV.pl?.naam||'')}`,14,25);
  let y=32;doc.setFont('helvetica','bold');doc.text('Kort gezegd',14,y);doc.setFont('helvetica','normal');for(const t of rvSamenvat(k,v,w)){for(const r of doc.splitTextToSize(t.replace(/\s*[🟢🔴✓]/gu,'').trim(),180)){y+=5;doc.text(r,14,y)}}
  doc.autoTable({startY:y+4,margin:{left:10,right:10},theme:'grid',headStyles:{fillColor:[241,125,4]},styles:{fontSize:9,cellPadding:1.6},head:[['Pilotcijfer','Deze week']],body:[['Beschikbaarheid (openingstijden)',pl(k.besch,v?.besch,'%')],['Stilstand door storing/offline (open)',k.stO?rvDuur(k.stO):'geen'],['Stilstand door volle bak (winkel)',k.bin?rvDuur(k.bin):'geen'],['Gem. tijd tot opgelost',k.mttr==null?'–':rvDuur(Math.round(k.mttr))],['Langste storing',k.lang?`${k.lang[0]} ${rvDuur(k.lang[2])}`:'–'],['Geweigerde inworpen',k.rejP==null?'–':`${pl(k.rejP,v?.rejP,'%')} (${k.rej})`],['Storingen',pl(k.f,v?.f)],['Storingen per 1.000 inworpen',pl(k.per1000,v?.per1000)],['Uren tussen storingen (gem.)',pl(k.mtbf,v?.mtbf)],['Stilstand door storingen (24/7)',rvDuur(w.stmin)],['Afgehaakt: mislukte betalingen',pl(k.mis,v?.mis)],['Klanten / stuks',`${w.k} / ${k.st} (${w.n.b} blik, ${w.n.s} klein, ${w.n.g} groot)`]]});
  const fc={};for(const[,x]of w.dagen)for(const[c,,m]of x.f||[]){const o=fc[c]||(fc[c]={n:0,m:0});o.n++;o.m+=m}
  if(Object.keys(fc).length)doc.autoTable({startY:doc.lastAutoTable.finalY+5,margin:{left:10,right:10},theme:'striped',headStyles:{fillColor:[241,125,4]},styles:{fontSize:9,cellPadding:1.6},head:[['Storingscode','Aantal','Stilstand','Uitleg']],body:Object.entries(fc).sort((a,b)=>b[1].n-a[1].n).map(([c,o])=>[c,o.n,rvDuur(o.m),C[c]?.t||'(uitleg graag van Popitin)'])});
  const TR=W.slice(i,i+8).map(x=>[rvWkNr(x.ma),rvWeekKpi(x)]);if(TR.length>1)doc.autoTable({startY:doc.lastAutoTable.finalY+5,margin:{left:10,right:10},theme:'striped',headStyles:{fillColor:[241,125,4]},styles:{fontSize:9,cellPadding:1.6},head:[['Trend: week','Beschikbaar','Storingen','Per 1.000','Stil volle bak']],body:TR.map(([n,q])=>[n,pc(q.besch)+'%',q.f,pc(q.per1000),rvDuur(q.bin)])});
  const top=L.filter(x=>(x.st||'open')!=='opgelost').slice(0,5),nw=L.filter(x=>!x.auto&&x.ts>=van&&x.ts<tot);
  if(top.length)doc.autoTable({startY:doc.lastAutoTable.finalY+5,margin:{left:10,right:10},theme:'striped',headStyles:{fillColor:[241,125,4]},styles:{fontSize:9,cellPadding:1.6},head:[['Openstaand probleem','Status','Notitie']],body:top.map(x=>[x.t,RV_ST[x.st||'open'][1],x.nt||''])});
  if(nw.length)doc.autoTable({startY:doc.lastAutoTable.finalY+5,margin:{left:10,right:10},theme:'striped',headStyles:{fillColor:[241,125,4]},styles:{fontSize:9,cellPadding:1.6},head:[['Gemeld door winkel','Soort','Wat','Code','Foto','Status']],body:nw.map(x=>[new Date(x.ts).toLocaleString('nl-NL',{weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}),(RV_PS.find(y=>y[0]===x.soort)||[,,'?'])[2],x.t,x.code||'',x.foto?'ja':'',RV_ST[x.st||'open'][1]])});
  const fl=new File([doc.output('blob')],`pilotrapport-statiegeld-week${rvWkNr(ma)}.pdf`,{type:'application/pdf'});
  try{if(navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:fl.name});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(fl);a.download=fl.name;a.click()}catch(e){toast('PDF lukt niet: '+(e.message||e))}}
document.addEventListener('change',e=>{if(e.target.id==='rvMeldF'&&e.target.files?.[0]){const t=document.getElementById('rvMeldT')?.value;verkleinNaar(e.target.files[0],1000,u=>{RV.mf={...(RV.mf||{}),foto:u,t:t??RV.mf?.t};render()})}});
function rvKopie(){const P=RV.pl||{},kort=v=>String(typeof v==='object'?JSON.stringify(v):v??'').slice(0,400),t=JSON.stringify({versie:APP_BOUW,plaatsing:P.naam,live:Object.fromEntries(Object.entries(P.live||{}).map(([k,a])=>[k,kort(a?.[0]?.value)])),transacties:(P.evL||[]).slice(0,4).map(x=>kort(x.value)),storingen:(P.fltL||[]).slice(0,8).map(x=>kort(x.value)),apparaat:RV.ap?.s===200?Object.fromEntries(Object.entries(RV.ap.w||{}).map(([k,v])=>[k,kort(v?.value)])):'geen ('+(RV.ap?.s??'?')+')',codes:rvCodes(),winkel:Object.keys(RV.laatste||{})},null,1);
  (navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>toast('✓ Gekopieerd – plak het in de chat met Claude'),()=>{prompt('Kopieer deze tekst:',t)})}
document.addEventListener('change',e=>{if(e.target.id==='rvDatum'&&RV.pl&&e.target.value){const d=new Date(e.target.value+'T12:00'),h=new Date();h.setHours(12,0,0,0);RV.pl.per=String(Math.min(30,Math.max(0,Math.round((h-d)/864e5))));rvLaad('pl')}});
function rvKlik(v){const i=v.indexOf(':'),c=i<0?v:v.slice(0,i),k=i<0?'':v.slice(i+1);
  if(c==='kies'){RV.id=k;RV.laatste=null;RV.graf=null;RV.ov=null;return rvLaad('laatste')}if(c==='ovp'){RV.ovp=k;return render()}if(c==='plp'&&RV.pl){RV.pl.per=k;return rvLaad('pl')}if(c==='pld'&&RV.pl){const n=RV.pl.per==='7'?0:+RV.pl.per||0;RV.pl.per=String(Math.min(30,Math.max(0,n+(+k))));return rvLaad('pl')}if(c==='ververs'){RV.ovT=0;return rvLaad('lijst')}if(c==='kl'){RV.kOpen=RV.kOpen||new Set();RV.kOpen.has(k)?RV.kOpen.delete(k):RV.kOpen.add(k);return rvPlTeken()}if(c==='tk'){const T=S.rvLog.t=isObj(S.rvLog.t)?S.rvLog.t:{};T[k]={wie:ik()?.naam||'',ts:Date.now()};if(k.startsWith('st:')&&!confirm('Is de storing opgelost?')){const P=rvP(),cd=k.split(':')[1];P['p'+Date.now().toString(36)]={ts:Date.now(),wie:ik()?.naam||'',soort:'vast',t:`Storing ${cd} niet zelf op te lossen – Popitin bellen`,code:cd,st:'open'};toast('Staat in het pilot-logboek: Popitin bellen')}else toast('✓ Genoteerd');bewaar();return render()}if(c==='ln'){const N=S.rvLog.l=isObj(S.rvLog.l)?S.rvLog.l:{},t=prompt('Notitie bij dit legen (wie, bijzonderheden)',N[k]?.t||'');if(t==null)return;if(t.trim())N[k]={t:t.trim().slice(0,300),wie:ik()?.naam||''};else delete N[k];bewaar();return render()}if(c==='aw'){RV.awOpen=RV.awOpen||new Set();RV.awOpen.has(k)?RV.awOpen.delete(k):RV.awOpen.add(k);return render()}if(c==='awpdf')return rvWeekPdf(k);if(c==='stl')return rvStLaad(+k);if(c==='stn')return rvStNotitie(k);if(c==='stpdf')return rvStPdf();if(c==='wtd'){const L=rvCodes(),o=L[k]||{n:0,ts:0},t=prompt('Wat te doen bij '+k+'? (stappen voor het personeel)',o.w||'');if(t==null)return;L[k]={...o,w:t.trim().slice(0,300)};rvCodesZet(L);return render()}if(c==='kopie')return rvKopie();if(c==='code')return rvCodeZet(k==='+'?prompt('Welke code? (bv. PP04)'):k);if(c==='verken')return RV.vk?(RV.vk=null,render()):rvLaad('verken');
  if(c==='mfc'){RV.mf={soort:'vast',t:'',code:k,foto:null};deel='statiegeld';tab='meer';sub='rvmeld';return render()}if(c==='ms'){RV.mf={...(RV.mf||{}),soort:k,t:document.getElementById('rvMeldT')?.value??RV.mf?.t??''};return render()}if(c==='mfweg'){RV.mf={...(RV.mf||{}),foto:null,t:document.getElementById('rvMeldT')?.value??''};return render()}if(c==='mopslaan')return rvMeldOpslaan();
  if(c==='po'){RV.pOpen=RV.pOpen||new Set();RV.pOpen.has(k)?RV.pOpen.delete(k):RV.pOpen.add(k);return render()}if(c==='pf'){const f=S.notfotos[k];if(f)toonFoto(f);return}if(c==='ppdf')return rvPilotPdf(k);
  if(c==='pst'||c==='pnt'||c==='pweg'){const[st,id]=c==='pst'?[k.split(':')[0],k.split(':').slice(1).join(':')]:[null,k],P=rvP(),A=rvAutoP().find(x=>x.id===id),o=P[id]||(P[id]=A?{ts:A.ts,soort:'storing',t:A.t,code:A.code,st:'open',auto:1}:{});
   if(c==='pweg'){if(!confirm('Deze melding verwijderen?'))return;if(o.foto)S.notfotos[o.foto]=null;delete P[id]}else if(c==='pnt'){const t=prompt('Notitie (bv. wat Popitin zei of deed)',o.nt||'');if(t==null)return;o.nt=t.trim().slice(0,500)}else{o.st=st;if(st==='gemeld')o.gm=Date.now();if(st==='opgelost')o.op=Date.now()}bewaar();return render()}
  if(c==='naar'){deel='statiegeld';tab='meer';sub=k;return render()}if(c==='graf'){if(!rvGrafSoort(k))return;RV.graf=RV.graf===k?null:k;RV.reeks=null;if(!RV.graf)return render()}if(c==='per')RV.per=k;if(c==='som')RV.som=k;rvLaad('graf')}
function rvmHtml(){if(!RV.gestart){RV.gestart=1;rvUitCache();setTimeout(()=>rvLaad('lijst'))}rvLive();
  const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'net nu':m<60?m+' min geleden':m<1440?Math.round(m/60)+' uur geleden':Math.round(m/1440)+' dagen geleden'},nf=x=>(Math.round(x*100)/100).toLocaleString('nl-NL'),kn=(c,l,a)=>`<div class="chips" style="margin:6px 0">${l.map(([k,n])=>`<button class="chip ${a===k?'aan':''}" data-a="rvm" data-v="${c}:${esc(k)}">${n}</button>`).join('')}</div>`;
  let h=`<div class="kop"><div class="koprij"><h1>♻️ Statiegeld-automaat</h1>${info('rvm')}</div><p>${rvDeelT()==='g'?'Gegevens: cijfers, klanten en grafieken.':'Live van de automaat bij Popitin. Alleen lezen.'}</p></div>`;
  if(RV.fout)h+=`<div class="kaartje" style="border:2px solid var(--rood,#c0392b)">⚠️ ${esc(RV.fout)}</div>`;if(RV.bezig)h+=`<p class="sub">${RV.lijst?'↻ Bijwerken…':'Ophalen…'}</p>`;
  if(RV.lijst&&!RV.lijst.length)h+='<p>Geen automaten gevonden bij deze sleutel.</p>';
  /* 10.109: geen knopjes per automaat/plaatsing meer (verwarrend); scherm toont altijd winkel + nieuwste plaatsing */
  const T=rvDeelT();if(T==='l'){if(RV.pl)h+=rvPlHtml();else if(!RV.bezig&&!RV.fout)h+='<p class="sub">Ophalen…</p>';return h}
  h+=rvKortHtml();if(RV.pl)h+=rvPlHtml();
  if(RV.ov&&!RV.graf)h+=rvOvHtml();
  if(RV.graf){const r=RV.reeks||[],mx=Math.max(1e-9,...r.map(x=>x.value)),tot=r.reduce((t,x)=>t+x.value,0),lab=x=>{const iv=RV.iv||864e5,d=new Date(RV.van!=null?RV.van+Math.floor((x.ts-RV.van)/iv)*iv:x.ts);return RV.iv===36e5?String(d.getHours()):d.getDate()+'/'+(d.getMonth()+1)};
    const pc=rvGrafSoort(RV.graf)==='pct',eh=RV.per==='1'?'uur':'dag',gem=r.length?tot/r.length:0,eu=/_cents$/.test(RV.graf),lb=x=>{const iv=RV.iv||864e5,d=new Date(RV.van!=null?RV.van+Math.floor((x.ts-RV.van)/iv)*iv:x.ts);return RV.iv===36e5?d.getHours()+':00':d.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'numeric'})};
    const vs=(RV.reeks2||[]).map(x=>{const y=r.find(z=>z.ts===x.ts);return{ts:x.ts,v:x.value-(y?y.value:0)}}).filter(x=>x.v>0.5);
    h+=`<div class="sectie" id="rvGraf"><div class="karkop" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>📊 ${esc(rvLees(RV.graf,'')[0])}</b><span class="sub"> · ${pc?'gemiddeld':eu?'bedrag':'aantal'} per ${eh}</span></span><button class="chip" data-a="rvm" data-v="graf:${esc(RV.graf)}" style="background:#fff;color:var(--oranje)">✕ Sluiten</button></div>${kn('per',[['1','Vandaag'],['7','7 dagen'],['30','30 dagen']],RV.per)}
    ${r.length?`<div class="rvgraf">${r.map((x,i)=>`<div class="rvb"><b>${r.length<=12&&x.value?rvGNum(RV.graf,x.value):''}</b><span style="height:${Math.max(0,x.value/mx*100)}%"></span><i>${r.length<=12||i%Math.ceil(r.length/10)===0?lab(x):''}</i></div>`).join('')}</div><p class="sub">${pc?`Gemiddeld <b>${rvGNum(RV.graf,gem)}</b> · hoogste ${rvGNum(RV.graf,mx)}`:`Totaal <b>${rvGNum(RV.graf,tot)}</b> · gemiddeld ${rvGNum(RV.graf,gem)} per ${eh} · hoogste ${rvGNum(RV.graf,mx)}`}</p>${RV.reeks2?(vs.length?vs.map(x=>`<div class="sub" style="color:var(--rood)">⚠️ ${esc(lb(x))} · ${rvGNum(RV.graf,x.v)} niet uitbetaald</div>`).join(''):'<div class="sub">✓ Alles wat is ingeleverd, is ook uitbetaald.</div>'):''}`:RV.bezig?'':'<p class="sub">Geen gegevens in deze periode.</p>'}</div>`}
  if(RV.id&&(RV.laatste||RV.lijst)){const d=RV.lijst?.find(x=>x.id===RV.id),L0=RV.laatste||{},ks=Object.keys(L0).filter(k=>k!=='master_change').sort((a,b)=>rvLees(a,'')[0].localeCompare(rvLees(b,'')[0]));
    const K={};for(const k of ks)K[k.replace(/^popitin_placement_[0-9a-f]+_?/i,'')]=k;const gezien=new Set(),G=[['⚡ Nu',['live_heartbeat','live_battery','live_network','live_fill','live_credit_cents','live_faults',...Object.keys(K).filter(c=>/^live_(screen|scherm|display|ui|ui_state|view|page|faults?_(text|message|msg|desc|description|reason|tekst))$/i.test(c)),'']],['⚙️ Onderdelen',['live_intake','live_hatch','live_press','live_eject']],['🔢 Tellers',['kpi_processed_count','kpi_rejected','kpi_successful_sessions','kpi_failed_attempts','kpi_credited_cents','kpi_paid_cents','kpi_donated_cents']],['⏱ Stilstand',['kpi_down_min','kpi_down_bin_min','kpi_failures','kpi_hours']]];
    for(const c of['kpi_can_count','kpi_small_count','kpi_large_count'])if(K[c])gezien.add(K[c]);rvVd();const VD=RV.vd?.id===RV.id?RV.vd.d:{},vw=c=>VD[K[c]]??((L0[K[c]]||[])[0]||{}).value;
    const tg=k=>{gezien.add(k);const x=(L0[k]||[])[0]||{},vd=VD[k]!=null,[a,b]=rvLees(k,vd?VD[k]:x.value),lm=vd?`vandaag · laatste meting ${rvLees(k,x.value)[1]}${x.ts?' om '+new Date(+x.ts).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'}):''}`:'',c=k.replace(/^popitin_placement_[0-9a-f]+_?/i,''),ex=c==='kpi_processed_count'?[['kpi_can_count','blik'],['kpi_small_count','klein'],['kpi_large_count','groot']].filter(([q])=>K[q]).map(([q,n])=>Math.round(+vw(q)||0)+' '+n).join(' · '):'';
      const so=rvGrafSoort(k),bin=`<div class="sub">${esc(a)}${so&&so!=='storing'?' 📊':so?' ›':''}</div><b style="font-size:16px">${esc(b)}</b>${ex?`<div class="sub">${esc(ex)}</div>`:''}${lm?`<div class="sub" style="font-size:12px">${esc(lm)}</div>`:''}`;
      return so?`<button class="rvtegel ${RV.graf===k?'aan':''}" data-a="rvm" data-v="${so==='storing'?'naar:rvstoringen':'graf:'+esc(k)}" style="text-align:left;background:none;color:inherit;font:inherit">${bin}</button>`:`<div class="rvtegel">${bin}</div>`};
    const blok=(t,l)=>{l=l.filter(k=>k&&L0[k]);if(!l.length)return'';const ts=Math.max(...l.map(k=>+((L0[k]||[])[0]||{}).ts||0));return`<div style="margin:10px 0 4px;display:flex;justify-content:space-between"><b>${t}</b><span class="sub">${ts?ago(ts):''}</span></div><div class="rvtegels ${l.length===4?'':'k3'}">${l.map(tg).join('')}</div>`};
    h+=`<div class="sectie"><div class="karkop"><b>${esc(rvKort(d?.label||d?.naam)||'Automaat')}</b>${RV.attr?' <span class="sub">· attributen</span>':''}<span class="sub"> · tik op 📊 voor een grafiek</span></div>${ks.length?G.map(([t,l])=>blok(t,l.map(c=>K[c]))).join('')+blok('➕ Overig',ks.filter(k=>!gezien.has(k))):`<p class="sub" style="padding:8px">${RV.laatste?'Nog geen meetwaarden binnen.':'Meetwaarden nog niet te lezen.'}</p>`}</div>`}
  if(RV.vk){const v=RV.vk,S2=s=>s===200?'✓':s===403?'🔒 403':s?'✗ '+s:'✗',nm={DEVICE:'Apparaten',ENTITY_VIEW:'Entity views',ASSET:'Assets'};
    h+=`<div class="sectie"><div class="karkop"><b>🔍 Wat mag jouw account lezen?</b></div><div style="padding:8px 4px;line-height:1.5"><div class="sub">Rol: ${esc(v.rol)}</div><div>Apparaat via zoekvraag (zoals het dashboard): ${v.ap?.s===200?(n=>n?'✓ '+n+' gevuld':'toegelaten, maar 0 gevuld')(Object.values(v.ap.w||{}).filter(x=>x?.value!=null&&x.value!=='').length):S2(v.ap?.s)}</div>${v.lijsten.map(x=>`<div>${nm[x.t]}: ${x.n?'✓ '+x.n:x.fout?'✗ '+esc(x.fout):'geen'}</div>`).join('')}
    ${v.items.map(i=>`<div style="margin-top:8px"><b>${({DEVICE:'♻️',ENTITY_VIEW:'👁',ASSET:'🏪'}[i.t]||'')} ${esc(rvKort(i.naam))}</b>${i.type&&i.t!=='ENTITY_VIEW'?` <span class="sub">${esc(i.type)}</span>`:''}<div class="sub">Meetwaarden: ${S2(i.ts.s)}${i.ts.keys.length?' – '+esc([...new Set(i.ts.keys.map(k=>rvLees(k,'')[0]))].join(', ')):''}</div><div class="sub">Attributen: ${S2(i.at.s)}${i.at.keys.length?' – '+esc(i.at.keys.join(', ')):''}</div></div>`).join('')}
    <div style="margin-top:8px">Dashboards: ${v.dashboards.length?esc(v.dashboards.join(', ')):'niet gevonden'}${v.dashPlek?` <span class="sub">(lijst ${S2(v.dashPlek.lijst)} · start ${S2(v.dashPlek.start)} · gebruiker ${S2(v.dashPlek.gebruiker)})</span>`:''}</div>
    ${(v.dash||[]).map(d=>`<div style="margin-top:10px"><b>📋 ${esc(d.titel)}</b> <span class="sub">${S2(d.s)}${d.staten?.length?' · schermen: '+esc(d.staten.join(', ')):''}</span>${d.widgets.map(w=>`<div class="sub" style="margin-top:4px">▸ <b>${esc(w.titel||'(zonder titel)')}</b>${w.bron.length?' · uit '+esc(w.bron.join(', ')):''}${w.keys.length?'<br>'+esc(w.keys.map(k=>k.replace(/popitin_placement_[0-9a-f]{8,}_?/gi,'')||'transacties').join(', ')):''}</div>`).join('')}</div>`).join('')}</div></div>`}
  return h+`<div class="knoppen" style="margin-top:10px;flex-wrap:wrap"><button class="knop rand" data-a="rvm" data-v="ververs">↻ Vernieuwen</button>${isAdmin()?`<button class="knop rand" data-a="rvm" data-v="verken">🔍 Verkennen</button><button class="knop rand" data-a="rvm" data-v="kopie">📋 Gegevens voor Claude</button>`:''}<a class="knop rand" href="https://dashboard.popitin.nl" target="_blank" rel="noopener noreferrer">↗ Dashboard Popitin</a></div>`}
