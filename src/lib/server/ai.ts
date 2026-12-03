/**
 * Accès optionnel à un vrai LLM (Claude) pour le croupier et la mascotte.
 * Sans ANTHROPIC_API_KEY, toutes les fonctions retournent null et le musée
 * utilise ses moteurs locaux (règles + profil du visiteur).
 */
import Anthropic from "@anthropic-ai/sdk";
import { cleanText } from "@/lib/sanitize";
import { logEvent } from "./logger";

let client: Anthropic | null = null;

export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/**
 * Appel court au modèle. Retourne le texte (nettoyé, tronqué) ou null en cas
 * d'indisponibilité, de refus ou d'erreur — l'appelant bascule alors sur le moteur local.
 */
export async function askClaude(system: string, userContent: string, maxChars = 500): Promise<string | null> {
  if (!aiEnabled()) return null;
  client ??= new Anthropic();
  try {
    const response = await client.beta.messages.create(
      {
        model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
        max_tokens: 2000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system,
        messages: [{ role: "user", content: userContent }],
      },
      { timeout: 20_000, maxRetries: 1 },
    );
    if (response.stop_reason === "refusal") return null;
    const text = response.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("")
      .trim();
    return text ? cleanText(text, maxChars) : null;
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err));
    await logEvent({
      level: "warn",
      component: "API/Server",
      message: `Appel IA indisponible, repli sur le moteur local — ${e.message}`,
      stack: e.stack,
      source: "lib/server/ai.ts",
      statusCode: err instanceof Anthropic.APIError ? (err.status ?? null) : null,
    });
    return null;
  }
}
