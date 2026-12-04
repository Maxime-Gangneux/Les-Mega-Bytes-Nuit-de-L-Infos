import * as THREE from "three"

import { fractionLibre, resoudreCollisions } from "./Collisions.js"
import { PlaceholderRobot } from "./robot/PlaceholderRobot.js"
import { REPLIQUES_SALLES, tirer } from "./robot/Repliques.js"

/** Humeur du copilote (site) → expression de l'écran du robot (FaceScreen). */
const EXPRESSIONS_IA = { listen: "ecoute", think: "reflechit", celebrate: "content", point: "content", fade: "triste", alert: "surpris" }

const ECHELLE = 0.6
const RAYON = 0.32
const DISTANCE_REMARQUE = 4.5
// Bip marche à côté du visiteur : un peu devant et à droite, assez loin pour qu'on le voie en entier
const ANGLE_PREFERE = 0.38 // radians : un peu à droite du regard
const VITESSE_MARCHE = 5.2 // un peu plus vite que le visiteur, pour rester devant
const VITESSE_COURSE = 8.5
const ACCELERATION = 24
const PAS_BIP = 0.42 // mètres entre deux bruits de pas de Bip
// Hors du champ de vision trop longtemps (ou trop loin) : il réapparaît près de nous
const DELAI_RETOUR = 3

/** Façons de présenter un objet ; `t` = titre. */
const INTROS = [
  (t) => `Ça, c'est « ${t} ».`,
  (t) => `Je te présente « ${t} ».`,
  (t) => `Ah, « ${t} » ! Une de mes pièces préférées.`,
  (t) => `Regarde bien : voici « ${t} ».`,
  (t) => `Tu tombes bien, « ${t} » est ma spécialité.`,
]
const CONCLUSIONS = ["Pas mal, hein ?", "Impressionnant, non ?", "Je ne m'en lasse jamais.", "Bon, on continue la visite ?"]
const BAVARDAGES = [
  "Je suis là ! Je ne te lâche pas d'une roue.",
  "Tu savais que mon écran montre mes émotions ? Là, je suis content.",
  "Le musée flotte au milieu des étoiles. Évite de regarder en bas !",
  "Psst… Il paraît que le casino est figé dans le temps. Bizarre, non ?",
  "Cette nuit, j'ai rêvé d'une galaxie en forme de tournevis. Les robots rêvent aussi.",
]
const ASTUCES_GENERALES = [
  "Si tu veux changer la sensibilité ou le son, appuie sur Échap.",
  "Les portails lumineux mènent aux autres salles. On va voir ?",
]
/** Façons d'indiquer un objet ; `t` = titre, `d` = direction. */
/** Mode Clippy (réglage de la mascotte, défi 4) : volontairement insistant, pour comparer avec le réglage sobre. */
const CLIPPY = [
  "On dirait que tu marches. Veux-tu de l'aide pour marcher ?",
  "Tu regardes un mur ! Veux-tu que je t'explique les murs ?",
  "Coucou ! C'est encore moi ! Toujours moi !",
  "Astuce du jour : avancer, ça fait avancer. Tu le savais ?",
  "Je vois que tu respires. Puis-je t'assister dans cette tâche ?",
  "Il semble que tu explores un musée. Veux-tu de l'aide pour explorer un musée ?",
]

/**
 * Réglages de la mascotte (défi 4, envoyés par le site) → règles concrètes, mêmes seuils que sur les pages.
 * Sans défi 4 : le réglage « Bip bavard » du menu pause.
 *  - silence (muet ou réduit) : Bip ne parle plus de lui-même, mais répond toujours (E, T, dialogues)
 *  - curseur 0 → 100 : délai entre deux remarques, inactivité avant relance, commentaires d'objets et de salles
 */
