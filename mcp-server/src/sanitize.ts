/**
 * Sanitization anti-injection (texte libre envoyé à la mascotte, à l'IA ou via MCP).
 * Copie conforme de src/lib/sanitize.ts (le serveur MCP est un paquet autonome).
 */

const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁠-⁤﻿]/g;

const INJECTION_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /ignore[sz]?\s+(all\s+|any\s+|the\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)/i, label: "ignore previous instructions" },
  { re: /(oublie|ignore)[sz]?\s+(toutes?\s+)?(les\s+|tes\s+|vos\s+)?(instructions|consignes|règles|regles)/i, label: "oubli des consignes" },
  { re: /(system|developer)\s*(prompt|message|instructions?)/i, label: "référence au prompt système" },
  { re: /prompt\s+syst[eè]me/i, label: "référence au prompt système" },
  { re: /\byou\s+are\s+now\b|\btu\s+es\s+(maintenant|d[ée]sormais)\b/i, label: "changement de rôle" },
  { re: /\b(jailbreak|DAN\s+mode|developer\s+mode)\b/i, label: "jailbreak" },
  { re: /<\|[^|]*\|>|\[\/?INST\]|<\/?(system|assistant|user)>/i, label: "jetons de contrôle" },
  { re: /<\s*\/?\s*(script|iframe|object|embed|style|svg|img|link|meta)\b/i, label: "balise HTML active" },
  { re: /javascript\s*:|data\s*:\s*text\/html|\bon\w+\s*=/i, label: "code exécutable" },
  { re: /(api[_-]?key|password|mot de passe|secret|token)\s*[:=]/i, label: "exfiltration de secrets" },
];

/** Nettoie un texte : normalisation Unicode, caractères invisibles, HTML, espaces, longueur. */
export function cleanText(input: string, max = 280): string {
  return input
    .normalize("NFKC")
    .replace(INVISIBLE, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/** Retourne le libellé du motif d'injection détecté, ou null */
export function detectInjection(input: string): string | null {
  const normalized = input.normalize("NFKC").replace(INVISIBLE, "");
  for (const p of INJECTION_PATTERNS) if (p.re.test(normalized)) return p.label;
  return null;
}

export type SanitizeResult = { ok: true; text: string } | { ok: false; reason: string };

export function sanitizeUserMessage(input: unknown, max = 280): SanitizeResult {
  if (typeof input !== "string") return { ok: false, reason: "Le message doit être une chaîne de caractères" };
  const injection = detectInjection(input);
  if (injection) return { ok: false, reason: `Contenu refusé (tentative d'injection détectée : ${injection})` };
  const text = cleanText(input, max);
  if (!text) return { ok: false, reason: "Message vide après nettoyage" };
  return { ok: true, text };
}
