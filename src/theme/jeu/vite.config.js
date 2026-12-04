import { rmSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"

// Le build est écrit dans public/theme/jeu/ : Next.js le sert alors sur /theme/jeu/index.html.
const outDir = fileURLToPath(new URL("../../../public/theme/jeu", import.meta.url))
// Les modèles GLB optimisés vivent dans public/theme/jeu/assets/ (non régénérés par le build).
const assetsDir = fileURLToPath(new URL("../../../public/theme/jeu/assets", import.meta.url))

/** Supprime uniquement l'ancien code compilé (dossier app/), sans toucher aux assets. */
function nettoyerAncienBuild() {
  return {
    name: "nettoyer-ancien-build",
    apply: "build",
    buildStart() {
      rmSync(`${outDir}/app`, { recursive: true, force: true })
    },
  }
}

/** Le lint du site (eslint à la racine) parcourt aussi public/ : on le désactive pour le code minifié. */
function desactiverLint() {
  return {
    name: "desactiver-lint",
    apply: "build",
    generateBundle(_options, bundle) {
      for (const fichier of Object.values(bundle)) {
        if (fichier.type === "chunk") fichier.code = `/* eslint-disable */\n${fichier.code}`
      }
    },
  }
}

export default defineConfig(({ command }) => ({
  base: "./",
  // En dev, les assets sont servis à la racine (/models/...). En build ils sont déjà dans outDir/assets.
  publicDir: command === "serve" ? assetsDir : false,
  plugins: [nettoyerAncienBuild(), desactiverLint()],
  server: { host: true },
  build: {
    outDir,
    emptyOutDir: false,
    assetsDir: "app",
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three"
        },
      },
    },
  },
}))
