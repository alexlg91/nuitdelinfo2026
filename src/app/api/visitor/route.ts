import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson, readQuery } from "@/lib/server/http";
import { getOrCreateVisitor, syncSchema, syncVisitor, toState, visitorIdSchema } from "@/lib/server/visitor";

/** GET /api/visitor?id= — état de visite (créé si absent) */
export const GET = withApi("API/Server", async (req) => {
  const { id } = readQuery(req, z.object({ id: visitorIdSchema }));
  const v = await getOrCreateVisitor(id);
  return NextResponse.json(toState(v));
});

/** POST /api/visitor — synchronise l'étage courant et la progression */
export const POST = withApi("API/Server", async (req) => {
  const body = await readJson(req, syncSchema);
  return NextResponse.json(await syncVisitor(body));
});
