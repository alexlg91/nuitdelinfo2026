/**
 * Défi 1 — « All in sur l'expérience utilisateur » : le croupier IA.
 *
 * Le croupier analyse le parcours du visiteur (œuvres consultées, étages
 * explorés) pour :
 *   - générer des défis de prédiction / quiz à enjeux ;
 *   - calculer des cotes personnalisées (une œuvre déjà lue = cote serrée,
 *     une œuvre jamais vue = grosse cote) ;
 *   - récompenser les gains par des anecdotes rares ou des indices vers
 *     l'Easter Egg.
 *
 * Toute la logique de résolution est côté serveur : la bonne réponse n'est
 * jamais envoyée au navigateur avant la résolution du pari.
 * Aucun argent réel : les Jetons de Chronos n'ont aucune valeur marchande.
 */
import { EXHIBITS, EXHIBIT_BY_ID, type Exhibit } from "@/lib/exhibits";
import { FLOORS } from "@/lib/floors";
import { prisma } from "./prisma";
import { HttpError } from "./http";
import { findVisitor, parseVisitorLists, toState, type VisitorState } from "./visitor";
import { aiEnabled, askClaude } from "./ai";

export type ChallengeKind = "quiz" | "prediction" | "roulette";

export interface ChallengeOption {
  label: string;
  odds: number;
}

export interface Challenge {
  id: number;
  kind: ChallengeKind;
  title: string;
  question: string;
  options: ChallengeOption[];
  /** Probabilité de gain estimée par le croupier (0..1) */
  estimatedChance: number;
  note: string;
}

export interface CasinoOffer {
  commentary: string;
  aiPowered: boolean;
  profile: { viewed: number; total: number; favoriteFloor: number | null; tokens: number };
  challenges: Challenge[];
}

export const MAX_STAKE = 25;

/**
 * Dernier étage dont le croupier peut parler. Règle de parcours : rien ne doit
 * dévoiler les étages pas encore visités (ni le toit) avant la fin de la visite.
 */
function visibleFloorOf(v: { maxFloor: number; rooftopReached: boolean }, floor = 0): number {
  if (v.rooftopReached) return 4;
  return Math.min(4, Math.max(1, v.maxFloor, floor));
}

export const EASTER_EGG_HINTS = [
  "Indice I/III — Tout musée garde une pièce qu'il ne montre pas. Celle-ci s'est déverrouillée au-dessus de l'an 2026…",
  "Indice II/III — Au 3e étage, la machine qui monte cache quelque chose dans son dos.",
  "Indice III/III — À droite des portes de l'ascenseur du 3e étage, un panneau marqué d'un sablier sonne creux. Approche-toi et appuie sur E.",
];

const rnd = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(arr: T[]): T => arr[rnd(arr.length)];
const round1 = (x: number) => Math.round(x * 10) / 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function favoriteFloor(viewed: string[]): number | null {
  const counts = new Map<number, number>();
  for (const id of viewed) {
    const e = EXHIBIT_BY_ID[id];
    if (e) counts.set(e.floor, (counts.get(e.floor) ?? 0) + 1);
  }
  let best: number | null = null;
  let max = 0;
  for (const [f, c] of counts) if (c > max) [best, max] = [f, c];
  return best;
}

// ───────────── Générateurs de défis ─────────────

interface Draft {
  kind: ChallengeKind;
  title: string;
  question: string;
  labels: string[];
  odds: number[];
  answer: number;
  estimatedChance: number;
  note: string;
}

