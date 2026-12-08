# Pootografie website: checklist voor Joah

Werkend prototype (gewone HTML/CSS). Open `index.html` in je browser om het te bekijken. Alle beslissingen staan in `docs/Pootografie_Website_Vision.md`, sectie 16.

## Voordat de site live gaat op pootografie.nl

1. **Formulier aanzetten.** Kies een formulierdienst die foto-uploads ondersteunt (bijvoorbeeld een betaald Web3Forms-plan of een Make.com-webhook, zodat je facturen automatisch kunt maken). Zet de sleutel in `contact.html` op de plek van `VUL-HIER-JE-WEB3FORMS-SLEUTEL-IN` en stuur een testaanvraag. Tot die tijd opent het formulier een vooraf ingevulde e-mail; foto's moet de klant dan zelf als bijlage toevoegen.
2. **Zoek in alle bestanden naar `TODO-JOAH`.** Daar staat wat je nog moet aanleveren of controleren:
   - prijzen (nu `€ —`) en wat er in elk pakket zit;
   - je 10 beste foto's voor de slideshow, en je eigen foto's in plaats van de tijdelijke foto's van de oude site;
   - de tekst en foto's voor "Het project" en de eerste verhalen;
   - hoe bestellen en betalen in de shop werkt;
   - toestemming van klanten om reviews en foto's te publiceren;
   - **algemene voorwaarden en privacyverklaring: dit zijn concepten.** Laat ze juridisch controleren en vul aan: annuleren, betaling, reiskosten, auteursrecht, cadeaubonnen, prints, KvK-nummer en bewaartermijnen.
3. **Uploaden**: zet de inhoud van deze map in de hoofdmap van je hosting voor pootografie.nl.

## Pagina's

| Bestand | Pagina |
|---|---|
| index.html | Home (slideshow met 10 foto's) |
| artistieke-hondenfotografie.html | Artistieke hondenfotografie (portfolio, stijl, pakket, werkwijze, reviews, FAQ) |
| emotionele-hondenfotografie.html | Emotionele hondenfotografie (idem) |
| het-project.html | Het project (lege plekken, inhoud volgt) |
| verhalen.html | Verhalen (lege plekken; later één pagina per hond) |
| shop.html | Prints en cadeaubonnen (prijzen nog leeg) |
| over-mij.html | Over mij |
| contact.html | Aanvraagformulier (velden passen zich aan de keuze aan) |
| algemene-voorwaarden.html | Algemene voorwaarden (concept; klein in de footer) |
| privacy.html | Privacyverklaring (concept; klein in de footer) |
| bedankt.html | Bedankpagina na het versturen |

## De site aanpassen

- Menu en footer staan op elke pagina. Pas je iets aan, doe dat in **alle** `.html`-bestanden (VS Code: Ctrl+Shift+H, zoeken en vervangen). Een makkelijke visuele editor volgt in een volgende stap.
- Foto's staan in `img/` (groot: `naam.jpg`, klein: `naam-800.jpg`). Schrijf bij elke foto een korte beschrijving in `alt="..."`.
- Een link naar `contact.html?onderwerp=artistiek` (of `emotioneel`, `print`, `cadeaubon`, `vraag`) selecteert die keuze al in het formulier.
