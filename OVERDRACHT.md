# Overdracht (4-12-2026, na versie 11.20)

Vraag Carlo eerst of dit nog klopt. Daarna dit bestand weggooien of bijwerken.

## Laatst opgeleverd (alles op main, getest)
- 11.17/11.18 THT-controle in Bestellen (zoals Beep): `bestellen/app-tht.js`, tabellen ba.tht + ba.tht_cat (`supabase/sql/tht.sql`, al uitgevoerd), minimum dagen per categorie uit Beep (THT_STD), foto per artikel (bucket pdfs/<winkel>/tht/<ean>.jpg), push 08:30, recht ba_tht, pakketfunctie 'tht' (nog in geen pakket = alleen Carlo).
- 11.19 Bestellen: zoeken + 📷 Scan bovenaan, "Tel N artikelen" klein onder de lijstknoppen.
- 11.20 Bestellen: aantal op 0 bij ✓ Besteld → na 2 s weer niet besteld (overal); > 0 → besteld alleen na scannen/zoeken; leeg vakje doet niets.

- 11.21 THT: geen eigen foto → productfoto van Open Food Facts (thtOff, cache thtoff:<ean>, 'geen foto' 30 dagen onthouden; CSP bestellen/index.html).
- 11.22 THT: toetsenbord blijft open bij zoeken, kleuren rood/oranje/groen, vinkje afgeprijsd (blauw), tegel op keuzepagina, OFF-foto's als blob bewaard.
- 11.23 THT zoals Beep: filters, sorteren op kleur, hele lijst, nieuw artikelscherm, Recent verwijderd, Mogelijk dubbel, meer fotobronnen. Carlo moet supabase/sql/tht-2.sql nog uitvoeren (kolommen hoort, nd, bij; anders lukt samenvoegen/Geen dubbel/koppelen niet).
- 11.24 schakelaar + kopjes per dag; 11.25 meldingen boven Bestellen, categorieën, dubbel met vinkjes, multipack koppelen, 'controleren' i.p.v. 'actie'.

## Open
1. Carlo controleert 11.19/11.20 op zijn telefoon (in de demo zonder bestelboek niet volledig te testen).
2. THT: Carlo importeert op de overstapdag de nieuwste Beep-export (THT-controle › Categorieën › 📥) en stopt dan met Beep; medewerkers recht "THT-controle" geven; functie in een pakket zetten.
4. 11.55 (10-12-2026): oude Besteladvies opgeruimd in de repo. Carlo doet zelf nog: Supabase-project "Coop Besteladvies" (qgrexmttlceegavnkmkx) verwijderen, GitHub-geheim SUPABASE_TOKEN_BESTELLEN weg, repo Coop-Besteladvies rond 10-1-2027 archiveren, branches diagnose-push en diag2 weg.
5. Mendel antwoordde 4-12 (verwerkt in 11.30). Open: zijn punt 4 (Popitin regelt nog iets) en punt 5 (vraag voor Bart). Codelijst ophalen nog testen door Carlo (📥 in Storingscodes).
6. Testversie in Claude (artifact "Brood Opzet") is niet bijgewerkt sinds de THT-versies.
- 11.39: Actie planning KW: Pdf bekijken in een kop geeft ook alle koppen (keuze cba-kwprint).
