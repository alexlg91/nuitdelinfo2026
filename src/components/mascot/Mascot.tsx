"use client";
/**
 * Défi 2 — « Faire revenir une mascotte d'antan » : Chrono, héritier de Clippy et Navi.
 *  - vieillit à chaque étage (esquisse → enfant → jeune adulte → cyborg → sage holographique)
 *  - répliques spontanées (inactivité, blagues d'époque), indications vers les œuvres non vues
 *  - questions-réponses (IA Claude si configurée, sinon moteur local hors ligne)
 *  - réglages persistants (activer, fréquence) dans le menu Échap, navigation clavier complète
 * Le personnage lui-même est en 3D dans la scène (museum/Companion.tsx) ; ce composant gère
 * ses répliques (bulle) et le panneau de questions (touche C).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FLOORS } from "@/lib/floors";
import { idleLine, jokeFor, MASCOT_NAME, STAGE_NAMES, answerQuestion, unseenOnFloor, type MascotContext } from "@/lib/mascot-brain";
import { apiPost } from "@/lib/client/api";
import { teleportTo } from "@/lib/client/actions";
import { unlockPointer } from "@/lib/client/pointer";
import { useMuseum } from "@/store/museum";
import { usePrefs } from "@/store/prefs";

/** Intervalle minimal entre deux répliques spontanées, par niveau de fréquence */
const FREQ_INTERVAL = [Infinity, 75_000, 40_000, 20_000];
const IDLE_AFTER = 25_000;

function context(): MascotContext {
  const s = useMuseum.getState();
  return { floor: s.floor, viewed: s.viewed, tokens: s.tokens, hintLevel: s.hintLevel, secretFound: s.secretFound, rooftopReached: s.rooftopReached };
}

const SUGGESTIONS = ["Que voir ici ?", "Comment gagner des jetons ?", "Comment marche l'ascenseur ?", "Un indice ?", "Parle-moi de 2012"];

