/**
 * Défi 2 — Le cerveau local de Chrono, la mascotte guide.
 * Moteur de réponses à base d'intentions (fonctionne hors ligne), utilisé :
 *   - côté serveur par /api/mascot quand aucun LLM n'est configuré ;
 *   - côté client en secours si l'API est injoignable.
 */
import { EXHIBITS, exhibitsOnFloor, normalize, searchExhibits, type Exhibit } from "./exhibits";
import { FLOORS, type FloorId } from "./floors";
import { describeLocation } from "./layout";

export interface MascotContext {
  floor: number;
  viewed: string[];
  tokens: number;
  hintLevel: number;
  secretFound: boolean;
  rooftopReached: boolean;
}

export const MASCOT_NAME = "Chrono";

export const STAGE_NAMES = ["Esquisse", "Enfant", "Jeune adulte", "Cyborg", "Sage holographique"] as const;

const JOKES: Record<number, string[]> = {
  0: [
    "Pour l'instant je ne suis qu'une esquisse… mais je grandis à chaque étage. Comme les factures d'électricité.",
    "Le hall d'accueil, c'est comme un tutoriel : personne ne le lit, tout le monde le regrette.",
    "Petite astuce : l'ascenseur ne descend pas. Ici, on ne revient pas en arrière, on progresse !",
  ],
  1: [
    "En 2007, « avoir du réseau » voulait dire lever le bras près d'une fenêtre.",
    "2008 : la grande époque où ton statut commençait par « est en train de… ».",
    "Avant 2012, le boson de Higgs, c'était comme mes clés : tout le monde savait qu'il existait, personne ne le trouvait.",
    "Le vieux téléphone à clapet regarde l'iPhone en vitrine et murmure : « moi, je tenais une semaine sur batterie ».",
  ],
  2: [
    "2017 : « Attention Is All You Need ». Moi aussi j'ai besoin d'attention. Tu lis mes bulles, au moins ?",
    "2018 : deux étoiles sur le maillot. Moi j'ai trois étoiles sur mes avis en ligne. On fait ce qu'on peut.",
    "2020 : l'année où l'on a découvert que la moitié des réunions pouvaient être un e-mail.",
    "2022 : les IA apprennent à écrire des poèmes. Les humains apprennent à écrire des prompts.",
  ],
  3: [
    "2030 : la voiture volante est enfin là. Le créneau en double file à 300 mètres d'altitude, lui, reste un cauchemar.",
    "2031 : j'ai téléchargé le package « humour ». Version d'essai, visiblement.",
    "2036 : dernier smartphone vendu. Les câbles USB-C, eux, sont éternels.",
  ],
  4: [
    "2037 : premier téléporteur. Premier bug : un pigeon arrivé en deux exemplaires.",
    "2046 : fin du vieillissement. Je peux enfin dire « de mon temps » pour l'éternité.",
    "Les hologrammes, c'est comme moi : brillants, mais on passe au travers.",
  ],
  5: [
    "La Nuit étoilée de Van Gogh, en vrai… enfin, en shader GLSL. Vincent aurait adoré les fragment shaders.",
    "Ici, même les étoiles font des tourbillons. Moi, je fais juste des loopings de joie.",
  ],
};

const IDLE: string[] = [
  "Tu admires l'œuvre ou tu as buggé ?",
  "Hé ho ! Tu es toujours là ? Je commence à me sentir comme une pancarte.",
  "Si tu restes immobile encore un peu, le gardien va t'exposer avec les autres œuvres.",
  "Petit rappel : ZQSD ou les flèches pour avancer, Espace pour sauter, la souris pour regarder, E pour interagir.",
];

export function jokeFor(floor: number): string {
  const list = JOKES[floor] ?? JOKES[0];
  return list[Math.floor(Math.random() * list.length)];
}

export function idleLine(ctx: MascotContext): string {
  const unseen = unseenOnFloor(ctx);
  if (unseen.length > 0 && Math.random() < 0.4) {
    const e = unseen[0];
    return `Tu admires le vide ? « ${e.title} » (${e.year}) t'attend ${describeLocation(e).split(", ").slice(1).join(", ")}.`;
  }
  return IDLE[Math.floor(Math.random() * IDLE.length)];
}

/**
 * Salutation à l'arrivée sur un niveau. Règle de parcours : rien n'annonce ce qui
 * se trouve au-dessus de l'étage courant (ni le toit, ni la salle cachée).
 */
