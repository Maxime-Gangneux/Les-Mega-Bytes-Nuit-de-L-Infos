import { creerAlea, type Alea } from "../lib/aleatoire"

/**
 * Rendu 3D du trou noir, sans dépendance : particules en orbite projetées en
 * perspective (rotation d'inclinaison + projection) sur un canvas 2D.
 * Fond transparent : seul le trou noir est dessiné, pour s'intégrer dans une scène 3D.
 * Aucun clignotement : battements et anneaux sont des impulsions douces (≤ 3 par seconde),
 * désactivées si l'utilisateur préfère réduire les animations.
 */

export type PhaseVisuelle = "attente" | "en-cours" | "effondre" | "encaisse"

export type EtatVisuel = {
  phase: PhaseVisuelle
  multiplicateur: number
  /** Compteur incrémenté à chaque battement de cœur (impulsion douce, jamais un flash). */
  battement: number
  /** Compteur incrémenté à chaque palier franchi (anneau d'énergie). */
  impulsion: number
  /** Victoires d'affilée : le halo s'intensifie. */
  serie: number
  /** Manche dorée : palette dorée, mêmes probabilités. */
  doree: boolean
}

export type SceneTrouNoir = {
  setEtat: (etat: EtatVisuel) => void
  redimensionner: (largeur: number, hauteur: number, dpr: number) => void
  dessiner: (maintenant: number) => void
}

type Particule = {
  r: number
  a: number
  y: number
  taille: number
  phase: number
  couleur: string
  couleurDoree: string
}

const NB_PARTICULES = 1100
const R_INTERNE = 1.45
const R_EXTERNE = 4.3
const CAMERA = 9
const FOCALE = 9
const INCLINAISON = 0.38
const DUREE_EFFONDREMENT = 2.6
const NB_DEBRIS = 320
const DUREE_DEBRIS = 2.4

type Debris = { x: number; y: number; vx: number; vy: number; taille: number; vie: number; couleur: string }

function nouvelleParticule(alea: Alea, bord: boolean): Particule {
  const r = bord
    ? R_EXTERNE - alea() * 0.6
    : R_INTERNE + (R_EXTERNE - R_INTERNE) * Math.pow(alea(), 0.85)
  const t = (r - R_INTERNE) / (R_EXTERNE - R_INTERNE)
  const teinte = Math.round(8 + (1 - t) * 28)
  const clarte = Math.round(52 + (1 - t) * 38)
  return {
    r,
    a: alea() * Math.PI * 2,
    y: (alea() - 0.5) * 0.14 * (0.5 + r / 3),
    taille: 0.7 + alea() * 1.3,
    phase: alea() * Math.PI * 2,
    couleur: `hsl(${teinte} 100% ${clarte}%)`,
    couleurDoree: `hsl(${Math.round(44 + (1 - t) * 10)} 100% ${Math.round(58 + (1 - t) * 30)}%)`,
  }
}

