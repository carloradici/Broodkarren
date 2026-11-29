# Overdracht – Coop Winkelapp (stand 29-11-2026, versie 10.81 / Bestellen 2.40)

Lees eerst `CLAUDE.md`. Dit bestand gaat over **lopend werk**. Vraag Carlo bij de start van een nieuwe chat of dit nog klopt, vóór je iets bouwt. Bouw pas na "bouwen".

## Waar we staan
- Fase 1 "één inlog" is gebouwd in 10.77 / 2.37 (zie CLAUDE.md: pin.js Face ID + doe:'ba', bestellen/face.js soort 'wa', waLogin). Nog na te gaan bij Carlo: opent Bestellen zonder pincode, en werkt Face ID nadat hij het opnieuw heeft aangezet?
- Losse Besteladvies-icoon is van de telefoon (29-11). Testmelding in Bestellen kwam binnen.
- Repo **Coop-Besteladvies** verwijdert Carlo pas als alles helemaal klaar is.
- Controlelijst (secties 10.67 t/m 10.75) nog niet helemaal nagelopen: https://claude.ai/artifact/RBJA8mzoCK7VgUzaHUY9ja

## Besluit 29-11: één database eerst (fase 4 vóór fase 2)
Carlo wil alles in één; de Bestellen-database verdwijnt. Daarom geen losse fase 2: stappen 1) structuur uitlezen (db-uitlezen.yml, 10.78) 2) tabellen in Winkelapp-database 3) medewerkers/rechten in de Winkelapp-lijst (Carlo zet Bestellen-rechten zelf), eigen pincodes/Face ID/startcodes Bestellen weg 4) Bestellen + serverfuncties omzetten 5) gegevens overzetten, omschakelen, oud project weg. Antwoorden Carlo: inkoop alleen hij; pc-export: hij doet het met stappen van Claude (nieuwe zip via Automatisch uploaden, 1-testen.cmd, 2-installeren.cmd; oud adres blijft werken tot hij klaar is). Stap 2 en 3 gedaan (zie CLAUDE.md, Eén database). Carlo zet zelf de Bestellen-vinkjes van zijn medewerkers. Bekend: één inlog van 2.37 werkt alleen voor beheerders (face_sessie eist rol beheerder); lost zich op in stap 3/4. 10.78: blok Algemeen van keuzepagina weg, bestellen/app-retour.js weg.

## Stand na stap 4/5 (29-11)
- Bestellen op de Winkelapp-database, gegevens gekopieerd. Open: Carlo zet de pc om (nieuwe zip via Bestellen › Automatisch uploaden, uitpakken in C:\Besteladvies, 1-testen.cmd, 2-installeren.cmd); daarna db-kopie met tabellen `kassa dagverkoop upload_log`. Carlo zet Bestellen-vinkjes van medewerkers. Opruimen: oude login-code in bestellen/app-login.js en app-home (medewerkers/koppelcode-schermen), functies face/bo; oude project pas weg als alles een week goed loopt.
- 2.38 had een fout (Meer opende niet, return-regel weggevallen door filteren op een woord); hersteld in 2.39. Les: alleen exact aangewezen regels verwijderen en elk geraakt scherm openen.

## Oud plan "100% integreren" (fase 1 klaar; fase 2 en 3 nog; fase 4 later)
**Fase 2 – dubbele onderdelen samenvoegen** (eerst kort voorstel per punt). Advies: eerst medewerkers/rechten (lost ook naam-koppeling van één inlog op) en meldingen.
- Taken (Bestellen) + Checklists (Winkelapp) → één.
- Medewerkers en rechten → één lijst (Bestellen: eigen medewerkers/pincodes/rechten, trigger `mw_rechten`).
- Meldingen → één scherm.
- Bestelboeken: Winkelapp (Reto, eigen boeken) naast Bestellen.
- `bestellen/app-retour.js` weghalen.

**Fase 3 – Bestellen ombouwen naar Winkelapp-opbouw** (zwaar, ±700 KB; eerst afwegen of het de moeite waard is na fase 2).

**Fase 4 – één database** (later; ook adres pc-export om).

## Valkuilen (niet herhalen)
- Commentaar nooit midden in een regel code; na elke wijziging `node --check` én de app openen.
- SQL altijd eerst testen in de nagebootste database.
- Lokale variabelen niet dezelfde naam geven als globale (`sub`).
- Test die achter het Bestellen-frame klikt faalt: schermen openen via `sub=…;render()`.
- GitHub: geen GraphQL; workflow starten met `gh api -X POST repos/carloradici/Broodkarren/actions/workflows/<bestand>/dispatches -f ref=main`.
- Schrijfrechten op de repo moet Carlo per chat goedkeuren (add_repo met push).

## Testen (lokaal, opnieuw opzetten in een nieuwe chat)
- Serverfuncties zonder Supabase: nagebootste createClient/Deno.serve in node, WebAuthn-handtekening met crypto.subtle (ECDSA P-256 → DER).
- Browser: Playwright + CDP `WebAuthn.addVirtualAuthenticator` (internal, UV); in een kopie van pin.js rp/origin op localhost zetten. Lokaal: "Andere manier" › "Zonder koppeling gebruiken", daarna WINKEL/S.pinServer/L.modus/L.gekoppeld/L.beheerder zetten en `**/functions/v1/pin` omleiden.
- Bestellen-builder (bouw132.js) staat niet in de repo; Bestellen laden kan direct via `/bestellen/`.