export function greetingFor(floor: number, progress?: { rooftopReached: boolean; secretFound: boolean }): string {
  switch (floor) {
    case 0:
      return "Salut, je suis Chrono, ton guide ! Je ne suis qu'un croquis pour l'instant. Prends l'ascenseur au fond du hall : je grandirai à chaque étage.";
    case 1:
      return "Étage 1 : 2006 – 2016 ! Ici, tout tient encore dans des vitrines et des cadres dorés. Lis les pancartes pour gagner des Jetons de Chronos.";
    case 2:
      return "Étage 2 : 2017 – 2026. Les tableaux deviennent des écrans… et moi, je mue. Regarde ma nouvelle coupe !";
    case 3:
      if (progress?.rooftopReached && !progress.secretFound)
        return "Étage 3 : c'est ici que la salle s'est déverrouillée. Cherche du côté de l'ascenseur… une lumière veille sur l'entrée.";
      return "Étage 3 : 2027 – 2036. Les objets lévitent, moi j'ai des implants. On vit une époque formidable.";
    case 4:
      return "Étage 4 : 2037 – 2046. Tout n'est plus que lumière, moi compris. Dernier étage de la collection : prends ton temps.";
    case 5:
      if (progress?.rooftopReached) return "De retour sous la Nuit étoilée ! Le télescope t'attend, et l'ascenseur reste libre.";
      return "Surprise ! Bienvenue sur le toit. Merci du fond du cœur pour ta visite du Panthéon du Progrès. L'ascenseur est désormais libre : tu peux revisiter n'importe quel étage.";
    default:
      return "On est où, là ?";
  }
}

export const ROOFTOP_THANKS =
  "Merci d'avoir parcouru quarante ans de réussites avec moi ! Sous cette Nuit étoilée, je deviens sage : souviens-toi que chaque progrès a ses dérives… L'ascenseur est maintenant débloqué, choisis l'étage de ton choix.";

/** Annonce de fin de visite : la salle easter egg (étage 3) vient de se déverrouiller */
export const SECRET_UNLOCKED =
  "Psst… en fin de visite, une salle vient de se déverrouiller à l'étage 3. Elle ne figure sur aucun plan. Prends l'ascenseur et va jeter un œil près de la cabine.";

/** Dernier étage dont le visiteur a le droit d'entendre parler (pas de spoiler des étages suivants) */
export function visibleFloor(ctx: Pick<MascotContext, "floor" | "rooftopReached">): number {
  return ctx.rooftopReached ? 4 : Math.max(0, Math.min(4, ctx.floor));
}

export function unseenOnFloor(ctx: MascotContext): Exhibit[] {
  return exhibitsOnFloor(ctx.floor).filter((e) => !ctx.viewed.includes(e.id));
}

function has(q: string, ...words: string[]) {
  return words.some((w) => q.includes(w));
}

/** Avant la fin de la visite, la salle n'existe pas encore : aucune allusion précise */
const HINT_LOCKED = "Un secret ? Les meilleurs se méritent : termine d'abord la visite, on en reparlera.";

const HINTS = [
  "Une salle vient de se déverrouiller à l'étage 3… Gagne au casino, le croupier sait des choses.",
  "Au 3e étage, l'ascenseur cache quelque chose dans son dos. Je n'ai rien dit.",
  "À droite des portes de l'ascenseur du 3e étage, un panneau marqué d'un sablier sonne creux. Appuie sur E devant lui.",
];

