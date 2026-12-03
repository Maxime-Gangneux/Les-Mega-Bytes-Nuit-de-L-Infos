import * as THREE from "three"

import { fractionLibre, resoudreCollisions } from "./Collisions.js"
import { PlaceholderRobot } from "./robot/PlaceholderRobot.js"

const ECHELLE = 0.55
const RAIDEUR = 24
const AMORTI = 9
const VITESSE_MAX = 9
const RAYON = 0.3
const DISTANCE_REMARQUE = 4.5
// Place de Bip dans le champ de vision : devant, un peu à droite, sous les yeux
const AVANT = 1.7
const COTE = 0.8
const SOUS_LES_YEUX = 0.42
// Bip hors du champ de vision depuis trop longtemps : il réapparaît à côté de nous
const DELAI_RETOUR = 1.1

const INTROS = ["Regarde !", "Oh, celle-là je l'adore :", "Approche, approche :", "Ici, on a", "Tu vois ça ?"]
const BAVARDAGES = [
  "Bip ! Tu m'as appelé ? Je suis toujours là, juste à côté.",
  "Le savais-tu ? Mon hélice tourne plus vite quand je suis content.",
  "Je connais chaque objet de ce musée. Approche-toi d'un socle et appuie sur E !",
  "Psst… il paraît que le casino est figé dans le temps. Bizarre, non ?",
  "J'ai rêvé d'une galaxie en forme de tournevis. Les robots rêvent, tu sais.",
]
const ASTUCES_GENERALES = [
  "Tu rêves ? Moi aussi je rêve en binaire parfois.",
  "Appuie sur Échap si tu veux changer les réglages.",
  "Les portails lumineux mènent aux autres salles. On va voir ?",
]
const APPELS = ["Par ici !", "Viens, suis-moi !", "Oh, j'ai une idée !", "Tu as vu ça ?"]

/**
 * Bip, le petit robot guide : il vole avec le visiteur en restant toujours dans son champ de vision,
 * se tourne vers lui pour lui parler, lui indique où aller et lui raconte l'histoire des objets.
 */
export class Guide {
  /** @param {object} ctx contexte du jeu (camera, ui, player, cameraRig, sauvegarde, audio) */
  constructor(ctx) {
    this.ctx = ctx
    this.objet = new THREE.Group()
    this.objet.name = "Bip"
    this.inclinaison = new THREE.Group()
    this.objet.add(this.inclinaison)
    this.modele = null
    this.changerModele(new PlaceholderRobot())

    this.position = this.objet.position
    this.vitesse = new THREE.Vector3()
    this.cible = new THREE.Vector3()
    this.lacet = 0
    this.temps = 0
    this.mode = "suivre" // suivre | presenter
    this.pointPresentation = new THREE.Vector3()
    this.objetPresente = null
    /** Objet que Bip est en train d'indiquer : { position, cote, fin } */
    this.indication = null
    this.remarquees = new Set()
    /** Objets déjà présentés, par salle (clé « Salle:nom ») */
    this.presentes = new Set()
    this.derniereParole = -10
    this.derniereIndication = -20
    this.tempsImmobile = 0
    this.tempsHorsChamp = 0
    this.apparition = 1
    this.minuteurExpression = 0
    this.vuesSalles = new Set()

    this.tmp = new THREE.Vector3()
    this.projection = new THREE.Vector3()
  }

  changerModele(modele) {
    const expression = this.modele?.visage.expression ?? "normal"
    if (this.modele) {
      this.inclinaison.remove(this.modele.objet)
      this.modele.dispose()
    }
    this.modele = modele
    this.modele.objet.scale.setScalar(ECHELLE)
    this.modele.visage.changerExpression(expression)
    this.inclinaison.add(this.modele.objet)
  }

  get visage() {
    return this.modele.visage
  }

  get parle() {
    return this.ctx.ui.dialogueOuvert
  }

  // ---------- Paroles ----------

  /** Petite expression temporaire du visage. */
  reagir(expression, duree = 1800) {
    this.visage.changerExpression(expression)
    clearTimeout(this.minuteurExpression)
    this.minuteurExpression = setTimeout(() => this.visage.changerExpression("normal"), duree)
  }