function quizDraft(pool: Exhibit[], viewed: Set<string>, maxFloor: number): Draft {
  // Le croupier privilégie (60 %) une œuvre déjà vue : « tu devrais la connaître… »
  const seen = pool.filter((e) => viewed.has(e.id));
  const target = seen.length > 0 && Math.random() < 0.6 ? pick(seen) : pick(pool);
  const isViewed = viewed.has(target.id);
  const floorVisited = target.floor <= maxFloor;
  const odds = isViewed ? 1.5 : floorVisited ? 2.2 : 3.0;
  const note = isViewed
    ? `Tu as lu la pancarte de « ${target.title} » : cote serrée à ${odds}×.`
    : floorVisited
      ? `Tu es passé devant « ${target.title} » sans lire sa pancarte : cote à ${odds}×.`
      : `Œuvre d'un étage que tu n'as pas encore exploré : grosse cote à ${odds}×.`;

  if (Math.random() < 0.5) {
    // Variante A : en quelle année ?
    const years = new Set<number>([target.year]);
    const candidates = shuffle(EXHIBITS.map((e) => e.year).filter((y) => y !== target.year));
    for (const y of candidates) {
      if (years.size >= 4) break;
      if (Math.abs(y - target.year) <= 8) years.add(y);
    }
    while (years.size < 4) years.add(target.year + (rnd(2) ? 1 : -1) * (1 + rnd(4)));
    const labels = shuffle([...years]).map(String);
    return {
      kind: "quiz",
      title: "Chrono-Quiz",
      question: `En quelle année le musée situe-t-il « ${target.title} » ?`,
      labels,
      odds: labels.map(() => odds),
      answer: labels.indexOf(String(target.year)),
      estimatedChance: isViewed ? 0.8 : 0.35,
      note,
    };
  }
  // Variante B : quelle réussite date de telle année ? (leurres pris parmi les étages visibles)
  const others = shuffle(pool.filter((e) => e.year !== target.year)).slice(0, 3);
  const options = shuffle([target, ...others]);
  return {
    kind: "quiz",
    title: "Chrono-Quiz",
    question: `Quelle réussite le musée date-t-il de ${target.year} ?`,
    labels: options.map((e) => e.title),
    odds: options.map(() => odds),
    answer: options.indexOf(target),
    estimatedChance: isViewed ? 0.8 : 0.4,
    note,
  };
}

function predictionDraft(floor: number, viewed: Set<string>, visible: Exhibit[]): Draft {
  // Au-delà de l'étage 2, le pari porte au moins sur une œuvre d'anticipation.
  // Toutes les œuvres proposées appartiennent aux étages déjà ouverts au visiteur.
  const pool = floor >= 3 ? visible : visible.filter((e) => !e.speculative);
  let a = pick(pool.length ? pool : visible);
  let b = pick(visible.filter((e) => e.year !== a.year));
  const spec = visible.filter((e) => e.speculative && e.year !== a.year);
  if (floor >= 3 && !a.speculative && !b.speculative && spec.length) b = pick(spec);
  if (Math.random() < 0.5) [a, b] = [b, a];
  const gap = Math.abs(a.year - b.year);
  let base = gap <= 1 ? 2.4 : gap <= 3 ? 1.9 : 1.5;
  const bothUnseen = !viewed.has(a.id) && !viewed.has(b.id);
  if (bothUnseen) base += 0.4;
  const odds = round1(base);
  const chance = Math.max(0.3, Math.min(0.9, 0.5 + gap * 0.04 - (bothUnseen ? 0.1 : 0)));
  return {
    kind: "prediction",
    title: "Pari chronologique",
    question: "Selon la chronologie du musée, laquelle de ces réussites survient en premier ?",
    labels: [a.title, b.title],
    odds: [odds, odds],
    answer: a.year < b.year ? 0 : 1,
    estimatedChance: chance,
    note: `Écart de ${gap} an${gap > 1 ? "s" : ""} entre les deux : le croupier estime ta probabilité de réussite à ${Math.round(chance * 100)} %.`,
  };
}

