import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson, clientIp, HttpError } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/ratelimit";
import { requireApiKey } from "@/lib/server/auth";
import { findVisitor, latestVisitor, pushCommand, visitorIdSchema } from "@/lib/server/visitor";
import { sanitizeUserMessage } from "@/lib/sanitize";

const body = z.object({
  visitorId: visitorIdSchema.optional(),
  message: z.string().min(1).max(500),
  mood: z.enum(["joyeux", "taquin", "sage", "alerte"]).default("joyeux"),
});

/** POST /api/mcp/mascot — fait parler Chrono en direct (tool trigger_mascot_message) */
export const POST = withApi("MCP", async (req) => {
  requireApiKey(req);
  if (!rateLimit(`mcp-mascot:${clientIp(req)}`, 30, 60_000)) throw new HttpError(429, "Trop de commandes MCP, patientez une minute");
  const input = await readJson(req, body);
  // Double barrière : le serveur MCP valide déjà, l'API revalide (défense en profondeur)
  const clean = sanitizeUserMessage(input.message, 280);
  if (!clean.ok) throw new HttpError(422, clean.reason);
  const v = input.visitorId ? await findVisitor(input.visitorId) : await latestVisitor();
  const cmd = await pushCommand(v.id, { type: "mascot", message: clean.text, mood: input.mood });
  return NextResponse.json({ queued: true, commandId: cmd.id, visitorId: v.id, message: clean.text });
});
