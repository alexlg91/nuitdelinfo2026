import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson } from "@/lib/server/http";
import { markViewed, visitorIdSchema } from "@/lib/server/visitor";

/** POST /api/visitor/view — première lecture d'une pancarte = +2 Jetons de Chronos */
export const POST = withApi("API/Server", async (req) => {
  const { id, exhibitId } = await readJson(req, z.object({ id: visitorIdSchema, exhibitId: z.string().max(64) }));
  return NextResponse.json(await markViewed(id, exhibitId));
});
