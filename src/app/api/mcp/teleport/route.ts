import { NextResponse } from "next/server";
import { z } from "zod";
import { EXHIBIT_BY_ID } from "@/lib/exhibits";
import { floorLabel } from "@/lib/floors";
import { withApi, readJson, clientIp, HttpError } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/ratelimit";
import { requireApiKey } from "@/lib/server/auth";
import { findVisitor, latestVisitor, pushCommand, visitorIdSchema } from "@/lib/server/visitor";
import { cleanText } from "@/lib/sanitize";

const body = z.object({
  visitorId: visitorIdSchema.optional(),
  floor: z.number().int().min(0).max(5),
  exhibitId: z.string().max(64).optional(),
  reason: z.string().max(200).optional(),
});

/** POST /api/mcp/teleport — met en file une téléportation pour le tool teleport_visitor_to_floor */
export const POST = withApi("MCP", async (req) => {
  requireApiKey(req);
  if (!rateLimit(`mcp-teleport:${clientIp(req)}`, 30, 60_000)) throw new HttpError(429, "Trop de commandes MCP, patientez une minute");
  const input = await readJson(req, body);
  if (input.exhibitId) {
    const ex = EXHIBIT_BY_ID[input.exhibitId];
    if (!ex) throw new HttpError(404, `Œuvre « ${input.exhibitId} » inconnue`);
    if (ex.floor !== input.floor) throw new HttpError(400, `L'œuvre « ${ex.title} » est à l'étage ${ex.floor}, pas à l'étage ${input.floor}`);
  }
  const v = input.visitorId ? await findVisitor(input.visitorId) : await latestVisitor();
  const cmd = await pushCommand(v.id, {
    type: "teleport",
    floor: input.floor,
    exhibitId: input.exhibitId,
    reason: input.reason ? cleanText(input.reason, 200) : undefined,
  });
  return NextResponse.json({
    queued: true,
    commandId: cmd.id,
    visitorId: v.id,
    from: floorLabel(v.currentFloor),
    to: floorLabel(input.floor),
    exhibit: input.exhibitId ? EXHIBIT_BY_ID[input.exhibitId].title : null,
  });
});
