# Overdracht – Coop Winkelapp (stand 29-11-2026, versie 10.76 / Bestellen 2.36)

Lees eerst `CLAUDE.md` (afspraken, opbouw, beveiliging, deel Bestellen). Dit bestand gaat over **lopend werk**. Vraag Carlo bij de start van een nieuwe chat of dit nog klopt, vóór je iets bouwt. Bouw pas na "bouwen".

## Waar we staan
- Brood Opzet heet nu **Coop Winkelapp** (repo Broodkarren). Na het inloggen een keuzepagina: Bestellen · Brood · Kantoor (+ Algemeen eronder).
- **Coop Besteladvies is verhuisd** naar de map `bestellen/` en draait als deel Bestellen in een frame (`#baLaag`, `bestellen/?inapp=1`). Eigen code, eigen Supabase-project (`qgrexmttlceegavnkmkx`), eigen database. Serverfuncties gaan live via `.github/workflows/functies-bestellen.yml` (GitHub-geheim `SUPABASE_TOKEN_BESTELLEN`, werkt).
- Retourbonnen Van Tol en Karren tellen staan in de Winkelapp zelf (`app-retour.js`, `app-delen.js`).
- Meldingen van Bestellen lopen via de Winkelapp (endpoint `wa:<winkel>:<persoon>`, doorsturen met geheim `BA_SLEUTEL` in beide projecten).
- Meer is overal gelijk: eigen deel bovenaan, **Algemeen** onderaan (10.76).

## Nog open bij Carlo (eerst navragen)
1. Testmelding in Bestellen (Meer › Pushmeldingen) komt binnen? Gisteravond werd hij geweigerd omdat de serversessie weg was (losse Besteladvies-app sloot de sessie); 2.35 vraagt dan opnieuw om de pincode.
2. Daarna: losse Besteladvies-icoon van de telefoon halen.
3. Daarna: repo **Coop-Besteladvies op GitHub verwijderen** (gecontroleerd: niets gebruikt het oude adres nog; de pc stuurt de kassa-export naar de Supabase-functie `dagexport`, niet naar GitHub; de Claude-uitbreiding voortgang-balk staat nu in deze repo).
4. Controlelijst nalopen: https://claude.ai/artifact/RBJA8mzoCK7VgUzaHUY9ja (secties 10.67 t/m 10.75).

## Afgesproken plan "100% integreren" (Carlo wil fase 1, 2 en 3; fase 4 later)
**Fase 1 – één inlog** (+ menu's: klaar in 10.76)
- Doel: Bestellen vraagt nooit meer zelf om pincode/Face ID; de Winkelapp-inlog regelt ook de serversessie van Bestellen.
- Nu: Bestellen slaat het slot over tot 11 uur na de laatste pincode in Bestellen (cba-wa-mw), serversessie Besteladvies duurt 12 uur (sessies.tot).
- Plan: server-brug. Winkelapp `pin.js` geeft na een goede pincode een persoonsbewijs (HMAC, 12 uur, `L.bewijs`). **Let op: niet bij Face ID en niet op het beheerdertoestel** → die routes moeten ook een bewijs krijgen. Nieuwe serverfunctie in Bestellen (bijv. `wa-login`) controleert het bewijs bij de Winkelapp (server-tot-server met `BA_SLEUTEL`), zoekt de medewerker met dezelfde naam in die winkel en maakt een sessie voor het toestel (zoals `pin_login`). SQL nodig in Bestellen; eerst testen in de nagebootste database (Postgres 16, db `nb`, `auth.uid()` = setting `t.uid`).
- Eerste koppeling van een toestel (koppelcode) blijft eenmalig nodig.

**Fase 2 – dubbele onderdelen samenvoegen** (nog geen voorstel gegeven; eerst kort voorstel per punt)
- Taken (Bestellen) + Checklists (Winkelapp) → één.
- Medewerkers en rechten → één lijst (Bestellen heeft eigen medewerkers/pincodes/rechten met trigger `mw_rechten`).
- Meldingen → één scherm.
- Bestelboeken: Winkelapp-bestelboeken (leverancier Reto, eigen boeken printen) naast die van Bestellen.
- `bestellen/app-retour.js` weghalen (retour staat in de Winkelapp).

**Fase 3 – Bestellen ombouwen naar de Winkelapp-opbouw** (zwaar, ±700 KB code, in een paar updates: eerst Home en bestellen, dan Tellen en Taken, dan Meer, acties en de rest; frame verdwijnt bij de laatste stap).

**Fase 4 – één database** (later; ook het adres van de pc-export moet dan om).

## Valkuilen van deze week (niet herhalen)
- **Commentaar midden in een regel code** schakelde twee keer de rest van de regel uit (`.map(` na `// …`). Commentaar altijd aan het eind of op een eigen regel; na elke wijziging `node --check` én de app openen.
- **SQL altijd eerst testen** in de nagebootste database (een constraint `endpoint_ok` op push_abos werd vergeten).
- Lokale variabelen met dezelfde naam als globale (`sub` in kiesHtml) → "Assignment to constant variable".
- Een test die op een knop klikt die achter het Bestellen-frame zit, faalt: open schermen dan via `sub=…;render()`.
- GitHub-API in deze omgeving: geen GraphQL; workflows starten met `gh api -X POST repos/carloradici/Broodkarren/actions/workflows/<bestand>/dispatches -f ref=main`.

## Testen (lokaal)
- Winkelapp: `python3 -m http.server 8790` in de repo; tests in `/home/claude/botest` (t67–t76; t72 = retour, t75 = Bestellen-frame, t76 = menu's). Frame-tests op poort 8795 met `/tmp/www/Broodkarren` (symlink).
- Bestellen: builder `node /home/claude/cba/bouw132.js /home/claude/Broodkarren/bestellen ../out/pk.html /home/claude/w137/pk/pakket.json` vanuit `/home/claude/cba/t132`, in een frame met `h_inapp75.js` (server poort 8766 in `/home/claude/cba/out`).
- Let op: deze testmappen bestaan alleen in de huidige werkomgeving; in een nieuwe chat opnieuw opzetten.
