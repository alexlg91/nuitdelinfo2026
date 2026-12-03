"use client";
/** Verrouillage du pointeur (vue à la première personne), tolérant aux navigateurs capricieux. */

export function pointerLockSupported(): boolean {
  if (typeof document === "undefined") return false;
  const coarse = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
  return "pointerLockElement" in document && !coarse;
}

export function isPointerLocked(el?: Element | null): boolean {
  if (typeof document === "undefined") return false;
  return el ? document.pointerLockElement === el : document.pointerLockElement != null;
}

/**
 * Demande le verrouillage. Chrome rejette la promesse si l'utilisateur vient de
 * quitter le verrouillage (< ~1 s) : on l'ignore, le prochain clic réessaiera.
 */
export function lockPointer(el: HTMLElement) {
  if (!pointerLockSupported() || isPointerLocked(el)) return;
  try {
    const p = el.requestPointerLock() as unknown as Promise<void> | undefined;
    if (p && typeof p.catch === "function") p.catch(() => undefined);
  } catch {
    /* refus silencieux : le mode « glisser pour regarder » prend le relais */
  }
}

export function unlockPointer() {
  if (typeof document === "undefined") return;
  if (document.pointerLockElement) document.exitPointerLock();
}

/** Reprend le contrôle de la caméra après une modale (nécessite un geste utilisateur : clic) */
export function resumeControl() {
  if (typeof document === "undefined") return;
  const canvas = document.querySelector("canvas");
  if (canvas) lockPointer(canvas);
}
