import { defineConfig, normalizePath, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, basename } from 'node:path'

const virtualId = 'virtual:prism-models'
const resolvedId = '\0' + virtualId
const modelDir = fileURLToPath(new URL('./public/models/', import.meta.url))

/** Embed the Blender exports so the desktop build can load them from file://. */
function embeddedModels(): Plugin {
  const files = () => readdirSync(modelDir).filter(name => name.endsWith('.glb')).sort()
  return {
    name: 'prism-embedded-models',
    resolveId(id) { return id === virtualId ? resolvedId : undefined },
    load(id) {
      if (id !== resolvedId) return
      const entries = files().map(name => {
        const path = join(modelDir, name)
        this.addWatchFile(path)
        return [basename(name, '.glb'), 'data:model/gltf-binary;base64,' + readFileSync(path).toString('base64')]
      })
      if (!entries.length) this.error('No GLB models found in public/models')
      return 'export default ' + JSON.stringify(Object.fromEntries(entries))
    },
    handleHotUpdate(context) {
      if (!context.file.endsWith('.glb') || !normalizePath(context.file).startsWith(normalizePath(modelDir))) return
      const module = context.server.moduleGraph.getModuleById(resolvedId)
      if (module) context.server.moduleGraph.invalidateModule(module)
      context.server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}

export default defineConfig({ base: './', plugins: [embeddedModels(), react()] })
