# Prism Run Arena

## Version 1.1

Die Windows-App startet im Vollbild. Mit F11 lässt sich das Vollbild umschalten. Während einer Runde steuern Maus und Tastatur die Figur. Esc gibt die Maus frei und öffnet die Pause.

| Aktion | Eingabe |
| --- | --- |
| Laufen | WASD oder Pfeiltasten |
| Sprinten | Umschalt halten |
| Ducken | Strg oder C halten |
| Rutschen | Beim Sprinten Strg oder C drücken |
| Springen | Leertaste |
| Kamera | Maus oder Q / E |

Die Windows-App prüft beim Start und alle 30 Minuten auf eine neuere GitHub-Version. Unter **Spiel-Updates** kann die neue portable EXE heruntergeladen werden. Nach dem Download das Spiel schließen und die neue EXE starten. Eine laufende Datei wird nicht automatisch ersetzt.

Der GitHub-Workflow baut bei Änderungen auf `main` eine Windows-Version. Für die Anzeige im Spiel wird die fertige EXE anschließend als GitHub Release mit passendem Versions-Tag veröffentlicht. Die letzte Zahl der Versionsnummer entspricht der Laufnummer des Workflows. Lokal gebaute Versionen verwenden die Versionsnummer aus `package.json`.

## Figuren und Arena

Im Menü **Skins** stehen fünf individuell in Blender modellierte Figuren zur Auswahl. Stikerpo ist der Boss im violett-goldenen Mantel. Elipopeli 256 ist der General im petrolfarbenen Design. Dazu kommen Mossbyte, Novabloom und Citrusglide.

Die Auswahl wird auf dem Gerät gespeichert und in Mehrspielerräumen an die anderen Spieler übertragen. Vor dem Beitritt oder Erstellen eines Raums kann der Skin gewechselt werden.

Die Arena liegt über einem in Blender gestalteten Inselarchipel. Bodenmarkierungen, Wanddetails und animierte Figuren sind im Spiel eingebunden. Die Generatoren und ihre Aufrufe stehen in [blender/README.md](blender/README.md).

Ein eigenständig startbares 3D-Parkour-Spiel für Windows x64. Sammle in einer
zweiminütigen Runde möglichst viele Prismen, nutze die Sprungroute und spiele
gegen Bots oder Freunde in einem Raum.

## Windows spielen

Die portable Datei `Prism-Run-Arena-1.0.0-win-x64.exe` starten. Ein Browser und
eine separate Node.js-Installation werden zum Spielen nicht benötigt.
Die EXE wird beim Desktop-Build erzeugt und als GitHub-Actions-Artefakt angeboten.

## Steuerung

| Aktion | Taste |
| --- | --- |
| Laufen | WASD oder Pfeiltasten |
| Springen | Leertaste |
| Sprinten | Umschalt gedrückt halten |
| Kamera drehen | Q / E oder Ziehen mit der Maus |
| Menü | Esc |

Die Oberfläche bietet zusätzlich Touch-Steuerung. Die Bestenliste speichert
Ergebnisse lokal auf dem jeweiligen Gerät.

## Mehrspieler

Im Menü „Mehrspieler“ einen Raum erstellen und den achtstelligen Code teilen.
Bis zu acht Spieler können beitreten. Der Host startet die Runde und muss
verbunden bleiben. Der Raumdienst von PeerJS benötigt eine Internetverbindung.
Positionen und Punktestände werden zwischen den Spielern übertragen. Die
Prismen werden pro Spieler simuliert.

## Entwicklung und Windows-Build

Voraussetzungen sind Node.js 22.12 oder neuer und npm. Für die portable
Windows-Ausgabe wird ein Windows-x64-Build-Rechner empfohlen.

~~~sh
npm ci
npm test
npm run desktop:dev
npm run desktop:build
~~~

Die portable EXE liegt anschließend unter `release/desktop/`. Die
GitHub-Actions-Workflow-Datei `.github/workflows/desktop.yml` baut und testet
die Windows-Version bei Änderungen auf `main`. Das Ergebnis steht im jeweiligen
Actions-Lauf unter „Artifacts“ als `Prism-Run-Arena-Windows` bereit.

## Technik

Three.js rendert die 3D-Arena. Electron stellt das eigenständige Desktop-Fenster
bereit. Die eingebettete Oberfläche und die Modelle werden lokal geladen.
Originale Modelle liegen als GLB unter `public/models/`. Der Blender-Generator
und seine Maßdokumentation befinden sich unter `blender/`.

Die Spielsimulation, Wegführung der Bots und lokale Bestenliste werden durch
automatisierte Tests geprüft. WebGL-Unterstützung ist für die Darstellung nötig.
