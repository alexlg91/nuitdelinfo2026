import { withApi, HttpError } from "@/lib/server/http";

/** Toute route /api/* inconnue → 404 journalisée (erreurs serveur web) */
const notFound = withApi("API/Server", async (req) => {
  throw new HttpError(404, `Route API inconnue : ${req.method} ${req.nextUrl.pathname}`);
});

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;

