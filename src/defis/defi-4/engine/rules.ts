// Moteur de règles de Bip : pas d'IA, des réactions écrites à la main.
// Quand le défi Copilote est actif, c'est le même personnage qui discute (cerveau IA) : ici, ce sont ses réflexes.
import type { ConstellationPose } from "@/components/dots/constellation"

export type PetPose = ConstellationPose
export type TriggerKind = "route" | "error" | "success" | "idle" | "clippy" | "bienvenue"
type Mood = "curious" | "playful" | "sleepy"

const POOLS: Record<Exclude<TriggerKind, "bienvenue">, Record<Mood, string[]>> = {
  route: {
    curious: ["Nouvelle page : je repère où on est.", "Je lis la pièce… c'est bon, je te suis."],
    playful: ["Hop, on change de salle ! Je fais la lumière.", "Tiens, je me souviens de cet endroit. Enfin, je crois."],
    sleepy: ["À cette heure-ci, même mon écran baille.", "Nouvelle page. Je te suis, un peu dans le brouillard."],
  },
  error: {
    curious: ["Un champ refuse de se remplir.", "Petit blocage détecté."],
    playful: ["Oups, ça coince !", "Presque ! Il manque un détail."],
    sleepy: ["Même à moitié endormi, je vois que ça ne passe pas.", "Ce champ n'est pas encore bon."],
  },
  success: {
    curious: ["C'est enregistré. Rangé dans mes circuits.", "Parfait, c'est bien classé."],
    playful: ["Bravo ! Je brille un peu plus fort grâce à toi.", "Mission accomplie. Mon antenne clignote de joie."],
    sleepy: ["Celui-là, je ne l'oublierai pas.", "Bien joué. Je peux presque dormir."],
  },
  idle: {
    curious: ["Tu es encore là ? Je peux t'aider ?", "Besoin d'un coup de main ?"],
    playful: ["Psst… tu rêves des étoiles ?", "Je m'ennuie. Dis-moi si je peux aider."],
    sleepy: ["Moi aussi je m'endors…", "Tout est calme. Trop calme."],
  },
  clippy: {
    curious: [
      "On dirait que tu lis une page. Veux-tu de l'aide pour lire une page ?",
      "Tu as bougé la souris ! Veux-tu que je t'explique la souris ?",
      "Il semble que tu cherches un bouton. Veux-tu de l'aide pour chercher un bouton ?",
    ],
    playful: [
      "Je vois que tu respires. Puis-je t'assister dans cette tâche ?",
      "Coucou ! C'est encore moi ! Toujours moi !",
      "Astuce du jour : les boutons, ça se clique. Tu le savais ?",
    ],
    sleepy: [
      "Même endormi, je reste là pour t'aider. Tout le temps. Toujours.",
      "Tu as l'air fatigué. Moi aussi. Parlons-en ?",
    ],
  },
}

export function getMood(date = new Date()): Mood {
  const h = date.getHours()
  if (h >= 2 && h < 6) return "sleepy"
  return Math.random() < 0.5 ? "curious" : "playful"
}

const said = new Set<string>()
/** Mémoire « déjà dit » : pas de répétition tant que le pool n'est pas épuisé. */
export function pick(kind: Exclude<TriggerKind, "bienvenue">): string {
  const pool = POOLS[kind][getMood()]
  let list = pool.filter((t) => !said.has(t))
  if (list.length === 0) {
    pool.forEach((t) => said.delete(t))
    list = pool
  }
  const text = list[Math.floor(Math.random() * list.length)]
  said.add(text)
  return text
}

/** Curseur « discrète ↔ bavarde » + mode Clippy → règles concrètes. */
export function policy(s: { intrusion: number; clippy: boolean }) {
  const l = s.intrusion / 100
  return {
    route: s.clippy || s.intrusion >= 30,
    success: s.clippy || s.intrusion >= 15,
    idleMs: s.clippy ? 8000 : s.intrusion < 10 ? null : Math.round(45000 - l * 30000), // 50 → 30 s
    cooldownMs: s.clippy ? 2500 : Math.round(40000 - l * 32000),
    idleRepeat: s.clippy,
  }
}

export function levelLabel(s: { intrusion: number; clippy: boolean }) {
  if (s.clippy) return "Mode Clippy"
  return s.intrusion < 10 ? "Silencieuse" : s.intrusion < 35 ? "Discrète" : s.intrusion < 70 ? "Équilibrée" : "Bavarde"
}

/** Description concrète du réglage, pour la page et les lecteurs d'écran. */
export function levelDescription(s: { intrusion: number; clippy: boolean }) {
  const p = policy(s)
  if (s.clippy) return "Commente tout, toutes les 8 secondes. Pour comparer avec le réglage sobre."
  const parts = ["erreurs de saisie"]
  if (p.success) parts.push("réussites")
  if (p.route) parts.push("changements de page")
  return `Parle sur : ${parts.join(", ")}.${p.idleMs ? ` Relance après ${Math.round(p.idleMs / 1000)} s d'inactivité.` : " Jamais de relance."}`
}