  /**
   * Dialogue complet (le joueur avance avec E ou un toucher).
   * @param {string[]} lignes
   * @param {{ cible?: THREE.Vector3, expression?: string }} [options]
   */
  dire(lignes, { cible = null, expression = "content" } = {}) {
    this.ctx.ui.cacherBulleBip()
    this.indication = null
    this.mode = cible ? "presenter" : "suivre"
    this.objetPresente = cible ? cible.clone() : null
    if (cible) this.#calculerPointPresentation(cible)
    this.visage.changerExpression(expression)
    this.derniereParole = this.temps
    this.ctx.ui.ouvrirDialogue(lignes, {
      surEcriture: (actif) => this.visage.parler(actif),
      surCaractere: (c, i) => {
        if (i % 2 === 0 && c.trim()) this.ctx.audio?.bip()
      },
      surFin: () => {
        this.visage.parler(false)
        this.visage.changerExpression("normal")
        this.mode = "suivre"
        this.objetPresente = null
        this.derniereParole = this.temps
      },
    })
  }

  /** Présente un objet (fiche { titre, categorie, texte }) situé en `cible`. */
  presenter(fiche, cible) {
    const intro = INTROS[Math.floor(Math.random() * INTROS.length)]
    const lignes = fiche.lignes ?? [
      `${intro} « ${fiche.titre} »${fiche.categorie ? ` (${fiche.categorie.toLowerCase()})` : ""}.`,
      fiche.texte,
    ]
    this.#marquerPresente(cible)
    this.dire(lignes, { cible })
  }

  /** Courte remarque dans une bulle au-dessus de Bip (disparaît seule). */
  remarque(texte, duree = 3600) {
    if (this.parle) return
    this.derniereParole = this.temps
    this.visage.parler(true)
    this.ctx.audio?.babiller(texte)
    this.ctx.ui.bulleBip(texte, duree, () => this.visage.parler(false))
  }

