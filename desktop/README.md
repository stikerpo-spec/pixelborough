# Desktop shell

The Electron main process opens `dist/index.html` in a maximized native
window. It loads files directly, without starting a local HTTP server.
Starting a second copy focuses the existing window.

## Development

Install Electron in your development environment, build the web application,
then run the main process from the project root.

~~~sh
npm run build
npx electron desktop/main.cjs
~~~

Electron is an optional external development dependency. No package manifest
changes are made by this desktop shell. Rebuild after web asset changes.

## Packaging

Include `desktop/main.cjs` and the complete `dist/` directory in the packaged
application. Set the Electron package entry point to `desktop/main.cjs` in the
packaging configuration. The main process resolves `dist/` relative to the
parent of `desktop/`. Preserve `dist/models/` and the Vite asset directory.

The Vite build must use relative asset URLs, including model URLs, to work
with `file:` and packaged ASAR paths. Navigation should remain in-page or
hash-based. Remote multiplayer still requires a reachable service.
