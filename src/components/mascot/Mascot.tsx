"use client";
/**
 * Défi 2 — « Faire revenir une mascotte d'antan » : Chrono, héritier de Clippy et Navi.
 *  - vieillit à chaque étage (esquisse → enfant → jeune adulte → cyborg → sage holographique)
 *  - répliques spontanées (inactivité, blagues d'époque), indications vers les œuvres non vues
 *  - questions-réponses (IA Claude si configurée, sinon moteur local hors ligne)
 *  - réglages persistants (masquer, fréquence), navigation clavier complète, prefers-reduced-motion
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FLOORS } from "@/lib/floors";
import { idleLine, jokeFor, MASCOT_NAME, STAGE_NAMES, answerQuestion, unseenOnFloor, type MascotContext } from "@/lib/mascot-brain";
import { apiPost } from "@/lib/client/api";
import { teleportTo } from "@/lib/client/actions";
import { unlockPointer } from "@/lib/client/pointer";
import { useMuseum } from "@/store/museum";
import { MascotAvatar } from "./MascotAvatar";

const PREFS_KEY = "chrono-prefs";
const FREQ_LABELS = ["Muet", "Discret", "Normal", "Bavard"] as const;
/** Intervalle minimal entre deux répliques spontanées, par niveau de fréquence */
const FREQ_INTERVAL = [Infinity, 75_000, 40_000, 20_000];
const IDLE_AFTER = 25_000;

interface Prefs {
  hidden: boolean;
  frequency: 0 | 1 | 2 | 3;
}

function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    const f = Number(p.frequency);
    return { hidden: Boolean(p.hidden), frequency: (f >= 0 && f <= 3 ? f : 2) as Prefs["frequency"] };
  } catch {
    return { hidden: false, frequency: 2 };
  }
}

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
  const inSecretRoom = useMuseum((s) => s.inSecretRoom);
  const [prefs, setPrefs] = useState<Prefs>({ hidden: false, frequency: 2 });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const [evolving, setEvolving] = useState(false);
  const [hoverBubble, setHoverBubble] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSpontaneous = useRef(Date.now());
  const stage = FLOORS[floor].mascotStage;
  const current = queue[0];

  // Préférences persistées
  useEffect(() => setPrefs(loadPrefs()), []);
  const updatePrefs = (p: Partial<Prefs>) =>
    setPrefs((prev) => {
      const next = { ...prev, ...p };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* stockage indisponible */
      }
      return next;
    });

  // Évolution à chaque changement de stade
  const prevStage = useRef(stage);
  useEffect(() => {
    if (prevStage.current === stage) return;
    const grew = stage > prevStage.current;
    prevStage.current = stage;
    if (!grew) return;
    setEvolving(true);
    useMuseum.getState().toast(`${MASCOT_NAME} évolue : ${STAGE_NAMES[stage]} !`, "success");
    const t = window.setTimeout(() => setEvolving(false), 1400);
    return () => clearTimeout(t);
  }, [stage]);

  // Durée d'affichage d'une bulle, puis message suivant
  useEffect(() => {
    if (!current) return;
    if (prefs.hidden && current.tone === "mcp") useMuseum.getState().toast(`${MASCOT_NAME} : ${current.text}`, "ai");
    if (hoverBubble) return;
    const ms = prefs.hidden ? 50 : Math.min(16_000, Math.max(5_000, 3_500 + current.text.length * 45));
    const t = window.setTimeout(() => useMuseum.getState().shiftMascot(), ms);
    return () => clearTimeout(t);
  }, [current, prefs.hidden, hoverBubble]);

  // Répliques spontanées : inactivité, blagues d'époque, œuvres non vues
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = useMuseum.getState();
      if (!s.started || s.modal || s.pingu || s.chatOpen || s.mascotQueue.length > 0) return;
      const p = prefs;
      if (p.hidden || p.frequency === 0) return;
      const now = Date.now();
      if (now - lastSpontaneous.current < FREQ_INTERVAL[p.frequency]) return;
      lastSpontaneous.current = now;
      const idle = now - s.lastActivity > IDLE_AFTER;
      const ctx = context();
      if (idle) s.say(idleLine(ctx), "idle");
      else if (Math.random() < 0.55) s.say(jokeFor(s.floor), "joke");
      else s.say(idleLine(ctx), "idle");
    }, 2_000);
    return () => clearInterval(id);
  }, [prefs]);

  const openChat = useCallback(() => {
    unlockPointer();
    useMuseum.getState().setChatOpen(true);
    setSettingsOpen(false);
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
        if (prefs.hidden) updatePrefs({ hidden: false });
        openChat();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openChat, prefs.hidden]);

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

  if (prefs.hidden) {
    return (
      <button
        className="glass btn fixed right-4 bottom-4 z-30 rounded-full"
        onClick={() => updatePrefs({ hidden: false })}
        aria-label={`Afficher ${MASCOT_NAME}, la mascotte`}
        data-pingu="platform"
      >
        <span aria-hidden>⏳</span> {MASCOT_NAME}
      </button>
    );
  }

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

      {/* Réglages */}
      {settingsOpen && (
        <div className="glass animate-pop pointer-events-auto w-64 rounded-2xl p-3 text-sm shadow-xl" role="group" aria-label={`Réglages de ${MASCOT_NAME}`}>
          <label className="flex items-center justify-between gap-2">
            Fréquence des interventions
            <span className="font-semibold">{FREQ_LABELS[prefs.frequency]}</span>
          </label>
          <input
            type="range"
            min={0}
            max={3}
            step={1}
            value={prefs.frequency}
            onChange={(e) => updatePrefs({ frequency: Number(e.target.value) as Prefs["frequency"] })}
            className="mt-1 w-full accent-[var(--accent)]"
            aria-label="Fréquence des interventions de Chrono"
            aria-valuetext={FREQ_LABELS[prefs.frequency]}
          />
          <button className="btn mt-2 w-full" onClick={() => updatePrefs({ hidden: true })}>
            Masquer {MASCOT_NAME}
          </button>
        </div>
      )}

      {/* Avatar + actions */}
      <div className="pointer-events-auto flex items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <button className="glass btn rounded-full px-3 py-1.5 text-xs" onClick={chatOpen ? closeChat : openChat} aria-expanded={chatOpen} aria-keyshortcuts="C">
            💬 Question <kbd className="kbd">C</kbd>
          </button>
          <button className="glass btn rounded-full px-3 py-1.5 text-xs" onClick={() => setSettingsOpen((v) => !v)} aria-expanded={settingsOpen}>
            ⚙️ Réglages
          </button>
        </div>
        <button
          className={`rounded-full ${evolving ? "animate-pop" : "animate-float"} drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]`}
          onClick={chatOpen ? closeChat : openChat}
          aria-label={`Parler à ${MASCOT_NAME}`}
          data-pingu="platform"
        >
          <MascotAvatar stage={stage} talking={Boolean(showBubble) || thinking} size={88} mood={inSecretRoom ? "worried" : "happy"} />
        </button>
      </div>
    </aside>
  );
}
