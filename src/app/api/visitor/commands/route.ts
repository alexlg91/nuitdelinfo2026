import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readQuery } from "@/lib/server/http";
import { pullCommands, visitorIdSchema } from "@/lib/server/visitor";

/** GET /api/visitor/commands?id= — commandes poussées par le serveur MCP (consommées à la lecture) */
export const GET = withApi("API/Server", async (req) => {
  const { id } = readQuery(req, z.object({ id: visitorIdSchema }));
  return NextResponse.json({ commands: await pullCommands(id) });
});