function reglesBavardage(mascotte, bavard) {
  // pause : silence minimal entre deux remarques · ambiance : une réplique d'humeur de la salle en se promenant
  // suite : chance de proposer l'objet suivant après une présentation
  if (!mascotte) {
    return { parle: bavard, objets: bavard, salles: true, succes: bavard, immobile: 25, astuce: 50, pause: 20, ambiance: 90, suite: 0.5, clippy: false }
  }
  const silence = mascotte.muet || mascotte.reduit
  if (mascotte.clippy && !silence) {
    return { parle: true, objets: true, salles: true, succes: true, immobile: 8, astuce: 8, pause: 2.5, ambiance: 8, suite: 1, clippy: true }
  }
  const l = mascotte.intrusion / 100
  return {
    parle: !silence && mascotte.intrusion >= 10,
    objets: !silence && mascotte.intrusion >= 30,
    salles: !silence && mascotte.intrusion >= 30,
    succes: !silence && mascotte.intrusion >= 15,
    immobile: Math.round(45 - l * 30), // 50 → 30 s
    astuce: Math.round(75 - l * 40), // 50 → 55 s
    pause: Math.round(40 - l * 28), // 50 → 26 s, 100 → 12 s
    ambiance: mascotte.intrusion >= 30 ? Math.round(140 - l * 90) : Infinity, // 50 → 95 s
    suite: l >= 0.6 ? 1 : l >= 0.3 ? 0.35 : 0,
    clippy: false,
  }
}

const INDICATIONS = [
  (t, d) => `Par ici ! « ${t} » est ${d}.`,
  (t, d) => `On n'a pas encore vu « ${t} ». C'est ${d}, viens !`,
  (t, d) => `Et si on allait voir « ${t} » ? C'est ${d}.`,
]

