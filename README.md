# Pixelborough

Eine spielbare Browser-Pixelwelt mit Starter-Lobby, begehbarer Insel, Baukatalog und drei Arcade-Spielen.

## Start

Voraussetzungen sind Node.js 22.12 oder neuer und npm.

~~~sh
npm ci
npm run dev
~~~

Die im Terminal angezeigte lokale Adresse im Browser öffnen.

## Prüfungen und Build

~~~sh
npm test
npm run build
npm run preview
~~~

Der Produktionsbuild liegt in `dist/`. Das Verzeichnis kann auf einem statischen Webhost bereitgestellt werden. Vite verwendet relative Asset-Pfade.

## Spielen

- In der Lobby die Insel oder die Arcade öffnen.
- Im Erkunden-Modus freie Felder antippen oder die Pfeiltasten verwenden.
- Im Bau-Modus Objekte auswählen, auf freie Felder setzen oder mit dem Löschmodus entfernen.
- In Color Rush passende Symbole antippen, in Block Dash springen und in Memory Garden Paare finden.
- Sterne schalten zusätzliche Dekorationen frei. Nach drei abgeschlossenen Runden pro UTC-Woche gibt es einmalig zehn Bonussterne.
- Über „Insel teilen“ lässt sich eine Momentaufnahme der Insel als Link weitergeben. Der Link funktioniert für andere, sobald die Website unter einer erreichbaren Adresse bereitgestellt ist.

## Umfang

Der Spielstand wird im lokalen Browser gespeichert. Die Weltkarte enthält gestaltete Beispielinseln. Geteilte Inseln sind Momentaufnahmen im Link. Ein gemeinsamer Server, Konten, synchronisierte Spielstände und Live-Mehrspielerfunktionen sind in dieser Version noch nicht enthalten.

## Aufbau

- `src/Art.tsx` enthält die isometrische SVG-Grafik und die Arcade-Illustrationen.
- `src/Games.tsx` enthält die drei Minispiele.
- `src/model.js` enthält Spiellogik, Platzierung, Wegfindung und Speicherung.
- `src/main.tsx` und `src/style.css` enthalten Oberfläche und Navigation.
- `tests/` enthält Tests für das Spielmodell.

Die Oberfläche verwendet React, TypeScript und Vite. Die Pixelgrafiken sind im Projekt als SVG gezeichnet.
