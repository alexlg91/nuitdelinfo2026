import { NextResponse } from "next/server";
import { z } from "zod";
import { withApi, readJson, clientIp, HttpError } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/ratelimit";
import { ADMIN_COOKIE, checkAdminCredentials, createSessionToken } from "@/lib/server/auth";

/** POST /api/admin/login — ouvre une session admin (cookie httpOnly signé) */
export const POST = withApi("API/Server", async (req) => {
  if (!rateLimit(`login:${clientIp(req)}`, 10, 60_000)) throw new HttpError(429, "Trop de tentatives de connexion, patientez une minute");
  const { username, password } = await readJson(req, z.object({ username: z.string().max(100), password: z.string().max(200) }));
  if (!checkAdminCredentials(username, password)) throw new HttpError(401, "Identifiants incorrects");
  const { token, maxAge } = createSessionToken(username);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
  return res;
});
