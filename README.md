# Prism Run Arena

## Skin-Update 1.3.4

- Stikerpo trägt jetzt den hellen Kegelhut mit schwarzem Geweih, dunkler Kleidung und einem Zahn-Gitter.
- EliPopeli256 hat jetzt die dunkle gepolsterte Einsatzjacke mit schwarzer Kappe und Gesichtsmaske.
- Beide Modelle und ihre Porträts wurden passend zu den Referenzen neu erstellt.

## Fehlerbehebungen 1.3.3

- BUG FIXES: Emerald-Bay-Fensterreihen werden passend zu Breite und Tiefe der jeweiligen Fassade platziert.

## Fehlerbehebungen 1.3.2

- BUG FIXES: Emerald-Bay-Prismen erscheinen nicht mehr in Gebäuden oder auf Plattformen.
- BUG FIXES: Der südliche Rallye-Checkpoint und das östliche Sprung-Power-up liegen jetzt frei.

## Kartenfix 1.3.1

Das Flimmern in Emerald Bay ist behoben. Straßenkreuzungen und Plaza werden als lückenlose, nicht überlappende Flächen gerendert; die Fahrbahnmarkierungen liegen darüber.

## Ausbau 1.3.0

Im Finale der Kampagne kämpfst du in Emerald Bay gegen Stikerpo, den Boss mit eigener Lebensanzeige.

Emerald Bay ist eine große Stadtinsel mit mehreren Vierteln. In der sechs Kapitel langen Kampagne wechseln sich Sammelziele, Checkpoint-Rennen und Bot-Kämpfe ab. Kapitel werden nacheinander freigeschaltet und bleiben lokal gespeichert. Der Prism-Blaster ist ein Solomodus mit drei Waffen, Munition, Nachladen und Bots.

Account, Smaragde, Clan-Gründung für 50 Smaragde, Einladungen per Spielname und Clan-Rangliste benötigen ein eigenes kostenloses Supabase-Projekt. Die Einrichtung steht in [supabase/README.md](supabase/README.md). Ohne Projektkonfiguration zeigt das Spiel den Einrichtungsdialog. Der Shooter und die Kampagne sind derzeit Solo; die vorhandenen PeerJS-Räume unterstützen bis zu acht Personen in Sammel- und Rallye-Runden. Eine dauerhaft simulierte gemeinsame offene Online-Welt ist nicht enthalten.

Ein eigenständig startbares 3D-Parkour-Spiel für Windows x64. Sammle in zwei Minuten Prismen und spiele gegen Bots oder Freunde.

## Spielen

Die portable EXE aus dem Windows-Build starten. Die App öffnet sich im Vollbild. F11 schaltet das Vollbild um, Esc öffnet die Pause.

| Aktion | Eingabe |
| --- | --- |
| Laufen | WASD oder Pfeiltasten |
| Sprinten | Umschalt halten |
| Ducken | Strg oder C halten |
| Rutschen | Beim Sprinten Strg oder C drücken |
| Springen | Leertaste |
| Kamera | Maus oder Q / E |
| Abklatschen | F oder TAG auf Touch-Geräten |

Prismen aus abgeschlossenen Runden zählen zur Sammlung. Im kostenlosen Season Pass gibt es 10 XP je Prisma und 20 Stufen mit abholbaren Laufspuren, Profilabzeichen und Skins. EliPopeli256 ist auf Stufe 8 (200 Prismen), Stikerpo auf Stufe 20 (500 Prismen) abholbar. Bisherige Prismen zählen mit. Die anderen drei Skins sind sofort verfügbar. Fortschritt und Auswahl bleiben auf diesem Gerät gespeichert. Season 01 hat derzeit kein Ablaufdatum.

Halte F oder TAG gedrückt, um nahe Gegner abzuklatschen. Sie sammeln 2,5 Sekunden lang keine Prismen. Bots können dich ebenfalls abklatschen. Nach einem erfolgreichen Abklatschen gilt eine Pause von fünf Sekunden.

## Spielmodi, Musik und Power-ups

In der **Prismensuche** sammelst du zwei Minuten lang Prismen gegen Bots. Die **Himmels-Rallye** schickt dich durch acht große Portaltore. Wer alle Tore der Reihe nach erreicht, beendet das Zeitrennen. Der Modus lässt sich auch als Host im Mehrspielerraum wählen.

Auf der Map warten große, leuchtende Blender-Sockel mit Turbo- und Sprungschub. Jedes Power-up wirkt sieben Sekunden und erscheint nach 13 Sekunden wieder. Der Lautsprecherknopf in der Lobby schaltet eine eigens für das Spiel erzeugte, ruhige Synth-Musik ein und aus.

Vier neue Torbögen stehen auf den erhöhten Gärten. Die großen Rallye-Portale, Power-up-Sockel und kristallenen Kerne sind eigene Blender-Modelle.

## Updates

Die Windows-App zeigt beim ersten Start einer neuen Version das Änderungsprotokoll. Sie prüft beim Start und alle 30 Minuten die Datei `updates/latest.json` auf GitHub. Im Menü **Spiel-Updates** lässt sich ein verfügbares Inhaltspaket installieren. Nach dem Download lädt die App den neuen Inhalt. Gespeicherter Fortschritt bleibt erhalten.

Sehr alte Versionen ohne diesen Inhalts-Updater benötigen einmalig die neue Windows-EXE. Änderungen an Electron oder dem Desktop-Programm erfordern ebenfalls eine neue EXE.

Für ein Inhaltsupdate zuerst die Versionshinweise unter `updates/notes-VERSION.json` anlegen. Anschließend ausführen

~~~sh
npm run build
node tools/build-content-update.cjs VERSION
~~~

Die erzeugte `updates/latest.json` und das zugehörige `prism-content-VERSION.json.gz` zusammen mit den Quelländerungen auf `main` veröffentlichen. Die Versionsnummer muss höher als die installierte Version sein.

## Entwicklung

Voraussetzungen sind Node.js 22.12 oder neuer und npm.

~~~sh
npm ci
npm test
npm run desktop:dev
npm run desktop:build
~~~

Die portable EXE liegt unter `release/desktop/`. GitHub Actions baut und testet Windows-Versionen bei Änderungen auf `main`. Das Ergebnis steht im jeweiligen Lauf unter **Artifacts** als `Prism-Run-Arena-Windows` bereit.

## Technik

Three.js rendert die Arena, Electron stellt das Desktop-Fenster bereit. Die Blender-Generatoren stehen unter [blender/README.md](blender/README.md). Mehrspielerräume unterstützen bis zu acht Personen und benötigen eine Internetverbindung zum PeerJS-Raumdienst. Der Host startet die Runde und muss verbunden bleiben.
