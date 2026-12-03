import { NextResponse } from "next/server";
import { z } from "zod";
import { EXHIBITS, searchExhibits } from "@/lib/exhibits";
import { describeLocation } from "@/lib/layout";
import { withApi, readQuery } from "@/lib/server/http";
import { requireApiKey } from "@/lib/server/auth";

const query = z.object({
  floor: z.coerce.number().int().min(1).max(4).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  q: z.string().max(100).optional(),
});

/** GET /api/mcp/exhibits — catalogue pour le tool MCP get_museum_exhibits */
export const GET = withApi("MCP", async (req) => {
  requireApiKey(req);
  const { floor, year, q } = readQuery(req, query);
  let list = q ? searchExhibits(q) : EXHIBITS;
  if (floor) list = list.filter((e) => e.floor === floor);
  if (year) list = list.filter((e) => e.year === year);
  return NextResponse.json({
    count: list.length,
    exhibits: list.map((e) => ({
      id: e.id,
      floor: e.floor,
      year: e.year,
      title: e.title,
      short: e.short,
      description: e.description.join(" "),
      support: e.support,
      speculative: e.speculative,
      location: describeLocation(e),
    })),
  });
});
