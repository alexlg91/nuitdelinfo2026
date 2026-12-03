import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson } from "@/lib/server/http";
import { grantReward, visitorIdSchema } from "@/lib/server/visitor";

const PINGU_REWARD = 5;

/** POST /api/visitor/reward — récompense unique par étage (mini-jeu Pingu) */
export const POST = withApi("API/Server", async (req) => {
  const { id, floor } = await readJson(
    req,
    z.object({ id: visitorIdSchema, source: z.literal("pingu"), floor: z.number().int().min(0).max(5) }),
  );
  return NextResponse.json(await grantReward(id, `pingu-${floor}`, PINGU_REWARD));
});