export function creerSceneTrouNoir(
  canvas: HTMLCanvasElement,
  reduireMouvement: boolean
): SceneTrouNoir | null {
  const ctx = canvas.getContext("2d")
  if (!ctx) return null

  const alea = creerAlea(20261203)
  const particules: Particule[] = Array.from({ length: NB_PARTICULES }, () =>
    nouvelleParticule(alea, false)
  )

  let largeur = 1
  let hauteur = 1
  let etat: EtatVisuel = {
    phase: "attente",
    multiplicateur: 1,
    battement: 0,
    impulsion: 0,
    serie: 0,
    doree: false,
  }
  let battementVu = 0
  let impulsionVue = 0
  let pouls = 0
  let debris: Debris[] = []
  let tOnde = 99
  let phasePrecedente: EtatVisuel["phase"] = "attente"
  let dernier = 0
  let temps = 0
  let instabilite = 0
  let fondu = 1
  let grandeur = 0
  let tEffondrement = 0

  const facteurMouvement = reduireMouvement ? 0.35 : 1
  const cosI = Math.cos(INCLINAISON)
  const sinI = Math.sin(INCLINAISON)

  return {
    setEtat(nouvelEtat) {
      etat = nouvelEtat
    },

    redimensionner(l, h, dpr) {
      largeur = Math.max(1, l)
      hauteur = Math.max(1, h)
      canvas.width = Math.round(largeur * dpr)
      canvas.height = Math.round(hauteur * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    },

    dessiner(maintenant) {
      const dt = dernier === 0 ? 0 : Math.min(0.05, Math.max(0, (maintenant - dernier) / 1000))
      dernier = maintenant
      temps += dt

      // Transitions de phase
      if (etat.phase !== phasePrecedente) {
        if (etat.phase === "effondre") {
          tEffondrement = 0
          // Explosion : éclats projetés dans toutes les directions (moins nombreux si animations réduites)
          const nb = reduireMouvement ? 60 : NB_DEBRIS
          debris = Array.from({ length: nb }, () => {
            const angle = alea() * Math.PI * 2
            const vitesse = 0.25 + Math.pow(alea(), 1.6) * 1.1
            return {
              x: 0,
              y: 0,
              vx: Math.cos(angle) * vitesse,
              vy: Math.sin(angle) * vitesse * 0.8,
              taille: 1 + alea() * 3.5,
              vie: 0.6 + alea() * 0.4,
              couleur: `hsl(${Math.round(8 + alea() * 45)} 100% ${Math.round(55 + alea() * 40)}%)`,
            }
          })
        }
        if (phasePrecedente === "effondre") {
          for (let i = 0; i < particules.length; i++) particules[i] = nouvelleParticule(alea, false)
        }
        phasePrecedente = etat.phase
      }
      if (etat.phase === "effondre") tEffondrement += dt
      if (etat.battement !== battementVu) {
        battementVu = etat.battement
        if (!reduireMouvement) pouls = 1
      }
      if (etat.impulsion !== impulsionVue) {
        impulsionVue = etat.impulsion
        tOnde = 0
      }
      pouls = Math.max(0, pouls - dt * 3.5)
      tOnde += dt

      // Instabilité lissée (0 → 1) selon le multiplicateur
      const cible =
        etat.phase === "en-cours"
          ? Math.pow(Math.log(Math.max(1, etat.multiplicateur)) / Math.log(100), 0.7)
          : etat.phase === "effondre"
            ? 1
            : 0
      instabilite += (cible - instabilite) * Math.min(1, dt * (etat.phase === "en-cours" ? 8 : 2.5))

      // Visibilité du disque
      fondu =
        etat.phase === "effondre"
          ? Math.max(0, 1 - tEffondrement / DUREE_EFFONDREMENT)
          : Math.min(1, fondu + dt * 0.8)

      // Géométrie de la vue
      const cx = largeur / 2
      const cy = hauteur * 0.4
      // Le trou noir naît tout petit et grossit vite avec le multiplicateur.
      const cibleGrandeur =
        etat.phase === "attente" ? 0 : Math.pow(Math.log(Math.max(1, etat.multiplicateur)) / Math.log(100), 0.5)
      grandeur += (cibleGrandeur - grandeur) * Math.min(1, dt * (cibleGrandeur > grandeur ? 7 : 3))
      const unite = Math.min(largeur * 0.1, hauteur * 0.2) * (0.2 + 0.9 * grandeur)
      let rayon = unite * (1 + 0.18 * instabilite)
      if (etat.phase === "effondre") rayon *= 1 + 0.35 * Math.max(0, 1 - tEffondrement * 2)
      const secousse =
        etat.phase === "effondre" ? Math.max(0, 1 - tEffondrement / 1.1) * 16 : 0
      const amplitude = reduireMouvement ? 0 : Math.max(Math.max(0, instabilite - 0.3) * 5, secousse)
      const decalX = (Math.random() - 0.5) * 2 * amplitude
      const decalY = (Math.random() - 0.5) * 2 * amplitude

      // Fond transparent
      ctx.globalCompositeOperation = "source-over"
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, largeur, hauteur)

      // Lueur centrale
      const lueur = ctx.createRadialGradient(cx, cy, rayon * 0.8, cx, cy, rayon * 4.2)
      const bonus = Math.min(etat.serie, 5) * 0.04
      const intensite = (0.1 + 0.3 * instabilite + bonus) * fondu
      const teinteLueur = etat.doree ? "255, 205, 80" : "255, 110, 40"
      lueur.addColorStop(0, `rgba(${teinteLueur}, ${intensite})`)
      lueur.addColorStop(1, `rgba(${teinteLueur}, 0)`)
      ctx.globalAlpha = 1
      ctx.fillStyle = lueur
      ctx.fillRect(cx - rayon * 4.2, cy - rayon * 4.2, rayon * 8.4, rayon * 8.4)

      // Mise à jour des particules
      const rInterne = R_INTERNE - 0.2 * instabilite
      const effondre = etat.phase === "effondre"
      for (const p of particules) {
        if (effondre) {
          p.r = Math.min(14, p.r + dt * (1.5 + 9 * tEffondrement))
        } else {
          p.r -= dt * (0.04 + 0.5 * instabilite * instabilite) * facteurMouvement
          if (p.r < rInterne) Object.assign(p, nouvelleParticule(alea, true))
        }
        p.a += dt * 1.3 * Math.pow(p.r, -1.5) * (1 + 2 * instabilite) * 3 * facteurMouvement
      }

      // Projection en perspective ; `arriere` choisit la moitié du disque derrière ou devant la sphère
      const dessinerParticules = (arriere: boolean) => {
        for (const p of particules) {
          const x = p.r * Math.cos(p.a)
          const z = p.r * Math.sin(p.a)
          const ondulation =
            instabilite * 0.3 * Math.sin(3 * p.a + temps * 5 * facteurMouvement + p.phase) * (p.r / 3)
          const yMonde = p.y + ondulation
          const yv = yMonde * cosI - z * sinI
          const zv = yMonde * sinI + z * cosI
          if (zv > 0 !== arriere) continue
          const echelle = FOCALE / (CAMERA + zv)
          const sx = cx + x * echelle * unite + decalX
          const sy = cy + yv * echelle * unite + decalY
          const luminosite = 0.55 + 0.45 * (x / p.r)
          ctx.globalAlpha = Math.min(1, (0.3 + 0.7 * luminosite) * fondu)
          ctx.fillStyle = etat.doree ? p.couleurDoree : p.couleur
          const px = Math.max(0.8, p.taille * echelle * unite * 0.02)
          ctx.fillRect(sx, sy, px, px)
        }
      }

      ctx.globalCompositeOperation = "lighter"
      dessinerParticules(true)

      // Anneau de photons et arc déformé (lentille gravitationnelle)
      ctx.globalCompositeOperation = "lighter"
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = (0.5 - i * 0.15) * fondu
        ctx.strokeStyle = "#ffc27a"
        ctx.lineWidth = Math.max(1, rayon * (0.03 + i * 0.05))
        ctx.beginPath()
        ctx.arc(cx + decalX, cy + decalY, rayon * 1.05, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.35 * fondu * (0.6 + 0.4 * instabilite)
      ctx.strokeStyle = "#ff9d4a"
      ctx.lineWidth = Math.max(1, rayon * 0.05)
      ctx.beginPath()
      ctx.ellipse(cx + decalX, cy + decalY, rayon * 2.1, rayon * 1.25, 0, Math.PI * 1.08, Math.PI * 1.92)
      ctx.stroke()

      // Sphère noire
      ctx.globalCompositeOperation = "source-over"
      ctx.globalAlpha = 1
      ctx.fillStyle = "#000000"
      ctx.beginPath()
      ctx.arc(cx + decalX, cy + decalY, rayon, 0, Math.PI * 2)
      ctx.fill()

      ctx.globalCompositeOperation = "lighter"
      dessinerParticules(false)

      // Explosion : noyau lumineux (une seule montée douce), ondes de choc et éclats
      if (effondre) {
        const echelle = Math.max(largeur, hauteur)
        const noyau = Math.min(1, tEffondrement / 0.3) * Math.max(0, 1 - tEffondrement / 1.4)
        if (noyau > 0) {
          const rn = rayon * (1.5 + tEffondrement * 5)
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rn)
          g.addColorStop(0, `rgba(255, 240, 200, ${0.65 * noyau})`)
          g.addColorStop(0.35, `rgba(255, 140, 40, ${0.45 * noyau})`)
          g.addColorStop(1, "rgba(255, 60, 20, 0)")
          ctx.globalAlpha = 1
          ctx.fillStyle = g
          ctx.fillRect(cx - rn, cy - rn, rn * 2, rn * 2)
        }
        for (let i = 0; i < 3; i++) {
          const k = (tEffondrement - i * 0.25) / 1.8
          if (k <= 0 || k >= 1) continue
          ctx.globalAlpha = (1 - k) * 0.85
          ctx.strokeStyle = i === 0 ? "#fff1c4" : i === 1 ? "#ff9a3c" : "#ff4d3d"
          ctx.lineWidth = 6 * (1 - k) + 1
          ctx.beginPath()
          ctx.arc(cx, cy, rayon + k * echelle * 0.7, 0, Math.PI * 2)
          ctx.stroke()
        }
        for (const d of debris) {
          d.x += d.vx * dt * echelle * 0.9
          d.y += d.vy * dt * echelle * 0.9
          d.vx *= 1 - dt * 0.9
          d.vy *= 1 - dt * 0.9
          const k = tEffondrement / (DUREE_DEBRIS * d.vie)
          if (k >= 1) continue
          ctx.globalAlpha = (1 - k) * 0.95
          ctx.fillStyle = d.couleur
          ctx.fillRect(cx + d.x, cy + d.y, d.taille, d.taille)
        }
      }

      // Anneau d'énergie à chaque palier
      if (tOnde < 0.9) {
        const k = tOnde / 0.9
        ctx.globalAlpha = (1 - k) * 0.9
        ctx.strokeStyle = "#ffe08a"
        ctx.lineWidth = 4 * (1 - k) + 1
        ctx.beginPath()
        ctx.arc(cx, cy, rayon * (1.1 + k * 3), 0, Math.PI * 2)
        ctx.stroke()
      }
      // Battement : anneau rouge qui enfle doucement
      if (pouls > 0 && instabilite > 0.05) {
        ctx.globalAlpha = pouls * 0.5 * Math.min(1, instabilite * 1.5)
        ctx.strokeStyle = "#ff4d3d"
        ctx.lineWidth = Math.max(2, rayon * 0.06)
        ctx.beginPath()
        ctx.arc(cx + decalX, cy + decalY, rayon * (1.12 + (1 - pouls) * 0.35), 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = "source-over"
    },
  }
}
