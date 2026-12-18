# Projecten

## Projecten 0.2.11 · Updatemelding

De melding van een beschikbare update heeft een dunne rode rand. De bediening en opslag blijven gelijk.

Je projecten, taken, materiaal, besluiten en planning op één plek. Maak een project, kies je volgende stap en pak na een onderbreking snel de draad op.

Ik maakte dit met AI omdat ik het zelf nodig had. Ik ben geen programmeur en geen designer. Door mijn tools te delen wil ik laten zien wat er nu mogelijk is en je inspireren om zelf aan de slag te gaan. Gebruik dit als vertrekpunt: bouw erop voort en maak het naar je eigen maat.

## Projecten 0.2.10 · Automatisch bijwerken

Bij een beschikbare update start de knop in de melding de gecontroleerde installatie. Bij onbewaard werk kun je eerst terug naar je formulier; na bevestiging opent Projecten opnieuw. GitHub blijft de bron van de download.

## Projecten 0.2.9 · Updatemelding

Projecten meldt tijdens gebruik een beschikbare update en opent met één klik Instellingen → Updates. Zonder verbinding blijft de controle stil; downloaden blijft je eigen keuze.

## Projecten 0.2.7 · Normaal afsluiten

Bij een gewijzigd formulier kun je bij afsluiten teruggaan of bewust sluiten zonder bewaren.

## Nieuw in 0.2.0

Vink in Mijn projecten de volgende stap af. De voortgang wordt direct bijgewerkt. Je kunt ook een stap toevoegen en een datum kiezen. Het pictogram naast het zoekveld wisselt tussen een lijst en kaarten. Kies Planning voor de hele kalender. Je bestaande projecten en reservekopieën blijven bruikbaar.

## Beginnen op de Mac