function rouletteDraft(viewed: Set<string>, visibleFloor: number): Draft {
  // Plus une époque est inexplorée, plus son secteur est large : le croupier
  // t'oriente vers ce que tu n'as pas encore vu. Les étages pas encore visités
  // sont regroupés dans un secteur mystère (aucun spoiler sur la suite).
  const sectors = ([1, 2, 3, 4] as const)
    .filter((f) => f <= visibleFloor)
    .map((f) => {
      const unseen = EXHIBITS.filter((e) => e.floor === f && !viewed.has(e.id)).length;
      return { label: `${FLOORS[f].era} (${FLOORS[f].short})`, weight: 2 + unseen };
    });
  if (visibleFloor < 4) sectors.push({ label: "✦ Époque inexplorée", weight: 2 + 2 * (4 - visibleFloor) });
  sectors.push({ label: "✦ 2046 — Jackpot", weight: 0.8 });
  const total = sectors.reduce((s, x) => s + x.weight, 0);
  const odds = sectors.map((s) => Math.max(1.2, round1((0.95 * total) / s.weight)));
  const best = sectors.reduce((m, s) => (s.weight > m.weight ? s : m), sectors[0]);
  return {
    kind: "roulette",
    title: "Roulette chronologique",
    question: "Sur quelle époque la bille va-t-elle s'arrêter ?",
    labels: sectors.map((s) => s.label),
    odds,
    answer: -1, // tiré au sort au moment du pari
    estimatedChance: best.weight / total,
    note: "Les secteurs des époques que tu n'as pas explorées sont plus larges. Le croupier aime les visiteurs curieux.",
  };
}

// ───────────── API publique ─────────────

function localCommentary(state: VisitorState, floor: number): string {
  const n = state.viewed.length;
  const fav = favoriteFloor(state.viewed);
  if (n === 0)
    return "Bienvenue à ma table, voyageur du temps. Tu n'as lu aucune pancarte : mes cotes sont généreuses… mais tu joues à l'aveugle. Lis quelques œuvres pour gagner des jetons et des réponses.";
  const favTxt = fav ? `Ton époque favorite semble être ${FLOORS[fav as 1].era}.` : "";
  const floorTxt = floor >= 1 && floor <= 4 ? `Nous sommes à l'${FLOORS[floor as 1].name.toLowerCase()} : ${FLOORS[floor as 1].era}.` : "";
  return `J'ai analysé ton parcours : ${n} œuvre${n > 1 ? "s" : ""} consultée${n > 1 ? "s" : ""} sur ${EXHIBITS.length}. ${favTxt} ${floorTxt} Mes cotes s'ajustent à ce que tu sais… et à ce que tu ignores.`.replace(/\s+/g, " ");
}

export async function createOffer(visitorId: string, floor: number): Promise<CasinoOffer> {
  const v = await findVisitor(visitorId);
  const state = toState(v);
  const viewed = new Set(state.viewed);
  const maxFloor = Math.max(1, state.maxFloor);
  const visibleFloor = visibleFloorOf(state, floor);
  const pool = EXHIBITS.filter((e) => e.floor <= visibleFloor);

  const drafts = [quizDraft(pool, viewed, maxFloor), predictionDraft(floor, viewed, pool), rouletteDraft(viewed, visibleFloor)];

  await prisma.casinoBet.deleteMany({ where: { visitorId, status: "offered" } });
  const challenges: Challenge[] = [];
  for (const d of drafts) {
    const options = d.labels.map((label, i) => ({ label, odds: d.odds[i] }));
    const row = await prisma.casinoBet.create({
      data: {
        visitorId,
        floor,
        kind: d.kind,
        question: d.question,
        options: JSON.stringify(options),
        answer: d.answer,
        odds: Math.max(...d.odds),
      },
    });
    challenges.push({
      id: row.id,
      kind: d.kind,
      title: d.title,
      question: d.question,
      options,
      estimatedChance: d.estimatedChance,
      note: d.note,
    });
  }

  let commentary = localCommentary(state, floor);
  let aiPowered = false;
  if (aiEnabled()) {
    const titles = state.viewed.map((id) => EXHIBIT_BY_ID[id]?.title).filter(Boolean).join(" ; ") || "aucune";
    const ai = await askClaude(
      "Tu es le croupier d'un casino rétro-futuriste installé au Panthéon du Progrès, un musée des réussites de l'humanité (2006-2046). " +
        "Les mises sont des Jetons de Chronos sans valeur réelle. Réponds en français, 2 phrases maximum, ton élégant et taquin, " +
        "en t'appuyant sur le parcours du visiteur. N'invente aucune règle, aucun chiffre et ne donne aucune réponse aux défis.",
      `Étage actuel : ${floor}. Jetons : ${state.tokens}. Œuvres consultées (${state.viewed.length}/${EXHIBITS.length}) : ${titles}.`,
      320,
    );
    if (ai) {
      commentary = ai;
      aiPowered = true;
    }
  }

  return {
    commentary,
    aiPowered,
    profile: { viewed: state.viewed.length, total: EXHIBITS.length, favoriteFloor: favoriteFloor(state.viewed), tokens: state.tokens },
    challenges,
  };
}

