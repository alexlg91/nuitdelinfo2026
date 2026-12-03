/**
 * Service « état de visite » : lecture/écriture du visiteur en base,
 * file de commandes MCP → musée 3D.
 */
import { z } from "zod";
import type { Visitor } from "@prisma/client";
import { EXHIBIT_BY_ID } from "@/lib/exhibits";
import { prisma } from "./prisma";
import { HttpError } from "./http";

export const START_TOKENS = 5;
export const TOKENS_PER_PLAQUE = 2;

export const visitorIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9-]{8,64}$/, "Identifiant visiteur invalide");

export interface VisitorState {
  id: string;
  currentFloor: number;
  maxFloor: number;
  tokens: number;
  viewed: string[];
  unlocked: string[];
  hintLevel: number;
  rewards: string[];
  rooftopReached: boolean;
  secretFound: boolean;
  lastSeenAt: string;
  updatedAt: string;
}

function parseList(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function toState(v: Visitor): VisitorState {
  return {
    id: v.id,
    currentFloor: v.currentFloor,
    maxFloor: v.maxFloor,
    tokens: v.tokens,
    viewed: parseList(v.viewed),
    unlocked: parseList(v.unlocked),
    hintLevel: v.hintLevel,
    rewards: parseList(v.rewards),
    rooftopReached: v.rooftopReached,
    secretFound: v.secretFound,
    lastSeenAt: v.lastSeenAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  };
}

export async function getOrCreateVisitor(id: string): Promise<Visitor> {
  return prisma.visitor.upsert({
    where: { id },
    update: { lastSeenAt: new Date() },
    create: { id, tokens: START_TOKENS },
  });
}

export async function findVisitor(id: string): Promise<Visitor> {
  const v = await prisma.visitor.findUnique({ where: { id } });
  if (!v) throw new HttpError(404, `Visiteur « ${id} » introuvable`);
  return v;
}

/** Visiteur le plus récemment actif (utilisé par le MCP si aucun id n'est fourni) */
export async function latestVisitor(): Promise<Visitor> {
  const v = await prisma.visitor.findFirst({ orderBy: { lastSeenAt: "desc" } });
  if (!v) throw new HttpError(404, "Aucun visiteur n'est encore entré dans le musée. Ouvrez le site et cliquez sur « Entrer ».");
  return v;
}

export const syncSchema = z.object({
  id: visitorIdSchema,
  currentFloor: z.number().int().min(0).max(5),
  rooftopReached: z.boolean().optional(),
  secretFound: z.boolean().optional(),
});

/** Synchronise la position du visiteur. maxFloor et les drapeaux ne peuvent que progresser. */
export async function syncVisitor(input: z.infer<typeof syncSchema>): Promise<VisitorState> {
  const v = await getOrCreateVisitor(input.id);
  const updated = await prisma.visitor.update({
    where: { id: v.id },
    data: {
      currentFloor: input.currentFloor,
      maxFloor: Math.max(v.maxFloor, input.currentFloor),
      rooftopReached: v.rooftopReached || input.rooftopReached === true || input.currentFloor === 5,
      secretFound: v.secretFound || input.secretFound === true,
      lastSeenAt: new Date(),
    },
  });
  return toState(updated);
}

/** Marque une pancarte comme lue ; la première lecture rapporte des Jetons de Chronos */
export async function markViewed(id: string, exhibitId: string): Promise<{ state: VisitorState; granted: number }> {
  if (!EXHIBIT_BY_ID[exhibitId]) throw new HttpError(404, `Œuvre « ${exhibitId} » inconnue`);
  const v = await getOrCreateVisitor(id);
  const viewed = parseList(v.viewed);
  if (viewed.includes(exhibitId)) return { state: toState(v), granted: 0 };
  viewed.push(exhibitId);
  const updated = await prisma.visitor.update({
    where: { id },
    data: { viewed: JSON.stringify(viewed), tokens: { increment: TOKENS_PER_PLAQUE } },
  });
  return { state: toState(updated), granted: TOKENS_PER_PLAQUE };
}

/** Récompense unique (ex. « pingu-3 ») */
export async function grantReward(id: string, key: string, amount: number): Promise<{ state: VisitorState; granted: number }> {
  const v = await getOrCreateVisitor(id);
  const rewards = parseList(v.rewards);
  if (rewards.includes(key)) return { state: toState(v), granted: 0 };
  rewards.push(key);
  const updated = await prisma.visitor.update({
    where: { id },
    data: { rewards: JSON.stringify(rewards), tokens: { increment: amount } },
  });
  return { state: toState(updated), granted: amount };
}

export async function resetVisitor(id: string): Promise<VisitorState> {
  await getOrCreateVisitor(id);
  await prisma.casinoBet.deleteMany({ where: { visitorId: id } });
  await prisma.visitorCommand.deleteMany({ where: { visitorId: id } });
  const updated = await prisma.visitor.update({
    where: { id },
    data: {
      currentFloor: 0,
      maxFloor: 0,
      tokens: START_TOKENS,
      viewed: "[]",
      unlocked: "[]",
      rewards: "[]",
      hintLevel: 0,
      rooftopReached: false,
      secretFound: false,
    },
  });
  return toState(updated);
}

// ───────────── File de commandes (MCP → musée 3D) ─────────────

export type VisitorCommandPayload =
  | { type: "teleport"; floor: number; exhibitId?: string; reason?: string }
  | { type: "mascot"; message: string; mood?: string };

export async function pushCommand(visitorId: string, payload: VisitorCommandPayload) {
  const row = await prisma.visitorCommand.create({
    data: { visitorId, type: payload.type, payload: JSON.stringify(payload) },
  });
  return { id: row.id, createdAt: row.createdAt.toISOString() };
}

const lastSeenWrites = new Map<string, number>();

/** Récupère et consomme les commandes en attente ; met à jour lastSeenAt (au plus toutes les 10 s) */
export async function pullCommands(visitorId: string) {
  const now = Date.now();
  if (now - (lastSeenWrites.get(visitorId) ?? 0) > 10_000) {
    lastSeenWrites.set(visitorId, now);
    await prisma.visitor.updateMany({ where: { id: visitorId }, data: { lastSeenAt: new Date() } });
  }
  const pending = await prisma.visitorCommand.findMany({
    where: { visitorId, consumed: false },
    orderBy: { id: "asc" },
    take: 10,
  });
  if (pending.length === 0) return [];
  await prisma.visitorCommand.updateMany({
    where: { id: { in: pending.map((c) => c.id) } },
    data: { consumed: true },
  });
  return pending.map((c) => ({ id: c.id, ...(JSON.parse(c.payload) as VisitorCommandPayload) }));
}

export function parseVisitorLists(v: Visitor) {
  return { viewed: parseList(v.viewed), unlocked: parseList(v.unlocked), rewards: parseList(v.rewards) };
}