export function Mascot() {
  const started = useMuseum((s) => s.started);
  const floor = useMuseum((s) => s.floor);
  const queue = useMuseum((s) => s.mascotQueue);
  const chatOpen = useMuseum((s) => s.chatOpen);
  const modal = useMuseum((s) => s.modal);
  const viewed = useMuseum((s) => s.viewed);
  const enabled = usePrefs((s) => s.mascotEnabled);
  const frequency = usePrefs((s) => s.mascotFrequency);
  const hidden = !enabled;
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const [hoverBubble, setHoverBubble] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSpontaneous = useRef(Date.now());
  const stage = FLOORS[floor].mascotStage;
  const current = queue[0];

  // Évolution à chaque changement de stade
  const prevStage = useRef(stage);
  useEffect(() => {
    if (prevStage.current === stage) return;
    const grew = stage > prevStage.current && useMuseum.getState().started;
    prevStage.current = stage;
    if (!grew || hidden) return;
    useMuseum.getState().toast(`${MASCOT_NAME} évolue : ${STAGE_NAMES[stage]} !`, "success");
  }, [stage, hidden]);

  // Durée d'affichage d'une bulle, puis message suivant
  useEffect(() => {
    if (!current) return;
    if (hidden && current.tone === "mcp") useMuseum.getState().toast(`${MASCOT_NAME} : ${current.text}`, "ai");
    if (hoverBubble) return;
    const ms = hidden ? 50 : Math.min(16_000, Math.max(5_000, 3_500 + current.text.length * 45));
    const t = window.setTimeout(() => useMuseum.getState().shiftMascot(), ms);
    return () => clearTimeout(t);
  }, [current, hidden, hoverBubble]);

  // Répliques spontanées : inactivité, blagues d'époque, œuvres non vues
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = useMuseum.getState();
      if (!s.started || s.modal || s.pingu || s.chatOpen || s.mascotQueue.length > 0) return;
      if (hidden || frequency === 0) return;
      const now = Date.now();
      if (now - lastSpontaneous.current < FREQ_INTERVAL[frequency]) return;
      lastSpontaneous.current = now;
      const idle = now - s.lastActivity > IDLE_AFTER;
      const ctx = context();
      if (idle) s.say(idleLine(ctx), "idle");
      else if (Math.random() < 0.55) s.say(jokeFor(s.floor), "joke");
      else s.say(idleLine(ctx), "idle");
    }, 2_000);
    return () => clearInterval(id);
  }, [hidden, frequency]);

  const openChat = useCallback(() => {
    unlockPointer();
    useMuseum.getState().setChatOpen(true);
    window.setTimeout(() => inputRef.current?.focus(), 30);
  }, []);
  const closeChat = useCallback(() => {
    useMuseum.getState().setChatOpen(false);
  }, []);

  // Raccourci clavier « C »
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      const s = useMuseum.getState();
      if (e.code === "KeyC" && s.started && !s.modal && !s.pingu && !e.repeat) {
        e.preventDefault();
        if (hidden) usePrefs.getState().setMascot({ enabled: true });
        openChat();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openChat, hidden]);

  const ask = async (q: string) => {
    const text = q.trim();
    if (!text || thinking) return;
    setThinking(true);
    setQuestion("");
    useMuseum.getState().touch();
    try {
      const { answer } = await apiPost<{ answer: string; source: string }>("/api/mascot", { question: text.slice(0, 500), context: context() });
      useMuseum.getState().say(answer, "answer", true);
    } catch {
      // Hors ligne : le moteur local répond quand même
      useMuseum.getState().say(answerQuestion(text, context()), "answer", true);
    } finally {
      setThinking(false);
    }
  };

  const nextUnseen = useMemo(() => unseenOnFloor({ ...context(), floor, viewed })[0], [floor, viewed]);

  if (!started) return null;

  if (hidden) return null;

  const showBubble = current && !(modal && !current.force);

  return (
    <aside className="pointer-events-none fixed right-3 bottom-3 z-30 flex max-w-[min(420px,calc(100vw-24px))] flex-col items-end gap-2" aria-label={`${MASCOT_NAME}, mascotte guide`}>
      {/* Bulle de dialogue */}
      <div aria-live="polite" aria-atomic="true" className="pointer-events-auto">
        {showBubble && (
          <div
            key={current.id}
            className={`glass animate-pop relative rounded-2xl px-4 py-3 text-sm leading-snug shadow-xl ${current.tone === "mcp" ? "border-violet-400/60" : ""}`}
            onMouseEnter={() => setHoverBubble(true)}
            onMouseLeave={() => setHoverBubble(false)}
            data-pingu="platform"
          >
            <div className="mb-1 flex items-center gap-2 text-[11px] font-bold tracking-wider text-white/60 uppercase">
              {MASCOT_NAME} · {STAGE_NAMES[stage]}
              {current.tone === "mcp" && <span className="rounded bg-violet-500/30 px-1.5 text-violet-100">via MCP</span>}
            </div>
            <p>{current.text}</p>
            <button
              className="absolute top-1.5 right-2 text-xs text-white/50 hover:text-white"
              onClick={() => useMuseum.getState().shiftMascot()}
              aria-label="Fermer la bulle"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Panneau de questions */}
      {chatOpen && (
        <div
          className="glass animate-pop pointer-events-auto w-[min(380px,calc(100vw-24px))] rounded-2xl p-3 shadow-xl"
          role="dialog"
          aria-label={`Poser une question à ${MASCOT_NAME}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              closeChat();
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(question);
            }}
            className="flex gap-2"
          >
            <label htmlFor="chrono-q" className="sr-only">
              Votre question
            </label>
            <input
              id="chrono-q"
              ref={inputRef}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={300}
              placeholder="Pose-moi une question sur le musée…"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              autoComplete="off"
            />
            <button className="btn btn-accent" disabled={thinking || !question.trim()}>
              {thinking ? "…" : "Demander"}
            </button>
          </form>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="rounded-full border border-white/15 px-2.5 py-1 text-xs hover:bg-white/10" onClick={() => void ask(s)} disabled={thinking}>
                {s}
              </button>
            ))}
          </div>
          {nextUnseen && (
            <button
              className="btn mt-2 w-full text-xs"
              onClick={() => {
                closeChat();
                teleportTo(nextUnseen.floor, nextUnseen.id);
                useMuseum.getState().say(`Voilà « ${nextUnseen.title} » (${nextUnseen.year}). Approche-toi de la pancarte et appuie sur E !`, "info", true);
              }}
            >
              📍 Emmène-moi devant une œuvre que je n&apos;ai pas vue
            </button>
          )}
          <div className="mt-2 flex justify-between text-[11px] text-white/50">
            <span>
              <kbd className="kbd">Entrée</kbd> envoyer · <kbd className="kbd">Échap</kbd> fermer
            </span>
            <button className="underline hover:text-white" onClick={closeChat}>
              Fermer
            </button>
          </div>
        </div>
      )}

    </aside>
  );
}
