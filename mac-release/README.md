# Mac-uitgave

Elke Werkplaats-tool gebruikt dezelfde controle op de definitieve download. De bron van controle.py staat in erwinblom/werkplaats-basis. Neem het bestand en deze afspraak over bij elke nieuwe tool. Leg in werkmap-test.txt het testscript en de argumenten vast, één per regel. Test in een tijdelijke werkplek het kiezen en annuleren van een map en het gedrag bij opnieuw openen. TEAM doorloopt beide profielen.

Stel PLAYWRIGHT_MODULE in op de geïnstalleerde playwright-core. Gebruik op een Mac met Apple Silicon `python3 mac-release/controle.py check PAD_NAAR_PAKKET`. Publiceer met `python3 mac-release/controle.py publiceer TAG PAD_NAAR_PAKKET CONTROLESOM --prerelease --target COMMIT --title TITEL --notes-file UITGAVETEKST`. Handmatig publiceren en GitHub Actions gebruiken dezelfde opdracht. De controle opent het uiteindelijke pakket, verifieert de inhoud, de handtekening en het icoon en start de werkmapproef op de ingepakte app.
