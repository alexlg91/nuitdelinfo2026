import { NextResponse } from "next/server";
import { z } from "zod";
import { EXHIBITS, searchExhibits } from "@/lib/exhibits";
import { withApi, readQuery } from "@/lib/server/http";

const query = z.object({
  floor: z.coerce.number().int().min(1).max(4).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  q: z.string().max(100).optional(),
});

/** GET /api/exhibits?floor=&year=&q= — catalogue public des œuvres */
export const GET = withApi("API/Server", async (req) => {
  const { floor, year, q } = readQuery(req, query);
  let list = q ? searchExhibits(q) : EXHIBITS;
  if (floor) list = list.filter((e) => e.floor === floor);
  if (year) list = list.filter((e) => e.year === year);
  return NextResponse.json({ count: list.length, exhibits: list });
});