  /** Le visiteur appuie sur E sans rien autour : Bip propose un objet à voir, ou fait la conversation. */
  bavarder() {
    if (this.parle) return
    const salle = this.ctx.scenes?.salle
    if (salle && Math.random() < 0.6 && this.#indiquer(salle)) return
    const lignes = salle?.bavardages ?? BAVARDAGES
    this.reagir("content", 1500)
    this.remarque(lignes[Math.floor(Math.random() * lignes.length)], 4200)
  }

  /** À l'arrivée dans une salle. */
  accueillir(salle) {
    const premiereFois = !this.vuesSalles.has(salle.constructor.name)
    this.vuesSalles.add(salle.constructor.name)
    this.remarquees.clear()
    this.indication = null
    this.tempsImmobile = 0
    this.derniereIndication = this.temps
    if (premiereFois && salle.accueil?.length) {
      setTimeout(() => this.dire(salle.accueil), 700)
    } else {
      setTimeout(() => this.remarque(salle.retour ?? `On est au ${salle.nom} !`), 600)
    }
  }

  /** Replace Bip à côté du visiteur (après un changement de salle). */
  placerPres(position, orientation) {
    this.mode = "suivre"
    this.objetPresente = null
    this.indication = null
    const lacet = orientation + Math.PI
    this.#placeDansLeChamp(position, lacet, 1.6 + SOUS_LES_YEUX, null)
    this.position.copy(this.cible)
    this.vitesse.set(0, 0, 0)
    this.lacet = lacet
    this.tempsHorsChamp = 0
  }

  // ---------- Mise à jour ----------

  /**
   * @param {number} dt
   * @param {import("./rooms/Room.js").Room} salle
   * @param {boolean} enJeu false sur l'écran titre
   */
  update(dt, salle, enJeu) {
    this.temps += dt
    const { player, cameraRig, camera } = this.ctx
    const dansLeChamp = this.#dansLeChamp(camera)
    this.tempsHorsChamp = dansLeChamp ? 0 : this.tempsHorsChamp + dt
    if (this.indication && this.temps > this.indication.fin) this.indication = null

    // 1. Où aller ?
    let presente = this.mode === "presenter" && this.objetPresente
    if (presente) {
      // Le visiteur s'éloigne : Bip arrête son histoire et revient
      const loin = Math.hypot(player.position.x - this.objetPresente.x, player.position.z - this.objetPresente.z) > 7
      if (loin && this.parle) this.ctx.ui.fermerDialogue()
      // Le visiteur regarde ailleurs : Bip revient dans son champ de vision et continue à parler
      if (this.tempsHorsChamp > 0.6) presente = false
    }
    if (presente) this.cible.copy(this.pointPresentation)
    else this.#placeDansLeChamp(player.position, cameraRig.lacet, camera.position.y, salle)
    this.cible.y += Math.sin(this.temps * 2.1) * 0.06

    // 2. Rattrapage : si Bip sort du champ, il revient vite, puis réapparaît à côté de nous
    if (enJeu && !presente && (this.tempsHorsChamp > DELAI_RETOUR || this.position.distanceTo(this.cible) > 6)) {
      this.position.copy(this.cible)
      this.vitesse.set(0, 0, 0)
      this.tempsHorsChamp = 0
      this.apparition = 0
      this.ctx.audio?.ui("pop")
    }
    const rattrape = enJeu && !dansLeChamp
    const raideur = rattrape ? RAIDEUR * 3 : RAIDEUR
    const amorti = rattrape ? AMORTI * 1.7 : AMORTI

    // 3. Ressort amorti vers la cible
    this.tmp.subVectors(this.cible, this.position)
    this.vitesse.addScaledVector(this.tmp, raideur * dt)
    this.vitesse.multiplyScalar(Math.exp(-amorti * dt))
    const vMax = rattrape ? VITESSE_MAX * 2.5 : VITESSE_MAX
    if (this.vitesse.length() > vMax) this.vitesse.setLength(vMax)
    this.position.addScaledVector(this.vitesse, dt)
    if (salle) resoudreCollisions(this.position, RAYON, salle.obstacles)
    // Ne jamais coller le visiteur
    const dx = this.position.x - player.position.x
    const dz = this.position.z - player.position.z
    const d = Math.hypot(dx, dz)
    const distanceMin = presente ? 1.3 : 0.75
    if (d < distanceMin && d > 1e-4) {
      this.position.x = player.position.x + (dx / d) * distanceMin
      this.position.z = player.position.z + (dz / d) * distanceMin
    }

    // 4. Orientation : vers ce qu'il indique, sinon vers le visiteur (comme s'il le regardait marcher)
    const vitesseHoriz = Math.hypot(this.vitesse.x, this.vitesse.z)
    let lacetVoulu
    if (this.indication && !this.parle && this.temps < this.indication.fin - 1.2) {
      lacetVoulu = Math.atan2(this.indication.position.x - this.position.x, this.indication.position.z - this.position.z)
    } else if (this.parle || presente || vitesseHoriz < 2.5 || !enJeu) {
      lacetVoulu = Math.atan2(camera.position.x - this.position.x, camera.position.z - this.position.z)
    } else {
      lacetVoulu = Math.atan2(this.vitesse.x, this.vitesse.z)
    }
    let delta = lacetVoulu - this.lacet
    delta = Math.atan2(Math.sin(delta), Math.cos(delta))
    this.lacet += delta * (1 - Math.exp(-8 * dt))
    this.modele.objet.rotation.y = this.lacet

    // Inclinaison dans le sens du mouvement (comme un drone)
    const avant = this.vitesse.x * Math.sin(this.lacet) + this.vitesse.z * Math.cos(this.lacet)
    const cote = this.vitesse.x * Math.cos(this.lacet) - this.vitesse.z * Math.sin(this.lacet)
    this.inclinaison.rotation.x = THREE.MathUtils.lerp(this.inclinaison.rotation.x, THREE.MathUtils.clamp(avant * 0.06, -0.35, 0.35), 1 - Math.exp(-6 * dt))
    this.inclinaison.rotation.z = THREE.MathUtils.lerp(this.inclinaison.rotation.z, THREE.MathUtils.clamp(-cote * 0.06, -0.35, 0.35), 1 - Math.exp(-6 * dt))
    // Petit hochement de tête quand il parle, petit sautillement quand il indique
    this.inclinaison.rotation.x += this.parle ? Math.sin(this.temps * 9) * 0.02 : 0
    this.inclinaison.position.y = this.indication ? Math.abs(Math.sin(this.temps * 7)) * 0.08 : 0

    // Petite animation d'apparition (« pop »)
    if (this.apparition < 1) {
      this.apparition = Math.min(1, this.apparition + dt * 4)
      const s = this.apparition
      const rebond = 1 + 2.2 * (s - 1) ** 3 + 1.2 * (s - 1) ** 2
      this.modele.objet.scale.setScalar(ECHELLE * Math.max(0.05, rebond))
    }

    this.modele.update(dt, Math.min(1, vitesseHoriz / 4))
    if (enJeu) this.ctx.audio?.helice(this.position.distanceTo(camera.position), vitesseHoriz)

    // 5. Bulle au-dessus de Bip
    this.projection.copy(this.position)
    this.projection.y += 0.95
    this.projection.project(camera)
    const visible = this.projection.z < 1 && Math.abs(this.projection.x) < 1.1 && Math.abs(this.projection.y) < 1.1
    this.ctx.ui.placerBulleBip(
      visible ? { x: (this.projection.x * 0.5 + 0.5) * window.innerWidth, y: (-this.projection.y * 0.5 + 0.5) * window.innerHeight } : null,
    )

    if (enJeu && salle) this.#remarques(dt, salle)
  }

  /** Bip est-il visible à l'écran (avec une petite marge) ? */
  #dansLeChamp(camera) {
    this.projection.copy(this.position)
    this.projection.y += 0.3
    this.projection.project(camera)
    return this.projection.z < 1 && Math.abs(this.projection.x) < 0.9 && Math.abs(this.projection.y) < 0.95
  }

