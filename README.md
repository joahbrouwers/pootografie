# Pootografie website

Dit is de broncode van de website. De website zelf staat op **[pootografie.nl](https://pootografie.nl/)**.

Teksten en foto's pas je zelf aan in **Pages CMS**. Opmaak en indeling regelt Claude.

## Zelf iets aanpassen

1. Ga naar **https://app.pagescms.org** en log in met GitHub.
2. Kies de website **pootografie**.
3. Links zie je alles wat je kunt aanpassen:
   - **Verhalen van honden**: een nieuw verhaal maken met "Add an entry". Het verschijnt vanzelf op de pagina Verhalen. Zet "Nog niet tonen" aan als je er nog aan werkt.
   - **Reviews**: reviews toevoegen, aanpassen of de volgorde veranderen.
   - **Pagina: ...**: alle teksten en foto's per pagina. Elke pagina is verdeeld in blokken, van boven naar beneden, net als op de site.
   - **Algemeen**: je e-mailadres op de site.
4. Klik op **Save**. Na 1 à 2 minuten staat je wijziging online.

### Foto's

- Klik bij een foto op het plaatje om een andere te kiezen, of upload een nieuwe. Je hoeft foto's niet kleiner te maken: de site maakt zelf de juiste formaten.
- Vul bij elke foto een korte beschrijving in van wat erop staat. Die gebruikt Google, en mensen die slecht zien horen die tekst.
- Gebruik bij voorkeur een foto met dezelfde vorm (liggend, staand of vierkant) als de foto die je vervangt.

### Iets misgegaan?

Elke wijziging wordt bewaard. Vraag Claude om een eerdere versie terug te zetten.

## Voor Claude (technisch)

- `content/`: teksten en foto-verwijzingen (YAML en Markdown). Deze bestanden past Joah aan via Pages CMS.
- `src/pages/`: de opmaak van elke pagina (Jinja-templates). `src/verhaal.html`: de opmaak van een verhaalpagina.
- `static/`: CSS, JavaScript, lettertypen en foto's (`static/img/`).
- `build.py`: bouwt de site in `_site/` en maakt de fotoformaten. Lokaal: `python build.py`.
- `.pages.yml`: welke velden Pages CMS toont.
- Na elke push bouwt GitHub Actions (`.github/workflows/deploy.yml`) de site en zet hem op GitHub Pages.
