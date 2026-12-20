const fs = require('node:fs')
const path = require('node:path')

// electron-builder resolves these paths relative to the project root.
const icon = path.join(__dirname, 'icon.ico')
module.exports = {
  appId: 'com.prismrun.arena',
  productName: 'Prism Run Arena',
  directories: { output: 'release/desktop' },
  files: ['dist/**/*', 'desktop/main.cjs', 'desktop/preload.cjs', 'desktop/updates.cjs', 'package.json'],
  extraMetadata: { main: 'desktop/main.cjs' },
  win: {
    target: [{ target: 'portable', arch: ['x64'] }],
    ...(fs.existsSync(icon) ? { icon } : {}),
  },
  artifactName: 'Prism-Run-Arena-${version}-win-${arch}.${ext}',
}
