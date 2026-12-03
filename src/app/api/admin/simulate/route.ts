import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";

/**
 * POST /api/admin/simulate — génère de VRAIES erreurs pour la démo jury.
 *  - type "sql" : requête brute sur une table inexistante → capturée par l'extension Prisma (Database/SQL)
 *  - type "api" : exception non gérée dans ce handler → capturée par withApi (API/Server, HTTP 500)
 * (L'erreur « Code » est levée côté navigateur par le dashboard et captée par window.onerror.)
 */
export const POST = withApi("API/Server", async (req) => {
  requireAdmin(req);
  const { type } = await readJson(req, z.object({ type: z.enum(["sql", "api"]) }));

  if (type === "sql") {
    try {
      await prisma.$queryRawUnsafe("SELECT titre, annee FROM salle_des_derives_inexistante WHERE annee > 2046");
    } catch {
      // Déjà journalisée par l'extension Prisma : on répond normalement.
      return NextResponse.json({ ok: true, simulated: "sql" });
    }
    return NextResponse.json({ ok: false, simulated: "sql", note: "La requête n'a pas échoué ?!" });
  }

  // Erreur d'exécution volontaire (TypeError réelle, pas un throw artificiel)
  const machineACafe = { sucres: 2 } as unknown as { cafe: { verser(): void } };
  machineACafe.cafe.verser();
  return NextResponse.json({ ok: false });
});
