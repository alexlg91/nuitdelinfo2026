import { NextResponse } from "next/server";
import { withApi } from "@/lib/server/http";
import { prisma } from "@/lib/server/prisma";
import { aiEnabled } from "@/lib/server/ai";

/** GET /api/health — état du site et de la base */
export const GET = withApi("API/Server", async () => {
  await prisma.$queryRaw`SELECT 1`;
  return NextResponse.json({ ok: true, db: "sqlite", ai: aiEnabled() ? "claude" : "local", time: new Date().toISOString() });
});
