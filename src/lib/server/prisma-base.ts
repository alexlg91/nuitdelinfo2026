/**
 * Client Prisma « brut », sans extension. Réservé au logger : si l'écriture d'un
 * log échoue, elle ne doit pas être re-capturée par l'extension (récursion).
 */
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { __prismaBase?: PrismaClient };

export const prismaBase: PrismaClient = globalForPrisma.__prismaBase ?? new PrismaClient({ log: ["warn"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.__prismaBase = prismaBase;