  /**
   * Place de Bip dans le champ de vision : devant et un peu à côté, sous les yeux.
   * Elle suit le regard du visiteur, et reste du bon côté des murs.
   */
  #placeDansLeChamp(position, lacet, hauteurYeux, salle) {
    const avX = -Math.sin(lacet)
    const avZ = -Math.cos(lacet)
    const drX = Math.cos(lacet)
    const drZ = -Math.sin(lacet)
    // Quand Bip indique quelque chose, il se décale du côté de l'objet
    const cote = this.indication ? this.indication.cote * COTE * 1.25 : COTE
    this.cible.set(position.x + avX * AVANT + drX * cote, hauteurYeux - SOUS_LES_YEUX, position.z + avZ * AVANT + drZ * cote)

    if (salle) {
      // Un mur devant : Bip reste de notre côté, au lieu de passer derrière
      const murs = salle.obstacles.filter((b) => Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 3)
      const libre = fractionLibre(position, this.cible, murs)
      if (libre < 1) {
        const longueur = Math.hypot(this.cible.x - position.x, this.cible.z - position.z)
        const garde = Math.max(0.85, libre * longueur - 0.35) / longueur
        this.cible.x = position.x + (this.cible.x - position.x) * garde
        this.cible.z = position.z + (this.cible.z - position.z) * garde
      }
    }
  }

  #calculerPointPresentation(cible) {
    const { player } = this.ctx
    const versJoueur = this.tmp.set(player.position.x - cible.x, 0, player.position.z - cible.z)
    if (versJoueur.lengthSq() < 1e-4) versJoueur.set(0, 0, 1)
    versJoueur.normalize()
    // À côté de l'objet (pas devant le visiteur), pour qu'on voie Bip et l'objet ensemble.
    // Bip choisit le côté où il se trouve déjà, pour ne pas passer devant la caméra.
    const cote = (this.position.x - cible.x) * versJoueur.z - (this.position.z - cible.z) * versJoueur.x >= 0 ? 1 : -1
    this.pointPresentation.set(
      cible.x + versJoueur.x * 0.15 + versJoueur.z * 1.25 * cote,
      1.45,
      cible.z + versJoueur.z * 0.15 - versJoueur.x * 1.25 * cote,
    )
  }

  // ---------- Guide : indiquer quoi voir ----------

  #cle(it) {
    return `${this.ctx.scenes?.salle?.constructor.name}:${it.nom}`
  }

  #marquerPresente(cible) {
    const salle = this.ctx.scenes?.salle
    if (!salle || !cible) return
    let proche = null
    let meilleure = 1
    for (const it of salle.interactifs) {
      const d = Math.hypot(it.position.x - cible.x, it.position.z - cible.z)
      if (it.nom && d < meilleure) {
        meilleure = d
        proche = it
      }
    }
    if (proche && !this.presentes.has(this.#cle(proche))) {
      this.presentes.add(this.#cle(proche))
      this.ctx.audio?.ui("decouverte")
    }
  }

  /** Direction d'un point par rapport au regard du visiteur, en mots. */
  #direction(position) {
    const { player, cameraRig } = this.ctx
    const vx = position.x - player.position.x
    const vz = position.z - player.position.z
    const d = Math.hypot(vx, vz) || 1
    const devant = (vx * -Math.sin(cameraRig.lacet) + vz * -Math.cos(cameraRig.lacet)) / d
    const droite = (vx * Math.cos(cameraRig.lacet) + vz * -Math.sin(cameraRig.lacet)) / d
    let mots
    const cote = droite > 0 ? "droite" : "gauche"
    if (devant > 0.93) mots = "juste devant toi"
    else if (devant > 0.4) mots = `devant toi, sur la ${cote}`
    else if (devant < -0.55) mots = "derrière toi"
    else mots = `sur ta ${cote}`
    return { mots, cote: droite >= 0 ? 1 : -1 }
  }

  /** Bip propose le prochain objet à voir (le plus proche pas encore présenté), ou un portail. */
  #indiquer(salle) {
    const { player } = this.ctx
    let choix = null
    let meilleure = Infinity
    for (const it of salle.interactifs) {
      if (!it.nom || this.presentes.has(this.#cle(it))) continue
      const d = Math.hypot(it.position.x - player.position.x, it.position.z - player.position.z)
      if (d < 2.2) continue // on est déjà devant : la bulle « Demander à Bip » suffit
      if (d < meilleure) {
        meilleure = d
        choix = it
      }
    }
    let texte
    if (choix) {
      const { mots, cote } = this.#direction(choix.position)
      const appel = APPELS[Math.floor(Math.random() * APPELS.length)]
      texte = `${appel} ${choix.article ?? ""}« ${choix.nom} » est ${mots}.`
      this.indication = { position: choix.position.clone(), cote, fin: this.temps + 4.5 }
    } else {
      // Tout est vu : direction un portail
      const portails = salle.portails.filter((p) => p.nom)
      if (!portails.length) return false
      const portail = portails[Math.floor(Math.random() * portails.length)]
      const { mots, cote } = this.#direction(portail.position)
      texte = `Tu as tout vu ici, bravo ! Le portail « ${portail.nom} » est ${mots}. On y va ?`
      this.indication = { position: portail.position.clone(), cote, fin: this.temps + 4.5 }
    }
    this.derniereIndication = this.temps
    this.reagir("content", 2000)
    this.remarque(texte, 4200)
    return true
  }

  #remarques(dt, salle) {
    const { player, sauvegarde } = this.ctx
    if (!sauvegarde.reglage("guideBavard")) return
    this.tempsImmobile = player.allure > 0.05 ? 0 : this.tempsImmobile + dt
    if (this.parle || this.temps - this.derniereParole < 7) return

    // Remarque en approchant d'un objet pas encore commenté
    let proche = null
    let meilleure = DISTANCE_REMARQUE
    for (const it of salle.interactifs) {
      if (!it.remarque || this.remarquees.has(it)) continue
      const d = Math.hypot(it.position.x - player.position.x, it.position.z - player.position.z)
      if (d < meilleure) {
        meilleure = d
        proche = it
      }
    }
    if (proche) {
      this.remarquees.add(proche)
      this.remarque(proche.remarque)
      return
    }

    // Le visiteur hésite (immobile) ou se promène sans rien regarder : Bip le guide
    const hesite = this.tempsImmobile > 8
    const sePromene = this.temps - this.derniereIndication > 30
    if ((hesite || sePromene) && this.temps - this.derniereIndication > 12 && this.#indiquer(salle)) {
      this.tempsImmobile = 0
      return
    }

    // Astuce si le visiteur ne bouge plus du tout
    if (this.tempsImmobile > 28) {
      this.tempsImmobile = 0
      const astuces = salle.astuces ?? ASTUCES_GENERALES
      this.remarque(astuces[Math.floor(Math.random() * astuces.length)], 4200)
    }
  }
}
