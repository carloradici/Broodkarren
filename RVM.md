# Statiegeld-automaat (Popitin) – details per versie

Lees dit alleen bij werk aan het deel Statiegeld (app-rvm.js, rvm.js, rvm-live.js, rvmExtra in stuur-push.js).

- 10.96: Statiegeld-automaat (Kantoor, sub 'rvm', alleen beheerder; rvmHtml/RV/rvLaad in app-rooster.js): Edge Function `rvm.js` (alleen GET naar dashboard.popitin.nl = ThingsBoard: /api/user/devices, keys/timeseries, values/timeseries (+historie), device-id = UUID uit de eigen lijst, gekoppeld toestel + BROOD_WINKEL), geheim TB_SLEUTEL (header X-Authorization: ApiKey). Grafiek met CSS-balkjes (.rvgraf), Optellen (SUM) of Teller (MAX−MIN). Meetwaarden nog onbekend: na de eerste echte data bijstellen.

- 10.97–10.99: foutmelding per stap ("Popitin antwoordt 403 bij …"); lijst = apparaten + entity views + assets (customer- of tenant-adressen via /api/auth/user), type E.t in het telemetrie-pad; laatste valt terug op attributen; doe=verken (knop 🔍 Verkennen) toont per plek wat het account mag lezen. Eerste echte test 30-11: apparatenlijst ✓, telemetrie DEVICE 403; de cijfers staan op de ASSET "Coop Vogelenzang" (type retailer): kpi_processed/small/large/can_count, kpi_rejected, kpi_paid/credited/donated_cents, kpi_successful_sessions, kpi_failed_attempts, kpi_failures, kpi_down_min, kpi_down_bin_min, kpi_hours.

- 10.103 (mail Mendel Mobach/Popitin 30-11): live gegevens van de automaat alleen via de plaatsing = ENTITY_VIEW uit /api/user/entityViews?type=popitin-placement-history (bv. PL-PROD0007-…); keys popitin_placement_<hash> (inworp-/betaalgebeurtenissen) en …_live_faults (storingscodes), historie met orderBy=DESC; rvGeb/rvPlHtml.

- 10.111 echte opbouw: gebeurtenis {kind:'credit',type:'can'|'small'|'large',value_cents} of {kind:'payment_closed',status:'successful',value_cents}; live-keys <prefix>_live_battery/_network/_fill (BiB %)/_credit_cents/_heartbeat (ms)/_intake/_hatch/_press/_eject/_faults (code of leeg); storingshistorie = codes (PP01, PP04, IS04, IW02 …) met lege waarde = opgelost; de plaatsing heeft ook alle kpi_* (met prefix).

- 10.117: doe=verken zoekt ook het startdashboard (/api/dashboard/home/info, additionalInfo van account en klant, /api/user/dashboards) en volgt de sprongen naar andere dashboards (targetDashboardId, max 10); per widget titel, bron en keys.

