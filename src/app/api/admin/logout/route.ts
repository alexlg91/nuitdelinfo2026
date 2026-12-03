import { NextResponse } from "next/server";
import { withApi } from "@/lib/server/http";
import { ADMIN_COOKIE } from "@/lib/server/auth";

/** POST /api/admin/logout — ferme la session admin */
export const POST = withApi("API/Server", async () => {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return res;
});
