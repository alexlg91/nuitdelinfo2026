import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson, clientIp, HttpError } from "@/lib/server/http";
import { createOffer, placeBet, MAX_STAKE } from "@/lib/server/croupier";
import { visitorIdSchema } from "@/lib/server/visitor";
import { rateLimit } from "@/lib/server/ratelimit";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("offer"), id: visitorIdSchema, floor: z.number().int().min(0).max(5) }),
  z.object({
    action: z.literal("bet"),
    id: visitorIdSchema,
    betId: z.number().int().positive(),
    choice: z.number().int().min(0).max(10),
    stake: z.number().int().min(1).max(MAX_STAKE),
  }),
]);

/** POST /api/casino — le croupier IA (offre de défis personnalisés, puis résolution des paris) */
export const POST = withApi("API/Server", async (req) => {
  if (!rateLimit(`casino:${clientIp(req)}`, 60, 60_000)) throw new HttpError(429, "Le croupier fait une pause, réessaie dans une minute");
  const input = await readJson(req, body);
  if (input.action === "offer") return NextResponse.json(await createOffer(input.id, input.floor));
  return NextResponse.json(await placeBet(input.id, input.betId, input.choice, input.stake));
});
