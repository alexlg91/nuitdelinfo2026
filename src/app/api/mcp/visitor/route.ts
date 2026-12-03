import { NextResponse } from "next/server";
import { z } from "zod";
import { EXHIBIT_BY_ID, EXHIBITS } from "@/lib/exhibits";
import { floorLabel } from "@/lib/floors";
import { withApi, readQuery } from "@/lib/server/http";
import { requireApiKey } from "@/lib/server/auth";
import { findVisitor, latestVisitor, toState, visitorIdSchema } from "@/lib/server/visitor";

/** GET /api/mcp/visitor?visitorId= — statut pour le tool MCP get_visitor_status */
export const GET = withApi("MCP", async (req) => {
  requireApiKey(req);
  const { visitorId } = readQuery(req, z.object({ visitorId: visitorIdSchema.optional() }));
  const v = visitorId ? await findVisitor(visitorId) : await latestVisitor();
  const s = toState(v);
  return NextResponse.json({
    ...s,
    currentFloorLabel: floorLabel(s.currentFloor),
    viewedExhibits: s.viewed.map((id) => ({ id, title: EXHIBIT_BY_ID[id]?.title ?? id, year: EXHIBIT_BY_ID[id]?.year })),
    progress: `${s.viewed.length}/${EXHIBITS.length}`,
    elevatorUnlocked: s.rooftopReached,
  });
});
