# Overdracht – Coop Winkelapp (stand 1-12-2026, versie 11.00)

Lees eerst `CLAUDE.md`; bij werk aan statiegeld ook `RVM.md`. Dit bestand gaat over **lopend werk**. Vraag Carlo bij de start of het nog klopt. Bouw pas na "bouwen" (voorstel in tekst, géén keuzeknoppen).

## Waar we staan
- 11.00 (1-12): 🧾 Retourbonnen Versunie (app-vuretour.js) + nachtelijke taak vu-mail (facturen@ → afgeschermde opslag). Versienummers voortaan altijd twee cijfers na de punt.
- Open voor 11.00: Carlo zet geheim FACTUREN_MAIL_WW in GitHub; daarna vu-mail één keer met de hand starten en controleren (bucket retour: lezen van vu/… door de app is nog niet live getest; lukt dat niet → Supabase-regel voor bucket retour nakijken). Carlo stuurt oude Versunie-mails per 20 door naar facturen@. Bonnen-scans van Carlo nog testen (herkenning bonnummer getest op 1 foto). Excel-bijlage Versinfo_….xls nog niet bekeken (misschien betere bron dan de pdf).
- Laatste dagen vooral het deel ♻️ Statiegeld (Popitin-pilot PL-Prod0007), 10.112 t/m 10.142. Alles staat op GitHub, Edge Functions live, voor Supabase niets open.
- 10.140: statiegeld-code in `app-rvm.js`, details per versie in `RVM.md`. Meer van Statiegeld = 📊 Rapporten (pilot · archief · analyse, alleen beheerder) en 📋 Storingen (lijst · codes). Tab Gegevens alleen beheerder. Live: ☀️ Dagstart, taken, ⚠️ Probleem melden, 🗑 Bak legen.
- 10.141: pincode-bolletjes vol + knipperen tijdens controleren, schudden alleen bij fout.
- 10.142: misgelopen klanten (schatting), 🔬 maatregelen voor/na, bak-legen-advies, dagstart-checklist.

## Afspraken statiegeld (belangrijk)
- Het geld loopt **niet** via Carlo: bedragen tonen mag, nooit als ontvangst rekenen, niets "via de kassa" voorstellen.
- TB_SLEUTEL alleen lezen, nooit in repo/chat/toestel. Wachtwoorden nooit in de chat.
- Raspberry Pi: Carlo heeft mondeling toestemming + wachtwoord. Advies: eerst schriftelijk laten bevestigen (alleen kijken), Claude kan er zelf niet bij (winkelnetwerk). Niet bouwen op de Pi zonder schriftelijk akkoord van Popitin.
- Openingstijden: ma–vr 8–19, za 8–18, zo 12–17 (RV_OPEN).
- Geweigerd komt door wegen terwijl de klant nog vasthoudt; automaat scant niet opnieuw na loslaten (vast pilotpunt code:weging).

## Wacht op Popitin (Mendel Mobach)
- Mail 1-12 verstuurd/klaar: toestemming Pi vastleggen, meekijk-toegang (TeamViewer o.i.d., alleen kijken), extra keys scherm + storingstekst. 10.139 vangt die keys al op (gangbare namen; anders onder ➕ Overig → naam aanpassen).
- Carlo had Mendel al eerder gemaild over codes en resetknop. Herinnering eind week als er geen antwoord is (Carlo zegt het zelf), met: resetcode personeel + logboek, welke codes niet resetten, storingstekst meesturen.
- Voorstellen voor een volgende mail: reden van weigeren meesturen, uitleg op het klantscherm bij weigeren, QR bij mislukte betaling om geld bij Popitin zelf op te halen (níet via de kassa), pilotrapport als standaard voor andere winkels.
- Komt de codelijst binnen: alle uitleg + "wat te doen" in één keer in S.rvLog.c zetten.

## Nog te doen / ideeën
- 15-12-2026: herinnering (geplande taak) om het dagrapport 22:00 uit te zetten, alleen weekrapport houden. Eerst voorstellen, dan bouwen.
- Klantenloket met QR-sticker (openbaar meldformulier, zonder persoonsgegevens, spam weren) – bewust nog niet gebouwd.
- Bedragen info-only (oude 10.130-idee) staat in de wacht.
- Opruimen later: oude Bestellen-code (onbereikbare pincode/Face ID/koppelcode), oud Supabase-project qgrexmttlceegavnkmkx, repo Coop-Besteladvies (pas als alles stabiel is; Carlo beslist).
- Nog niet bevestigd door Carlo: archief na de nachtelijke herberekening (v3) gevuld, 22:00-dagrapport ontvangen, één dag vergeleken met het Popitin-dashboard, Testmelding, recht Statiegeld voor een medewerker.

## Valkuilen (niet herhalen)
- Commentaar nooit midden in een regel code; na elke wijziging `node --check` op alle app-*.js samen.
- Lokale variabelen niet dezelfde naam als globale (`sub`, `tab`).
- In Meer van Statiegeld wordt de lijst na het filter vervangen: zelf `.filter(x=>x[3]())` doen.
- Archief-wijziging op de server = versie (A.v) ophogen, dan herberekent stuur-push de 31 dagen.
- GitHub: geen GraphQL; workflow starten met `gh api -X POST repos/carloradici/Broodkarren/actions/workflows/<bestand>/dispatches -f ref=main`. Schrijfrechten op de repo per chat laten goedkeuren (add_repo met push).

## Testen (opnieuw opzetten in een nieuwe chat)
- Lokaal `python3 -m http.server 8011` in de repo (start met `setsid nohup`, de shell-map springt soms terug).
- Playwright: "Andere manier" › "Zonder koppeling gebruiken", account Carlo/2580; rvm-functie nadoen met `page.route('**/functions/v1/rvm')` (doe=scherm/historie/storingen) en archief in `S.rvArchief.d` zetten.
- Medewerker-weergave testen door tijdelijk `ik().rol='medewerker'` en functies (deelTabs, meerHtml) direct aan te roepen.