Download het [Mac-pakket van de GitHub Releases-pagina](https://github.com/erwinblom/werkplaats-projecten/releases), pak de ZIP uit en sleep Projecten.app naar Programma’s. Open Projecten. Je begint zonder projecten. Kies een leeg project, een sjabloon met starttaken of een duidelijk gemarkeerd fictief voorbeeld. De app is voor Apple Silicon (M1 of nieuwer); Intel en Windows zijn niet getest. Geen abonnement, API-sleutel of account nodig voor je projectwerk.

Deze Mac-uitgave is ondertekend met Developer ID en genotariseerd door Apple. Zie de uitgavenotities voor de installatie.

1. Kies **Nieuw project** en geef het een naam. Je kunt meteen een symbool, een doel en een eerste stap kiezen.
2. Voeg bij **Taken** je eerste handeling toe. Via Details kun je toelichting, planning en bijbehorend materiaal kiezen.
3. Voeg bij **Materiaal** notities, links of bestanden toe. Bijlagen mogen elk maximaal 20 MB zijn; de totale werkplek maximaal 150 MB.
4. Bewaar belangrijke keuzes bij **Besluiten**. Werk op Overzicht je actuele stand bij.
5. Bij **Planning** staan geplande taken, mijlpalen, afspraken en deadlines. Je geplande werkdag en je deadline zijn aparte datums.

Alles wordt direct lokaal bewaard. **Bewaard** verschijnt pas na bevestiging van de opslag. Sluit en open de app: je projecten blijven aanwezig. Via Bewerken kun je een project aanpassen of naar de prullenbak verplaatsen. Instellingen → Werkplek → Prullenbak zet het terug.

## Bewaren, meenemen en herstellen

Kies via **Instellingen → Werkplek → Kies werkmap** waar je projecten staan. Projecten opent het bestand `projecten.json` in die map. Bij de eerste keuze voor een lege map kopieert de app je bestaande lokale projecten. Via **Wissel werkmap** open je een andere werkmap. Tot je een map kiest, gebruikt de app `~/Library/Application Support/FMT Projecten/projecten.json`. De vorige geslaagde versie staat naast dit bestand als `projecten.vorige.json`. Dit is een lokale herstelkopie; geen onafhankelijke back-up.

Kies **Instellingen → Werkplek → Maak reservekopie**. Het JSON-bestand bevat alle projecten, bijlagen, instellingen en de prullenbak. Bewaar dit op een andere veilige plek. Via **Zet reservekopie terug** kun je zo’n bestand openen. De app controleert het formaat en vraagt vóór vervanging om bevestiging. Maak eerst een reservekopie van je huidige gegevens. Een ongeldige import wijzigt je werkplek niet.

**Exporteren** bij een project maakt leesbare Markdown. Voor volledige overdracht inclusief bijlagen gebruik je de reservekopie. Verwijderde losse onderdelen zijn alleen terug te halen uit een eerdere reservekopie of de vorige lokale versie. Een project in de prullenbak kun je direct terugzetten.

Geen automatische synchronisatie, gedeelde accounts of koppeling met Schrijven, Doen of externe agenda’s. Gebruik op een tweede computer dezelfde reservekopie; werk niet tegelijk aan twee verschillende kopieën als je één actuele stand wilt houden.

## Instellingen

Links in de bovenbalk staan het icoon en Projecten. Rechts staat het tandwiel voor **Instellingen**. Werkwijze kiest je startpagina. Werkplek bevat naam, omschrijving, logo, kleur en reservekopieën. Opslaan bevestigt de wijzigingen; bij sluiten met onbewaarde wijzigingen kun je verder bewerken of ze verwerpen. De eigen stijl is alleen voor de app, niet voor je exports.

Feedback en Updates gebruiken dezelfde bediening als de andere Werkplaats-tools. Ze hebben internet nodig. Voor het controleren en ophalen van openbare updates heb je geen GitHub-account nodig. Voor privéfeedback is toegang tot de privéfeedback-repository en een eigen GitHub-aanmelding nodig. Zonder die toegang blijft projectwerk gewoon werken; een fout blijft in het instellingenvenster zichtbaar. Updates worden pas aangeboden nadat een release met passende installatie en GitHub-controlesom is gepubliceerd. De app controleert de download op SHA-256 en vervangt zichzelf niet automatisch.

## Broncode gebruiken

De map `content` bevat HTML, CSS en JavaScript zonder externe browserbibliotheken. Je kunt `content/index.html` rechtstreeks in een recente Chrome openen. Gegevens blijven dan in die browser en bij dat pad. Maak reservekopieën; bij het wissen van browsergegevens verdwijnen ze. Gebruik de Mac-app voor een vaste bestandsopslag.

Bouwen op macOS: installeer Node.js en npm, Python 3 en de officiële GitHub CLI. Voer `npm install` uit (Electron is vastgezet op 45.2.3). Zet de officiële Apple Silicon `gh`-binary in `bin/gh` of gebruik `GH_BINARY=/volledig/pad/naar/gh npm run build:mac`. `npm test` controleert opslag en import. `npm run build:mac` maakt `dist/Projecten.app` met eigen icoon en lokale handtekening. De bouw gebruikt alleen de opgesomde distributiebestanden; je eigen profiel gaat niet mee. Het Dock en Finder gebruiken `assets/projecten.icns`. Het standaardlogo in de bovenbalk staat in `content/icon.svg`.

## Aanpassen met ChatGPT of Claude

Maak eerst een kopie van het volledige bronpakket. Open een nieuwe chat of lokale AI-werkomgeving, geef de bestanden en deze handleiding en vraag één wijziging tegelijk. Een gewone chat wijzigt je lokale bestanden niet vanzelf; neem de gewijzigde bestanden terug en bouw/open die kopie. Test daarna project maken, taak afronden, bewaren en opnieuw openen.

> Dit is het volledige bronpakket van een tool die ik naar mijn eigen smaak wil aanpassen. Ik ben geen programmeur. Lees eerst de bestanden en de handleiding. Mijn eerste wens is: [één concrete wijziging, met wat gelijk moet blijven]. Maak de kleinste passende wijziging. Werk in een aparte projectkopie als je lokale bestanden kunt bewerken; lever anders het complete gewijzigde project als download en noem welke bestanden veranderden. Help me stap voor stap bouwen of starten op mijn eigen computer. Behoud bestaande functies, licenties en mijn gegevens. Publiceer of verstuur niets. Vertel wat je daadwerkelijk hebt getest en wat ik zelf moet controleren.

Als het vastloopt: geef de volledige foutmelding en de naam van de stap aan je AI. Stuur geen persoonlijke projecten of aanmeldgegevens mee. Een mislukte download? Vraag voor een kleine wijziging exact welke tekst je in welk bestand moet vervangen. Meld bugs op de Issues-pagina van de repository wanneer die openbaar beschikbaar is. Er is geen verplichte bijdrage of ondersteuningsbelofte.

## Vrijheid en grenzen

Code en documentatie: MIT, zie LICENSE. Het FMT-merk heeft aparte voorwaarden in MERKEN.md. Electron-, Chromium- en GitHub CLI-notices zijn meegeleverd. Je mag verder bouwen en hoeft je wijzigingen niet terug te sturen. Gegevens blijven op jouw computer; feedback verstuurt alleen wat je zelf invult en bevestigt. De eerste versie is een zelfstandige lokale app. Geteste routes en resterende controles staan in de uitgavenotities.

## Mac-download publiceren

Gebruik bij elke uitgave de [controle van het Mac-installatiepakket](mac-release/README.md). De handmatige uitgave en GitHub Actions doorlopen dezelfde proef op de ingepakte app.
## Nieuw in 0.2.5 · Start, Hints en Hulp

Het startscherm biedt je laatst geopende project, planning en sjablonen. Kies Leeg project of een sjabloon voor een artikel, evenement, website, klantopdracht of boek. Een sjabloon biedt bewerkbare starttaken; een fictief voorbeeld wordt pas na Project maken opgeslagen. Via Instellingen → Hulp zet je Hints, wegklikbare Hulp en het startscherm afzonderlijk of tegelijk uit. Het startscherm uitgeschakeld? Dan geldt de bestaande keuze bij Werkwijze.
