/** Requêtes de consultation des logs (dashboard admin + API MCP). */
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { LOG_COMPONENTS, LOG_LEVELS } from "@/lib/logging";
import { prisma } from "./prisma";

export const logsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(7),
  component: z.enum(LOG_COMPONENTS).optional(),
  level: z.enum(LOG_LEVELS).optional(),
  q: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export type LogsQuery = z.infer<typeof logsQuerySchema>;

export async function queryLogs({ days, component, level, q, limit }: LogsQuery) {
  const since = new Date(Date.now() - days * 86_400_000);
  const where: Prisma.ErrorLogWhereInput = {
    createdAt: { gte: since },
    ...(component ? { component } : {}),
    ...(level ? { level } : {}),
    ...(q ? { OR: [{ message: { contains: q } }, { source: { contains: q } }, { diagnostic: { contains: q } }] } : {}),
  };
  const [logs, byComponent, byLevel, total] = await Promise.all([
    prisma.errorLog.findMany({ where, orderBy: { createdAt: "desc" }, take: limit }),
    prisma.errorLog.groupBy({ by: ["component"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    prisma.errorLog.groupBy({ by: ["level"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    prisma.errorLog.count({ where }),
  ]);
  return {
    since: since.toISOString(),
    total,
    stats: {
      byComponent: Object.fromEntries(byComponent.map((r) => [r.component, r._count._all])),
      byLevel: Object.fromEntries(byLevel.map((r) => [r.level, r._count._all])),
    },
    logs: logs.map((l) => ({ ...l, createdAt: l.createdAt.toISOString() })),
  };
}
