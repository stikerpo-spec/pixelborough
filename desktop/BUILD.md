# Windows-Build

~~~sh
npm ci
npm test
npm run desktop:build
~~~

Die portable x64-EXE entsteht unter `release/desktop/`. Für die Entwicklung
startet `npm run desktop:dev` die Desktop-Anwendung nach dem Vite-Build.

Der GitHub-Actions-Workflow `.github/workflows/desktop.yml` baut die
Windows-Version und stellt sie als Artefakt `Prism-Run-Arena-Windows` bereit.
Die Modelle werden beim Build in die Anwendung eingebettet.