/** Répond à une question libre du visiteur (moteur local, en français) */
export function answerQuestion(question: string, ctx: MascotContext): string {
  const q = normalize(question);
  if (!q) return "Pose-moi une question : une œuvre, une année, l'ascenseur, le casino…";

  if (has(q, "bonjour", "salut", "coucou", "hello", "bonsoir"))
    return `Salut ! Je suis ${MASCOT_NAME}. Demande-moi « que voir ? », une année (ex. « 2012 ») ou le nom d'une œuvre.`;

  if (has(q, "qui es", "ton nom", "t es qui", "tu es qui", "presente"))
    return `Je suis ${MASCOT_NAME}, guide officiel du musée. Héritier des trombones bavards et des fées qui crient « Hé, écoute ! », je grandis à chaque étage. Actuellement : ${STAGE_NAMES[FLOORS[Math.min(5, Math.max(0, ctx.floor)) as FloorId].mascotStage]}.`;

  if (has(q, "blague", "drole", "rigol", "humour", "vanne"))
    return jokeFor(ctx.floor);

  if (has(q, "secret", "cache", "easter", "derive", "mystere", "panneau")) {
    if (ctx.secretFound) return "La Salle des Dérives ? Tu l'as déjà trouvée… Certaines réussites ont un prix.";
    if (!ctx.rooftopReached) return HINT_LOCKED;
    return HINTS[Math.min(ctx.hintLevel, HINTS.length - 1)];
  }

  if (has(q, "jeton", "casino", "roulette", "parier", "pari", "mise", "croupier"))
    return `Tu as ${ctx.tokens} Jetons de Chronos. Chaque pancarte lue pour la première fois en rapporte 2. À chaque étage, la Machine à Proba Chronologique (au centre de la salle) te propose quiz, paris et roulette. Gagner débloque des anecdotes rares… et parfois des indices.`;

  if (has(q, "pingu", "pingouin", "manchot", "arcade", "borne"))
    return "Chaque étage cache un appareil de jeu de son époque. Approche-toi, appuie sur E, et Pingu sautera sur les vrais éléments de la page pour attraper le poisson doré !";

  if (has(q, "ascenseur", "monter", "descendre", "etage suivant", "toit", "rooftop", "dernier etage")) {
    if (ctx.rooftopReached) return "Depuis la fin de ta visite, l'ascenseur est libre : entre dans la cabine et choisis n'importe quel étage.";
    return "Entre dans la cabine au fond de la salle (côté nord) : les portes se ferment et tu montes d'un étage. Sens unique ! Ce qui t'attend au bout ? Je ne dirai rien.";
  }

  if (has(q, "commande", "touche", "clavier", "bouger", "deplacer", "souris", "controle"))
    return "ZQSD ou les flèches pour marcher, Maj pour courir, Espace pour sauter, la souris pour regarder, E ou clic pour interagir, C pour me parler, Échap pour le menu.";

  if (has(q, "credit", "equipe", "qui a fait", "auteur", "createur", "universite"))
    return "Les crédits sont dans le menu : appuie sur Échap, puis « Crédits ».";

  if (has(q, "que voir", "quoi voir", "conseil", "suivant", "pas vu", "reste", "visiter", "oeuvre", "recommand")) {
    const unseen = unseenOnFloor(ctx);
    if (ctx.floor === 0) return "Au rez-de-chaussée, jette un œil au panneau des commandes, puis file dans l'ascenseur au fond du hall !";
    if (ctx.floor === 5) return "Ici, contemple le ciel : le télescope est là pour ça. Pour revoir des œuvres, prends l'ascenseur : il est libre maintenant.";
    if (unseen.length === 0) return "Tu as tout vu à cet étage, bravo ! Direction l'ascenseur pour la suite.";
    const e = unseen[0];
    return `Il te reste ${unseen.length} œuvre${unseen.length > 1 ? "s" : ""} ici. Je te conseille « ${e.title} » (${e.year}) : ${describeLocation(e)}.`;
  }

  const year = q.match(/\b(20[0-4]\d)\b/);
  if (year) {
    const y = Number(year[1]);
    const known = EXHIBITS.filter((e) => e.floor <= visibleFloor(ctx));
    const list = known.filter((e) => e.year === y);
    if (list.length) return list.map((e) => `${e.year} — « ${e.title} » : ${e.short} (${describeLocation(e)})`).join(" ");
    if (EXHIBITS.some((e) => e.year === y)) return `${y} ? Patience : cette époque t'attend plus loin dans la visite.`;
    const near = [...known].sort((a, b) => Math.abs(a.year - y) - Math.abs(b.year - y))[0];
    if (!near) return "Monte d'abord à l'étage 1 : c'est là que commence la collection.";
    return `Aucune œuvre exactement en ${y}. La plus proche que tu puisses voir : « ${near.title} » (${near.year}).`;
  }

  // Pas de spoiler : seules les œuvres des étages déjà ouverts au visiteur
  const found = searchExhibits(question).filter((e) => e.floor <= visibleFloor(ctx));
  if (found.length) {
    const e = found[0];
    return `« ${e.title} » (${e.year}) : ${e.short} Tu la trouveras ${describeLocation(e)}.`;
  }

  return "Je ne suis qu'un guide de musée, pas un oracle… Essaie « que voir ? », une année entre 2006 et 2046, ou le nom d'une invention.";
}
