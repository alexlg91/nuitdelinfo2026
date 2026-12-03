import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson } from "@/lib/server/http";
import { resetVisitor, visitorIdSchema } from "@/lib/server/visitor";

/** POST /api/visitor/reset — bouton RESET : retour au RDC, progression effacée */
export const POST = withApi("API/Server", async (req) => {
  const { id } = await readJson(req, z.object({ id: visitorIdSchema }));
  return NextResponse.json(await resetVisitor(id));
});