- 10.118: apparaatgegevens zoals het dashboard (3. Retailer dashboard, tegel Mijn RVM's): één vaste zoekvraag POST /api/entitiesQuery/find (singleEntity DEVICE, anders deviceType) met fout_*/…_status/metric_last_*_ts/payment_*/metric_fill_percent + attributen active/lastConnectTime/…; antwoord ap {s,w} in doe=scherm en verken; 403 = 10 min niet opnieuw; app: rvApHtml (📟 Van het apparaat).

- 10.119: codelijst op het toestel (localStorage broodkarren-rvcodes, rvLeer uit fout_last_code/message, scherm sub 'rvcodes' in Meer van Statiegeld), rvDeelVan = onderdeel uit de uitleg (anders eerste letter), tekening op inname/luikje/pers/uitworp_status van het apparaat (RV_OK = rustwaarden), rvKopie geeft apparaatwaarden mee.

- 10.125: stuur-push-ronde meldt ook storing (live_faults, per code één keer: verstuurd rvmf:<code>, 'opgelost' als leeg) en offline (live_heartbeat > 30 min: rvmoff, 'weer online'), soort 'rvm-storing' (PUSH_B).

- 10.126: lijst Storingen (sub 'rvstoringen' in Meer van Statiegeld): rvm.js doe=storingen (van ≤ 32 dagen, _live_faults-historie van alle plaatsingen, ASC), rvStLijst maakt begin/einde/duur (lege code = opgelost), notities in S.rvLog.n[ts:code] (gesynct, sleutel 'rvlog'), rvStPdf = PDF (jspdf autotable) om te delen.

- 10.128: rvm.js scherm geeft vul (BiB per uur MAX, 32 dagen) → rvVulA (legen = daling >25 naar <40, voorspelling lineair sinds laatste legen); tegel keuzepagina rvTegelTekst/rvStatus (haalt zelf bij, max 1×/5 min); taken rvTakenHtml (S.rvLog.t, ✓ Gedaan); schermen rvlegen/rvarchief/rvanalyse; stuur-push rvmExtra: archief app_data 'rvarchief' {d:{YYYY-MM-DD:{k,n{b,s,g},eur,uit,mis,u[24],f[[code,uur,min]],stmin}}} (server schrijft, niet in splitsen; vult 31 dagen terug), dagrapport 22:00 (rvd:), weekrapport ma ≥ 8:00 (rvw:, url #rvarchief), open saldo > 15 min (rvq:) en 3 u stil 10–19 u (rvstil:) soort rvm-slim; bak/storing aan:'rvm' = beheerder + medewerkers met recht rvm (PUSH_M).

- 10.129: geen geld-check (het statiegeld loopt niet via Carlo): archief/PDF tonen alleen aan klanten uitbetaald en mislukte betalingen.

- 10.133: deel Statiegeld heeft tabs Live (home: rvPlHtml alleen live) · Gegevens (tab 'gegevens': kort, dagbalk, klanten, overzicht, waarden) · Meer; rvDeelT() = 'l'/'g'/'alles' (sub rvm); TABS-check in app-scherm.js laat 'gegevens' toe voor statiegeld.

- 10.134: pilot-logboek (sub 'rvpilot', 'rvmeld'; knop ⚠️ Probleem melden op Live): meldingen S.rvLog.p[id]={ts,wie,soort,t,code,foto,st:open|gemeld|opgelost,gm,op,nt} (gesynct in rvlog; foto S.notfotos['rvp'+id]); rvAutoP = codes ≥3× in 30 dagen uit archief (status in S.rvLog.p['code:XX']); pilotcijfers rvWeekKpi (laatste afgeronde week vs week ervoor); rvPilotPdf = pilotrapport per week voor Popitin.

- 10.135: codelijst gesynct in S.rvLog.c (rvCodes = lokale oude lijst + rvlog.c; rvCodesZet), per code w = 'Wat te doen' (taak op Live + pushtekst; stuur-push leest app_data rvlog), storing-push opent #rvmeld:<code> (melden met code + foto), Storingen tonen foto's van meldingen ±15 min (rvStFotos), ✓ Gedaan bij storing vraagt 'opgelost?' (nee → pilotmelding 'Popitin bellen').

- 10.136: rapportage pilot: archief v2 (stuur-push herberekent 31 dagen) per dag ook o [[startmin,min]] offline (gaten hartslag > 30 min), omin, bin (kpi_down_bin_min per dag), rej (kpi_rejected per dag), f = [code,uur,min,startmin]; app rekent beschikbaarheid alleen binnen openingstijden RV_OPEN (ma–vr 8–19, za 8–18, zo 12–17; storing + offline per minuut), volle bak apart (winkel), MTTR, langste, % geweigerd, afgehaakt; 'Kort gezegd' (rvSamenvat) bovenaan pilotscherm en pilot-PDF, trend 8 weken (rvTrendHtml, tabel in PDF).

- 10.137: archief v3: per dag m = [[startmin, centen, reden]] mislukte betalingen (rvMisL, met storing ±5 min), kolom Mislukt + lijst in weekrapport, ❌-regels in archief.

- 10.138: tegels Tellers/Stilstand = totaal van vandaag (rvVd: historie MIN/MAX/SUM per uur van alle kpi-keys, rvTelR = zelfde rekensom als de grafiek, max 1×/5 min, RV.vd) met 'laatste meting'; vast pilotpunt code:weging (geweigerd door wegen) in rvAutoP.

- 10.139: rvm.js doe=storingen geeft ook s (key _live_screen/scherm/display/ui/view/page) en t (_live_fault(s)_text/message/…) als Popitin die meestuurt; rvBij koppelt ze aan de storing (🖥/💬, PDF), nieuwe tekst = uitleg van de code als die leeg is; tegels Scherm nu/Storingstekst in ⚡ Nu.

- 10.106: doe=scherm = alles in één verzoek (lijst, asset-laatste, plaatsing: keys/live/gebeurtenissen/storingen; alleen=pl voor live), lijst 5 min in geheugen van de functie (KAS); app toont eerst localStorage broodkarren-rvm en werkt de plaatsing elke 30 s bij (rvLive, alleen #rvPlBox, stopt buiten het scherm).

- 10.107: stuur-push-ronde controleert ook de BiB van de nieuwste plaatsing (alleen BROOD_WINKEL, TB_SLEUTEL, key met bib/vul, geen kpi_): ≥80% melding, ≥95% tweede melding (verstuurd rvm80/rvm95, weer vrij na < 50%), soort 'rvm-bak' (PUSH_B), url #rvm opent het scherm.

- 10.100: scherm kiest standaard de asset; overzicht (RV_N namen, rvOv/rvOvHtml) haalt per dag MIN/MAX/SUM (30 dagen) en herkent per KPI teller (verschil per dag) of per periode (optellen).

- 10.95: Menu's indelen (sub 'menuind', alleen beheerder): S.meerInd={brood|kantoor:{uit,vlg}} (sleutel 'meerind'), toegepast in meerLijstHtml via mInd(); lijst via miLijst() (window.__miVang); Bestellen-knop opent de eigen indeling van Bestellen (baNaar('indeling') → baOpen).

- 10.94: deel Instellingen (alleen beheerder, tegel op de keuzepagina): INST_G/INST in app-pakbon.js = beheerinstellingen in groepjes; voor de beheerder staan die niet meer in Meer of Kantoor (meerLijstHtml filtert INST); Beheer Bestellen via baNaar('beheer') → bestellen naarKantoor().

- 10.91–10.93: Bestellen-frame over het hele scherm, veilige ruimte via --satop/--sabottom (baVeilig); webapp height 100vh (iOS 26 gat onderin).

- 10.140: code verhuisd naar app-rvm.js; Meer van Statiegeld = 📊 Rapporten (rvpilot/rvarchief/rvanalyse met tabjes rvSubT('r'), alleen isAdmin) en 📋 Storingen (rvstoringen/rvcodes, rvSubT('s')); tab Gegevens alleen isAdmin; 🗑 Bak legen op Live.

- 10.142: rvVerw (verwachte klanten per weekdag/uur uit archief u×k/st, 8 weken, gecachet) → rvDagKpi gm (misgelopen door storing/offline) en gb (volle bak), rvGemistT bij storingen; maatregelen S.rvLog.v {ts,t,wie} met rvPeriode/rvMaatHtml (14 dagen ervoor/erna) in pilotscherm; rvBakAdv (stijging vulgraad per weekdag/uur → tijdstip 95% vandaag, taak bakvoor:datum:uur als < 3 u); dagstart S.rvLog.ds (eigen lijst, standaard RV_DS) en S.rvLog.d[datum][i] (14 dagen) via rvDagstartHtml bovenaan Live.

- 11.16: archief v4 met klantsessies (sd/si/sn) en stuks per soort per uur (h); tempo, stuks per klant, bespaarde tijd, storingen per onderdeel, eindrapport pilot (scherm + PDF), bakteller per soort sinds legen, opties (rooster-melding bak, dagstart-herinnering, wekelijkse schoonmaak met foto; standaard uit).
- 11.26: tekening volgt het platform: status 'blocked'/error/fault = rood (oranje alleen bezig); rvDelen(c) = onderdelen uit de storingstekst (knife→mes, eject→uitworp, bin/full→bak, press→pers, hatch→luik, intake/scan→inname, meerdere tegelijk), anders letters (IB = bak, I inname, P pers, H/L luik, M mes, E/U uitworp); mes-status live_knife/mes_status als die bestaat; regel per onderdeel onder de tekening.
- 11.28: bedienen via Popitin RPC (mail Mendel 4-12-2026): POST /api/rpc/twoway/<device-id> met X-Authorization ApiKey, {method:'set_bin_empty'|'restart_app', params:{command_id:<nieuwe UUID>, confirmed:true}, timeout:15000, persistent:false}. Server rvm.js (POST, alleen deze 2, persoonsbewijs + beheerder of recht rvm_cmd, 1 per 20 s); 401/403 = sleutel heeft geen rechten (Mendel vragen); 408/504 = automaat reageert niet.
- 11.30 (mail Mendel 4-12): codes per onderdeel (I inworp, P pers, IS input scan, IW input weight); zelf oplossen = PM01 (mes niet terug), IB04 (bak vol) en alle I-codes behalve IL01/IS03/IW05 (communicatie/kabels) en IX01 (algemene fout); rest = Popitin bellen (rvZelf/rvLabel/rvWatStd, ook in de push); batterij ≤ 20% = taak + push (rvmbat); herstarten hoort de automaat zelf te doen → na handmatige herstart opent rvmeld voor Popitin; codelijst: rvm.js doe 'codes' leest dashboard 6b0dbdd0-d2f1-11f1-a4d4-bf613d4f8cee (heuristiek code → tekst; niet herkend = voorbeeldtekst naar klembord); knop heet BiB resetten; Live-knop Bak legen weg (overzicht via Storingen-groep). Open: punt 4 (Popitin regelt nog iets) en punt 5 (vraag voor Bart).
- 11.31: BiB resetten (S.rvLog.b o='bak' ok) telt als legen-moment in rvVulA (reset:1, voor = laatste vulling ervoor); 'Nu' = live vulling; geen legen in 30 d = melding + stuks 30 d; tegel Bak vol (BiB) toont 'n stuks' sinds legen (rvBakTel).
- 11.32: legen = alleen nog: server (stuur-push: verstuurd.rvmh bij ≥80%, daarna ≤10% → rvarchief.lg [{ts}], archief behoudt nu alle velden), RV_LEEG0 = 4-12-2026 14:07 (eenmalig door Carlo) en BiB resetten; rvStuks(a,b) = archief per uur + vandaag uit evL; vorige bak vanaf begin archief.
- 11.34: codelijst bouwt zichzelf op: rvm.js doe 'codes' = DEVICE-telemetrie fout_last_code + fout_last_message (180 d, gekoppeld op ts ±5 s); app haalt 1x per dag stil (localStorage broodkarren-rvcodesT, bij openen Live), rvNL vertaalt eenvoudig naar Nederlands, eigen uitleg (eigen) gaat voor, oude 'module'-teksten gewist; knop 📥 weg. Meer › 🌐 Popitin-dashboard (rvdash, alleen beheerder) = link naar dashboard.popitin.nl in Safari, geen wachtwoord in de app.
- 11.35: codelijst ophalen telt pas als het gelukt is (anders melding en volgende keer opnieuw).
- 11.36: Popitin geeft 403 op de apparaat-telemetrie (fout_last_message): app stopt een week, regel in Codes. Mendel gemaild 5-12 (toegang of lijst).
- 11.37: Meldingen instellen (rvmeldi): drempels bak/batterij/signaal/stil/open saldo en per code melden/wachten/opgelost; server stuur-push leest rvlog.m.
- 11.38: openingstijden per dag (m.ot) voor geen-inworp en dagstart; storing/bak/batterij/signaal altijd.
- 11.45: plaatsingsblokken (entityViews popitin-placement-history) gesorteerd op createdTime DESC, storingen en archief tot 20 blokken (was 6: storingen vielen weg).
- 11.58: tussentelling bak: rvSess (app-rvm.js, vanuit de websocket) telt stijging live_credit_cents als stuks (15/25 ct = 1), RV.sn = bezig, RV.sT = begin; saldo omlaag (afgerekend) = 0, echte inworp-gebeurtenissen na RV.sT gaan eraf; tegel Bak vol toont tot+sn en '(+n bezig)'. Vermoeden: Popitin stuurt de inworpen pas bij afrekenen (nog niet bevestigd).
- 11.59: 222 bleef staan, ook na afrekenen: de app telde vandaag alleen uit de live lijst (telde niets). Nu houdt stuur-push vandaag ook bij in rvarchief (d[vandaag].vl=1 = voorlopig, A.t = tot wanneer geteld, elke ronde tijdens openingstijd + één keer na sluiten via A.vk; dagen met vl worden later volledig opnieuw opgehaald). rvStuks telt uit de live lijst alleen inworpen na A.t.
