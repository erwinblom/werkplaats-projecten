# Instellingen in alle Werkplaats-tools

Iedere bestaande en toekomstige tool gebruikt het venster en de stijl uit deze map. De knop en het venster heten **Instellingen**. De vaste volgorde is **Werkwijze**, **Werkplek**, **Koppelingen**, **Feedback**, **Updates**. Werkwijze opent als eerste wanneer aanwezig. Iedere zichtbare tab opent een bruikbaar paneel in hetzelfde venster. Een onderdeel zonder functie vervalt. Tijdelijk onbeschikbare acties binnen een paneel mogen uitgeschakeld zijn.

Werkwijze, Werkplek en Koppelingen beginnen met één korte zin boven de eerste instelling. Beschrijf wat de gebruiker er kan doen. Geef voor Werkwijze via `data-intro` een voorbeeld dat bij de tool past. De uitleg verschijnt samen met het paneel.

Bij Werkwijze staan de voorkeuren van de tool. Werkplek gebruikt Naam, Omschrijving, Logo en Kleur in die volgorde. Koppelingen verschijnt zodra er een ondersteunde dienst te verbinden of te beheren is. Werkplek toevoegen vervalt.

Feedback toont het formulier en eerdere meldingen direct in de tab. Updates toont de geïnstalleerde versie en de knop Controleer op updates. Download haalt de geselecteerde versie op binnen de tool, controleert SHA-256 en toont de bestandsnaam zodra het bestand in Downloads staat. De gebruiker blijft in hetzelfde venster. Na een fout kan de gebruiker daar opnieuw proberen.

Lever panelen aan met data-pane of registreer een werkend paneel met addPanel. Gebruik setAvailable voor een functie waarvan de beschikbaarheid tijdens gebruik verandert. De gedeelde component beheert volgorde, focus, toetsenbord, opslaan en het verwerpen van wijzigingen. Gebruik dezelfde zichtbare benamingen in helpteksten en tests.

Controleer de verpakte Mac-app met een leeg proefprofiel. Gebruik settings-window-check.cjs voor volgorde, ontbreken van lege tabs, toetsenbordbediening, bewaren, tabwissel, feedback en updates. Gebruik settings-download-check.cjs met de app en installatie-ZIP om te verifiëren dat Download het bestand gecontroleerd in een tijdelijke downloadmap plaatst en geen browser opent. PLAYWRIGHT_MODULE kan naar de geïnstalleerde playwright-core-module wijzen.

Elke FMT-tool gebruikt ook de gedeelde panelen uit panelen.js voor Feedback en Updates. De tool levert de verbinding en versiegegevens aan. Houd vormgeving uit de tool buiten dit venster. Vergelijk bij wijzigingen de verpakte vensters naast elkaar bij gelijke schermgrootte en accountstatus, ook na een tabwissel en bij een fout.

Loop met `settings-parity-check.cjs <app> <toolnaam> <bewijsmap>` ook alle tabbladen, feedbacksoorten, concepten, bewerken, verwijderen en foutmeldingen door. De proef legt elk paneel op 375 en 1000 pixels vast. TEAM kan dezelfde controle in beide profielen uitvoeren via `SETTINGS_PARITY` (scriptpad) en `SETTINGS_IMAGES` (bewijsmap) bij verify-profile-start.mjs.