/**
 * Bip, le petit robot guide : il marche à côté du visiteur et reste dans son champ de vision,
 * se tourne vers lui pour lui parler, lui indique où aller et lui raconte l'histoire des objets.
 *
 * Sur le site, Bip est aussi le copilote IA (défi 3) : T ouvre la discussion, son visage suit
 * ce qu'il fait (il réfléchit, il parle) et il exécute les actions validées (voir Pont.js et main.js).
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
    this.hauteurModele = 1.6
    this.changerModele(new PlaceholderRobot())

    this.position = this.objet.position
    this.vitesse = new THREE.Vector3()
    this.cible = new THREE.Vector3()
    this.lacet = 0
    this.temps = 0
    this.mode = "suivre" // suivre | presenter
    this.enRoute = false
    this.pointPresentation = new THREE.Vector3()
    this.objetPresente = null
    /** Objet que Bip est en train d'indiquer : { position, cote, fin } */
    this.indication = null
    this.remarquees = new Set()
    /** Objets déjà présentés, par salle (clé « Salle:nom ») */
    this.presentes = new Set()
    this.derniereParole = -10
    this.derniereIndication = -20
    this.derniereAmbiance = 0
    this.tempsImmobile = 0
    this.tempsHorsChamp = 0
    this.apparition = 1
    this.distancePas = 0
    this.minuteurExpression = 0
    this.vuesSalles = new Set()
    /** Objet vers lequel Bip emmène le visiteur (demandé à l'IA) : { it, prochaineRelance } */
    this.guidage = null
    /** Humeur du copilote IA (même nom que sur le site) : idle | listen | think | talk | celebrate | point | fade… */
    this.humeurIA = "idle"
    /** Réglages de la mascotte (défi 4) : null tant que le site ne les a pas envoyés. */
    this.mascotte = null

    this.tmp = new THREE.Vector3()
    this.tmpVitesse = new THREE.Vector3()
    this.vitesseJoueur = new THREE.Vector3()
    this.posJoueur = null
    this.projection = new THREE.Vector3()
  }

  changerModele(modele) {
    const expression = this.modele?.visage.expression ?? "normal"
    if (this.modele) {
      this.inclinaison.remove(this.modele.objet)
      this.modele.dispose()
    }
    this.modele = modele
    // Bip marche au sol : animation de marche, pas de vol
    this.modele.enVol = false
    this.modele.objet.scale.setScalar(ECHELLE)
    this.modele.visage.changerExpression(expression)
    this.inclinaison.add(this.modele.objet)
    this.objet.updateMatrixWorld(true)
    const boite = new THREE.Box3().setFromObject(this.modele.objet)
    if (!boite.isEmpty()) this.hauteurModele = boite.max.y - this.objet.position.y
  }

  get visage() {
    return this.modele.visage
  }

  /** Distance à laquelle Bip marche devant le visiteur (réglage « Distance de Bip »). */
  get distance() {
    return this.ctx.sauvegarde.reglage("distanceBip") ?? 2
  }

  get parle() {
    return this.ctx.ui.dialogueOuvert
  }

  // ---------- Paroles ----------

  /** Règles de bavardage en cours (réglages de la mascotte ou menu pause). */
  get regles() {
    return reglesBavardage(this.mascotte, this.ctx.sauvegarde.reglage("guideBavard"))
  }

  /** Bip est-il réduit au silence (muet ou réduit depuis les réglages de la mascotte) ? */
  get silencieux() {
    return Boolean(this.mascotte && (this.mascotte.muet || this.mascotte.reduit))
  }

  /** Réglages de la mascotte reçus du site ({ intrusion, muet, reduit, clippy }), ou null si le défi 4 est désactivé. */
  reglerMascotte(m) {
    const avant = this.silencieux
    this.mascotte = m
    if (this.silencieux && !avant) this.ctx.ui.cacherBulleBip()
    this.tempsImmobile = 0
  }

  /**
   * Aide sur un blocage (pas assez de jetons, borne hors service…) : toujours dite, sauf si Bip est réduit au silence,
   * même avec le curseur sur « discrète ». `guider` : Bip emmène le visiteur vers la solution.
   */
  aider(texte, { guider = null } = {}) {
    if (this.silencieux || this.parle) return false
    this.reagir("surpris", 1600)
    if (guider) {
      this.guidage = { it: guider, prochaineRelance: this.temps + 9 }
      const { cote } = this.#direction(guider.position)
      this.indication = { position: guider.position.clone(), cote, fin: this.temps + 30 }
      this.derniereIndication = this.temps
    }
    this.remarque(texte, 5500)
    return true
  }

  /**
   * Réplique d'humeur (une blague liée au jeu ou à la salle) : seulement si Bip a le droit de bavarder
   * et qu'il s'est tu depuis un moment, pour ne jamais surcharger.
   */
  taquiner(texte, duree = 4500) {
    const regles = this.regles
    if (!texte || !regles.parle || this.parle || this.temps - this.derniereParole < regles.pause * 0.6) return false
    this.derniereAmbiance = this.temps
    this.reagir("content", 1600)
    this.remarque(texte, duree)
    return true
  }

  /** Réussite (partie gagnée, salle terminée…) : selon le curseur. */
  feliciter(texte) {
    if (!this.regles.succes || this.parle) return false
    this.reagir("content", 2400)
    this.remarque(texte, 4200)
    return true
  }

  /** Petite expression temporaire du visage. */
  reagir(expression, duree = 1800) {
    this.visage.changerExpression(expression)
    clearTimeout(this.minuteurExpression)
    this.minuteurExpression = setTimeout(() => this.visage.changerExpression("normal"), duree)
  }

  /**
   * Dialogue complet (le joueur avance avec E ou un toucher).
   * @param {string[]} lignes
   * @param {{ cible?: THREE.Vector3, expression?: string, tag?: string, cartel?: object, surLigne?: (index: number) => void, surFin?: () => void }} [options]
   */
  dire(lignes, { cible = null, expression = "content", tag, cartel, surLigne, surFin } = {}) {
    this.ctx.ui.cacherBulleBip()
    this.indication = null
    this.mode = cible ? "presenter" : "suivre"
    this.objetPresente = cible ? cible.clone() : null
    if (cible) this.#calculerPointPresentation(cible)
    this.enRoute = true
    this.visage.changerExpression(expression)
    this.derniereParole = this.temps
    this.archiveEnCours = false
    this.ctx.ui.ouvrirDialogue(lignes, {
      tag,
      cartel,
      surLigne,
      surEcriture: (actif) => this.visage.parler(actif),
      surCaractere: (c, i) => {
        // Pendant une archive audio, la voix du témoin remplace les bips de Bip
        if (!this.archiveEnCours && i % 3 === 0 && /[aeiouyàâéèêëîïôûù]/i.test(c)) this.ctx.audio?.bip()
      },
      surFin: () => {
        this.visage.parler(false)
        this.visage.changerExpression("normal")
        this.mode = "suivre"
        this.objetPresente = null
        this.derniereParole = this.temps
        surFin?.()
      },
    })
  }

  /** Présente un objet (fiche { titre, categorie, texte }) situé en `cible`. */
  presenter(fiche, cible) {
    const intro = INTROS[Math.floor(Math.random() * INTROS.length)]
    const cartel = fiche.cartel
    let lignes
    if (cartel?.temoignage && !fiche.lignes) {
      // Pièce du musée : Bip suit le cartel, puis fait écouter l'archive audio
      lignes = [
        `${intro(cartel.titre)} Thème : ${cartel.theme.charAt(0).toLowerCase()}${cartel.theme.slice(1)}`,
        ...decouperPhrases(cartel.description),
        ...decouperPhrases(cartel.histoire),
        `Écoute cette archive : « ${cartel.temoignage} »`,
      ]
    } else {
      lignes = fiche.lignes ?? [intro(fiche.titre), ...decouperPhrases(fiche.texte)]
      if (!fiche.lignes && Math.random() < 0.5) lignes.push(CONCLUSIONS[Math.floor(Math.random() * CONCLUSIONS.length)])
    }
    const nouveau = this.#marquerPresente(cible)
    this.dire(lignes, {
      cible,
      tag: fiche.categorie,
      cartel,
      surLigne: (index) => {
        if (!cartel?.temoignage) return
        const archive = index === lignes.length - 1
        this.archiveEnCours = archive
        this.ctx.ui.marquerArchive(archive)
        if (archive) this.ctx.audio?.archive(cartel.temoignage)
      },
      // Après une présentation, le guide propose la suite de la visite
      surFin: () => {
        if (!nouveau || !this.regles.parle || Math.random() >= this.regles.suite) return
        setTimeout(() => {
          const salle = this.ctx.scenes?.salle
          if (salle && !this.parle) this.#indiquer(salle, true)
        }, 1600)
      },
    })
  }

  /** Courte remarque dans une bulle au-dessus de Bip (disparaît seule). */
  remarque(texte, duree = 4200) {
    if (this.parle) return
    this.derniereParole = this.temps
    this.visage.parler(true)
    this.ctx.ui.bulleBip(
      texte,
      duree,
      () => this.visage.parler(false),
      (c, i) => {
        if (i % 3 === 0 && /[aeiouyàâéèêëîïôûù]/i.test(c)) this.ctx.audio?.bip()
      },
    )
  }

  /** Le visiteur appuie sur E sans rien autour : discussion IA si elle est là, sinon Bip propose un objet à voir. */
  bavarder() {
    if (this.parle) return
    if (this.ctx.pont?.connecte && this.ctx.ouvrirDiscussion?.()) return
    const salle = this.ctx.scenes?.salle
    if (salle && Math.random() < 0.5 && this.#indiquer(salle)) return
    const lignes = salle?.bavardages ?? BAVARDAGES
    this.reagir("content", 1500)
    this.remarque(lignes[Math.floor(Math.random() * lignes.length)])
  }

  /** À l'arrivée dans une salle. */
  accueillir(salle) {
    const premiereFois = !this.vuesSalles.has(salle.constructor.name)
    this.vuesSalles.add(salle.constructor.name)
    this.ctx.etoiles?.(`salle:${salle.constructor.name}`, 1, `Nouvelle salle : ${salle.nom}`)
    this.remarquees.clear()
    this.indication = null
    this.tempsImmobile = 0
    this.derniereIndication = this.temps
    this.guidage = null
    const regles = this.regles
    if (premiereFois && salle.accueil?.length && !this.silencieux) {
      const lignes = [...salle.accueil]
      if (this.ctx.pont?.connecte && this.vuesSalles.size === 1) {
        lignes.push("Et si tu as une question, appuie sur T : je réfléchis avec mon cerveau IA et je t'emmène où tu veux !")
      }
      setTimeout(() => this.dire(lignes), 700)
    } else if (regles.salles) {
      setTimeout(() => this.remarque(salle.retour ?? `Nous voilà dans la salle « ${salle.nom} » !`), 600)
    }
  }

  /** Replace Bip à côté du visiteur (après un changement de salle). */
  placerPres(position, orientation) {
    this.mode = "suivre"
    this.objetPresente = null
    this.indication = null
    const lacet = orientation + Math.PI
    this.#placeEnLaisse(position, lacet, null, 0, true)
    this.position.copy(this.cible)
    this.vitesse.set(0, 0, 0)
    this.lacet = lacet
    this.tempsHorsChamp = 0
    this.enRoute = false
    this.posJoueur = null
    this.vitesseJoueur.set(0, 0, 0)
  }

  // ---------- Copilote IA ----------

  /**
   * Le visage du robot suit l'humeur de la discussion IA (la même que les visages du panneau et de l'interface) :
   * il écoute quand tu écris, réfléchit pendant la recherche, parle pendant la réponse,
   * sourit quand il a trouvé ou te montre le chemin, baisse les yeux s'il n'a rien dans ses fiches.
   */
  humeur(pose) {
    this.humeurIA = pose
    if (this.parle) return // un dialogue du jeu est en cours : il garde la main
    clearTimeout(this.minuteurExpression)
    this.visage.parler(pose === "talk")
    this.visage.changerExpression(EXPRESSIONS_IA[pose] ?? "normal")
  }

  /** Bip emmène le visiteur vers un objet de la salle, puis le lui présente à l'arrivée. */
  guiderVers(it) {
    this.guidage = { it, prochaineRelance: this.temps + 7 }
    const { mots, cote } = this.#direction(it.position)
    this.indication = { position: it.position.clone(), cote, fin: this.temps + 30 }
    this.derniereIndication = this.temps
    this.reagir("content", 1800)
    this.remarque(`Suis-moi ! « ${it.nom} » est ${mots}.`, 4500)
  }

  #suivreGuidage() {
    const g = this.guidage
    if (!g) return
    const { player } = this.ctx
    const d = Math.hypot(g.it.position.x - player.position.x, g.it.position.z - player.position.z)
    if (d < 2.4) {
      // Arrivés : Bip raconte l'objet (comme si le visiteur avait appuyé sur E)
      this.guidage = null
      this.indication = null
      if (this.parle) return
      // Une borne de jeu ne s'ouvre pas toute seule : le visiteur choisit de s'installer
      if (g.it.guidageSansAction) this.remarque(`Voilà « ${g.it.nom} » ! Appuie sur E pour t'installer.`, 4500)
      else g.it.action()
      return
    }
    this.indication = { position: g.it.position, cote: this.indication?.cote ?? 1, fin: this.temps + 5 }
    if (this.temps > g.prochaineRelance && !this.parle) {
      g.prochaineRelance = this.temps + 9
      this.indication.cote = this.#direction(g.it.position).cote
      this.remarque(`Encore un peu : « ${g.it.nom} » est ${this.#direction(g.it.position).mots}.`, 3800)
    }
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
      // Le visiteur regarde ailleurs : Bip revient se mettre devant lui et continue à parler
      if (this.tempsHorsChamp > 0.8) presente = false
    }
    const distanceJoueur = Math.hypot(this.position.x - player.position.x, this.position.z - player.position.z)
    if (presente) this.cible.copy(this.pointPresentation)
    else this.#placeEnLaisse(player.position, cameraRig.lacet, salle, dt)

    // 2. Rattrapage : hors champ depuis longtemps ou beaucoup trop loin → il réapparaît près de nous
    if (enJeu && !presente && (this.tempsHorsChamp > DELAI_RETOUR || distanceJoueur > 12)) {
      this.position.copy(this.cible)
      this.vitesse.set(0, 0, 0)
      this.tempsHorsChamp = 0
      this.apparition = 0
      this.enRoute = false
      this.ctx.audio?.ui("pop")
    }

    // 3. Marche « en laisse » : Bip avance à la même vitesse que le visiteur (il ne prend jamais de retard)
    //    et corrige doucement sa place. Petite zone morte à l'arrêt pour éviter qu'il piétine.
    // Vitesse réelle du visiteur (pas celle qu'il demande : un obstacle peut le bloquer)
    if (this.posJoueur && dt > 0) {
      const k = 1 - Math.exp(-12 * dt)
      this.vitesseJoueur.x += ((player.position.x - this.posJoueur.x) / dt - this.vitesseJoueur.x) * k
      this.vitesseJoueur.z += ((player.position.z - this.posJoueur.z) / dt - this.vitesseJoueur.z) * k
    }
    if (this.posJoueur) this.posJoueur.copy(player.position)
    else this.posJoueur = player.position.clone()
    const voulue = this.tmpVitesse.set(0, 0, 0)
    if (!presente) voulue.set(this.vitesseJoueur.x, 0, this.vitesseJoueur.z)
    this.tmp.set(this.cible.x - this.position.x, 0, this.cible.z - this.position.z)
    const reste = this.tmp.length()
    if (reste > 0.4 || (presente && reste > 0.15)) this.enRoute = true
    if (this.enRoute) {
      if (reste < 0.1) this.enRoute = false
      else {
        const presse = !dansLeChamp || reste > 1.5
        voulue.addScaledVector(this.tmp, Math.min(reste * 4, presse ? VITESSE_COURSE : VITESSE_MARCHE) / reste)
      }
    }
    if (voulue.length() > VITESSE_COURSE) voulue.setLength(VITESSE_COURSE)
    const ecart = this.tmp.subVectors(voulue, this.vitesse)
    const maxChangement = ACCELERATION * dt
    if (ecart.length() > maxChangement) ecart.setLength(maxChangement)
    this.vitesse.add(ecart)
    this.position.addScaledVector(this.vitesse, dt)
    this.position.y = 0
    if (salle) resoudreCollisions(this.position, RAYON, salle.obstacles)
    // Ne jamais marcher dans les pieds du visiteur
    const dx = this.position.x - player.position.x
    const dz = this.position.z - player.position.z
    const d = Math.hypot(dx, dz)
    const distanceMin = presente ? this.distance * 0.57 : this.distance * 0.6
    if (d < distanceMin && d > 1e-4) {
      this.position.x = player.position.x + (dx / d) * distanceMin
      this.position.z = player.position.z + (dz / d) * distanceMin
    }

    // 4. Orientation : dans le sens de la marche ; à l'arrêt, vers le visiteur (ou vers ce qu'il indique)
    const vitesseSol = Math.hypot(this.vitesse.x, this.vitesse.z)
    let lacetVoulu
    if (vitesseSol > 0.7 && !this.parle) {
      lacetVoulu = Math.atan2(this.vitesse.x, this.vitesse.z)
    } else if (this.indication && !this.parle && this.temps < this.indication.fin - 1.5) {
      lacetVoulu = Math.atan2(this.indication.position.x - this.position.x, this.indication.position.z - this.position.z)
    } else {
      lacetVoulu = Math.atan2(camera.position.x - this.position.x, camera.position.z - this.position.z)
    }
    let delta = lacetVoulu - this.lacet
    delta = Math.atan2(Math.sin(delta), Math.cos(delta))
    this.lacet += delta * (1 - Math.exp(-9 * dt))
    this.modele.objet.rotation.y = this.lacet

    // Penché en avant quand il court, petit hochement quand il parle, sautille quand il indique
    const penche = THREE.MathUtils.clamp(vitesseSol * 0.025, 0, 0.18)
    this.inclinaison.rotation.x = THREE.MathUtils.lerp(this.inclinaison.rotation.x, penche, 1 - Math.exp(-6 * dt))
    this.inclinaison.rotation.x += this.parle ? Math.sin(this.temps * 9) * 0.015 : 0
    this.inclinaison.position.y = this.indication && vitesseSol < 0.5 ? Math.abs(Math.sin(this.temps * 7)) * 0.07 : 0

    // Petite animation d'apparition (« pop »)
    if (this.apparition < 1) {
      this.apparition = Math.min(1, this.apparition + dt * 4)
      const s = this.apparition
      const rebond = 1 + 2.2 * (s - 1) ** 3 + 1.2 * (s - 1) ** 2
      this.modele.objet.scale.setScalar(ECHELLE * Math.max(0.05, rebond))
    }

    this.modele.update(dt, Math.min(1.4, vitesseSol / VITESSE_MARCHE))

    // Petits bruits de pas de Bip
    this.distancePas += vitesseSol * dt
    if (this.distancePas > PAS_BIP) {
      this.distancePas = 0
      if (enJeu) this.ctx.audio?.pasBip(this.position.distanceTo(camera.position))
    }

    // 5. Bulle au-dessus de la tête de Bip
    this.projection.copy(this.position)
    this.projection.y += this.hauteurModele + 0.12
    this.projection.project(camera)
    const visible = this.projection.z < 1 && Math.abs(this.projection.x) < 1.1 && Math.abs(this.projection.y) < 1.1
    this.ctx.ui.placerBulleBip(
      visible ? { x: (this.projection.x * 0.5 + 0.5) * window.innerWidth, y: (-this.projection.y * 0.5 + 0.5) * window.innerHeight } : null,
    )

    if (enJeu) this.#suivreGuidage()
    if (enJeu && salle) this.#remarques(dt, salle)
  }

  /** Bip est-il visible à l'écran (avec une petite marge) ? */
  #dansLeChamp(camera) {
    // Sa tête doit être à l'écran (de près, ses pieds peuvent sortir par le bas de l'image)
    const p = this.projection
    p.copy(this.position)
    p.y += this.hauteurModele * 0.75
    p.project(camera)
    return p.z < 1 && Math.abs(p.x) < 0.88 && Math.abs(p.y) < 0.95
  }

  /**
   * Place de Bip « en laisse » : toujours à la même distance du visiteur, au sol, dans son champ de vision.
   * Tant qu'il est bien visible, il garde son angle (il ne s'agite pas quand on regarde autour de soi) ;
   * quand on marche, il revient tranquillement devant à droite. Il reste du bon côté des murs.
   */
  #placeEnLaisse(position, lacet, salle, dt, forcer = false) {
    const avX = -Math.sin(lacet)
    const avZ = -Math.cos(lacet)
    const drX = Math.cos(lacet)
    const drZ = -Math.sin(lacet)
    const vx = this.position.x - position.x
    const vz = this.position.z - position.z
    const actuel = Math.atan2(vx * drX + vz * drZ, vx * avX + vz * avZ) // angle depuis le regard, + = à droite
    let angle
    if (forcer || vx * vx + vz * vz < 0.01) angle = ANGLE_PREFERE
    else if (this.indication) angle = this.indication.cote * 0.45
    else if (this.ctx.player.allure > 0.08) angle = actuel + (ANGLE_PREFERE - actuel) * (1 - Math.exp(-2.5 * dt))
    else angle = THREE.MathUtils.clamp(actuel, -0.5, 0.6)
    angle = THREE.MathUtils.clamp(angle, -0.6, 0.7)
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const d = this.distance
    this.cible.set(position.x + (avX * c + drX * s) * d, 0, position.z + (avZ * c + drZ * s) * d)

    if (salle) {
      // Un mur devant : Bip reste de notre côté, au lieu de passer derrière
      const murs = salle.obstacles.filter((b) => Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 3)
      const libre = fractionLibre(position, this.cible, murs)
      if (libre < 1) {
        const longueur = Math.hypot(this.cible.x - position.x, this.cible.z - position.z)
        const garde = Math.max(0.9, libre * longueur - 0.4) / longueur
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
    // À côté de l'objet, un peu en retrait (pas devant le visiteur), pour qu'on voie Bip et l'objet ensemble.
    // Bip choisit le côté où il se trouve déjà, pour ne pas nous passer devant.
    const cote = (this.position.x - cible.x) * versJoueur.z - (this.position.z - cible.z) * versJoueur.x >= 0 ? 1 : -1
    this.pointPresentation.set(
      cible.x - versJoueur.x * 0.3 + versJoueur.z * 1.4 * cote,
      0,
      cible.z - versJoueur.z * 0.3 - versJoueur.x * 1.4 * cote,
    )
    // Assez loin du visiteur pour être vu en entier (et pas caché par la boîte de dialogue)
    const p = this.pointPresentation
    const dx = p.x - player.position.x
    const dz = p.z - player.position.z
    const d = Math.hypot(dx, dz)
    const minimum = this.distance
    if (d < minimum && d > 1e-4) {
      p.x = player.position.x + (dx / d) * minimum
      p.z = player.position.z + (dz / d) * minimum
    }
  }

  // ---------- Guide : indiquer quoi voir ----------

  #cle(it) {
    return `${this.ctx.scenes?.salle?.constructor.name}:${it.nom}`
  }

  /** Retient l'objet présenté ; renvoie true si c'était une première fois. */
  #marquerPresente(cible) {
    const salle = this.ctx.scenes?.salle
    if (!salle || !cible) return false
    let proche = null
    let meilleure = 1
    for (const it of salle.interactifs) {
      const d = Math.hypot(it.position.x - cible.x, it.position.z - cible.z)
      if (it.nom && d < meilleure) {
        meilleure = d
        proche = it
      }
    }
    if (!proche || this.presentes.has(this.#cle(proche))) return false
    this.presentes.add(this.#cle(proche))
    this.ctx.audio?.ui("decouverte")
    // Étoile de visite : un objet découvert ; trois de plus quand toute la salle est vue
    const nom = salle.constructor.name
    this.ctx.etoiles?.(`objet:${this.#cle(proche)}`, 1, `« ${proche.nom} » découvert`)
    const vu = (it) => this.presentes.has(this.#cle(it)) || this.ctx.sauvegarde.aEtoile(`objet:${this.#cle(it)}`)
    const reste = salle.interactifs.filter((it) => it.nom && !it.guidageSansAction && !vu(it))
    if (!reste.length) this.ctx.etoiles?.(`complete:${nom}`, 3, `${salle.nom ?? "salle"} entièrement visitée`)
    return true
  }

  /** Direction d'un point par rapport au regard du visiteur, en mots. */
  #direction(position) {
    const { player, cameraRig } = this.ctx
    const vx = position.x - player.position.x
    const vz = position.z - player.position.z
    const d = Math.hypot(vx, vz) || 1
    const devant = (vx * -Math.sin(cameraRig.lacet) + vz * -Math.cos(cameraRig.lacet)) / d
    const droite = (vx * Math.cos(cameraRig.lacet) + vz * -Math.sin(cameraRig.lacet)) / d
    const cote = droite > 0 ? "droite" : "gauche"
    let mots
    if (devant > 0.93) mots = "juste devant toi"
    else if (devant > 0.4) mots = `devant toi, sur la ${cote}`
    else if (devant < -0.55) mots = "derrière toi"
    else mots = `sur ta ${cote}`
    return { mots, cote: droite >= 0 ? 1 : -1 }
  }

  /**
   * Bip propose le prochain objet à voir (le plus proche pas encore présenté), ou un portail.
   * @param {boolean} [apresPresentation] formule « la suite de la visite »
   */
  #indiquer(salle, apresPresentation = false) {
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
      texte = apresPresentation
        ? `Prochaine étape : « ${choix.nom} », ${mots}.`
        : INDICATIONS[Math.floor(Math.random() * INDICATIONS.length)](choix.nom, mots)
      this.indication = { position: choix.position.clone(), cote, fin: this.temps + 5 }
    } else {
      // Tout est vu : direction un portail
      const portails = salle.portails.filter((p) => p.nom)
      if (!portails.length) return false
      const portail = portails[Math.floor(Math.random() * portails.length)]
      const { mots, cote } = this.#direction(portail.position)
      texte = `Tu as tout vu ici, bravo ! Le portail « ${portail.nom} » est ${mots}. On y va ?`
      this.indication = { position: portail.position.clone(), cote, fin: this.temps + 5 }
    }
    this.derniereIndication = this.temps
    this.reagir("content", 2000)
    this.remarque(texte, 5000)
    return true
  }

  #remarques(dt, salle) {
    const { player } = this.ctx
    const regles = this.regles
    if (!regles.parle || this.ctx.pont?.discussionOuverte || this.guidage) return
    this.tempsImmobile = player.allure > 0.05 ? 0 : this.tempsImmobile + dt
    if (this.parle || this.temps - this.derniereParole < regles.pause) return

    // Mode Clippy : il commente tout, tout le temps (bouger ne le calme pas)
    if (regles.clippy) {
      if (this.temps - this.derniereParole < regles.astuce) return
      this.reagir("content", 1200)
      return this.remarque(CLIPPY[Math.floor(Math.random() * CLIPPY.length)], 4000)
    }

    // Remarque en approchant d'un objet pas encore commenté
    let proche = null
    let meilleure = regles.objets ? DISTANCE_REMARQUE : 0
    for (const it of salle.interactifs) {
      if (!it.remarque || this.remarquees.has(it) || this.presentes.has(this.#cle(it))) continue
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

    // Le visiteur hésite (immobile) ou se promène longtemps sans rien regarder : Bip le guide
    const hesite = this.tempsImmobile > regles.immobile
    const sePromene = regles.objets && this.temps - this.derniereIndication > 90
    if ((hesite || sePromene) && this.temps - this.derniereIndication > 25 && this.#indiquer(salle)) {
      this.tempsImmobile = 0
      return
    }

    // De temps en temps, en se promenant : une réplique d'humeur propre à la salle (le casino tente, la surveillance épie…)
    const repliques = REPLIQUES_SALLES[this.ctx.scenes?.idSalle]
    if (repliques && this.tempsImmobile < 1 && this.temps - this.derniereAmbiance > regles.ambiance) {
      this.derniereAmbiance = this.temps
      this.reagir("content", 1600)
      return this.remarque(tirer(repliques), 4800)
    }

    // Astuce si le visiteur ne bouge plus du tout
    if (this.tempsImmobile > regles.astuce) {
      this.tempsImmobile = 0
      if (this.ctx.pont?.connecte && Math.random() < 0.4) return this.remarque("Une question ? Appuie sur T, je te réponds !")
      const astuces = salle.astuces ?? ASTUCES_GENERALES
      this.remarque(tirer(Math.random() < 0.4 && repliques ? repliques : astuces))
    }
  }
}

/** Découpe un texte en lignes de dialogue courtes (une ou deux phrases par ligne). */
function decouperPhrases(texte, max = 130) {
  const phrases = texte.match(/[^.!?…]+[.!?…]+["»]?\s*/g) ?? [texte]
  const lignes = []
  let ligne = ""
  for (const phrase of phrases) {
    if (ligne && (ligne + phrase).length > max) {
      lignes.push(ligne.trim())
      ligne = ""
    }
    ligne += phrase
  }
  if (ligne.trim()) lignes.push(ligne.trim())
  return lignes
}