export interface BetResult {
  won: boolean;
  payout: number;
  stake: number;
  outcomeIndex: number;
  outcomeLabel: string;
  explanation: string;
  reward: { type: "anecdote"; exhibitId: string; title: string; text: string } | { type: "hint"; level: number; text: string } | null;
  state: VisitorState;
}

export async function placeBet(visitorId: string, betId: number, choice: number, stake: number): Promise<BetResult> {
  const bet = await prisma.casinoBet.findUnique({ where: { id: betId } });
  if (!bet || bet.visitorId !== visitorId) throw new HttpError(404, "Défi introuvable pour ce visiteur");
  if (bet.status !== "offered") throw new HttpError(409, "Ce défi a déjà été joué");
  const options = JSON.parse(bet.options) as ChallengeOption[];
  if (choice < 0 || choice >= options.length) throw new HttpError(400, "Choix hors limites");

  const v = await findVisitor(visitorId);
  if (stake < 1 || stake > MAX_STAKE) throw new HttpError(400, `La mise doit être comprise entre 1 et ${MAX_STAKE} jetons`);
  if (stake > v.tokens) throw new HttpError(409, "Pas assez de Jetons de Chronos — lis des pancartes pour en gagner");

  let outcome = bet.answer;
  if (bet.kind === "roulette") {
    // Tirage pondéré : p_i ∝ 1 / cote_i
    const weights = options.map((o) => 1 / o.odds);
    const total = weights.reduce((s, w) => s + w, 0);
    let r = Math.random() * total;
    outcome = weights.findIndex((w) => (r -= w) <= 0);
    if (outcome < 0) outcome = weights.length - 1;
  }
  const won = outcome === choice;
  const payout = won ? Math.round(stake * options[choice].odds) : 0;

  const { unlocked } = parseVisitorLists(v);
  let reward: BetResult["reward"] = null;
  let hintLevel = v.hintLevel;
  if (won) {
    // Anecdotes : uniquement des étages déjà ouverts. Indices : seulement une fois
    // la visite terminée (avant, la salle cachée n'existe pas encore).
    const visibleFloor = visibleFloorOf(v);
    const locked = EXHIBITS.filter((e) => e.floor <= visibleFloor && !unlocked.includes(e.id));
    const wantHint = v.rooftopReached && !v.secretFound && hintLevel < EASTER_EGG_HINTS.length && (Math.random() < 0.5 || locked.length === 0);
    if (wantHint) {
      hintLevel += 1;
      reward = { type: "hint", level: hintLevel, text: EASTER_EGG_HINTS[hintLevel - 1] };
    } else if (locked.length > 0) {
      const { viewed } = parseVisitorLists(v);
      const preferred = locked.filter((e) => viewed.includes(e.id));
      const ex = pick(preferred.length ? preferred : locked);
      unlocked.push(ex.id);
      reward = { type: "anecdote", exhibitId: ex.id, title: ex.title, text: ex.anecdote };
    }
  }

  const [, updated] = await prisma.$transaction([
    prisma.casinoBet.update({
      where: { id: bet.id },
      data: { status: "resolved", stake, choice, won, payout, resolvedAt: new Date(), answer: outcome },
    }),
    prisma.visitor.update({
      where: { id: visitorId },
      data: { tokens: v.tokens - stake + payout, unlocked: JSON.stringify(unlocked), hintLevel },
    }),
  ]);

  const outcomeLabel = options[outcome].label;
  const explanation =
    bet.kind === "roulette"
      ? `La bille s'arrête sur « ${outcomeLabel} ».`
      : won
        ? `Bonne réponse : « ${outcomeLabel} ».`
        : `La bonne réponse était « ${outcomeLabel} ».`;

  return { won, payout, stake, outcomeIndex: outcome, outcomeLabel, explanation, reward, state: toState(updated) };
}
