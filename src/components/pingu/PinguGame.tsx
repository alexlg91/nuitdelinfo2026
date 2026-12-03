"use client";
/**
 * Défi 3 — « Le pingouin prend la page ! »
 * Pingu sort de la borne d'arcade et s'installe dans le DOM. Il scanne les VRAIS éléments
 * de la page (getBoundingClientRect) et les transforme en terrain de jeu :
 *   - bord supérieur des éléments  → plateformes (traversables par le dessous)
 *   - [data-pingu="wall"]          → murs pleins
 *   - [data-pingu="ladder"]        → échelles (↑/↓)
 *   - [data-pingu="hazard"]        → obstacles (retour au départ)
 *   - [data-pingu="goal"]          → poisson doré = clé de l'étage (+5 jetons, une fois par étage)
 * Le HUD et la mascotte, eux aussi dans le DOM, deviennent des plateformes.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { exhibitsOnFloor } from "@/lib/exhibits";
import { FLOORS } from "@/lib/floors";
import { CREDITS } from "@/lib/credits";
import { apiPost } from "@/lib/client/api";
import { ambient } from "@/lib/client/audio";
import { useMuseum, type ServerVisitorState } from "@/store/museum";

type Kind = "platform" | "wall" | "ladder" | "hazard" | "goal";
interface Solid {
  kind: Kind;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const W = 34;
const H = 40;
const GRAVITY = 2100;
const JUMP = 790;
const MOVE = 270;
const CLIMB = 230;
const MAX_FALL = 1400;
const COYOTE = 0.09;

const SCAN_SELECTOR = "[data-pingu], .pingu-page h2, .pingu-page h3, .pingu-page article, .pingu-page button, .pingu-page p";
const KIND_COLOR: Record<Kind, string> = { platform: "#22d3ee", wall: "#f97316", ladder: "#a3e635", hazard: "#ef4444", goal: "#facc15" };

/** Scan du DOM réel : chaque élément visible devient un objet physique */
function scanDom(): Solid[] {
  const out: Solid[] = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  document.querySelectorAll<HTMLElement>(SCAN_SELECTOR).forEach((el) => {
    if (el.closest("[data-pingu-ignore]")) return;
    const attr = el.dataset.pingu;
    if (attr === "ignore") return;
    const r = el.getBoundingClientRect();
    if (r.width < 14 || r.height < 8 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.15) return;
    const kind: Kind = attr === "wall" || attr === "ladder" || attr === "hazard" || attr === "goal" ? attr : "platform";
    out.push({ kind, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom });
  });
  return out;
}

function overlap(ax: number, ay: number, aw: number, ah: number, s: Solid, pad = 0) {
  return ax + aw - pad > s.x1 && ax + pad < s.x2 && ay + ah - pad > s.y1 && ay + pad < s.y2;
}

function PinguSprite() {
  return (
    <svg width={W} height={H} viewBox="0 0 34 40" aria-hidden>
      <ellipse cx="17" cy="23" rx="13" ry="15" fill="#111827" />
      <ellipse cx="17" cy="26" rx="8.5" ry="11" fill="#f8fafc" />
      <circle cx="17" cy="11" r="9" fill="#111827" />
      <ellipse cx="17" cy="13" rx="6" ry="5" fill="#f8fafc" />
      <circle cx="14.5" cy="11" r="1.6" fill="#111827" />
      <circle cx="19.5" cy="11" r="1.6" fill="#111827" />
      <circle cx="15" cy="10.5" r="0.5" fill="#fff" />
      <circle cx="20" cy="10.5" r="0.5" fill="#fff" />
      <path d="M17 13 l6 1.8 l-6 1.8 z" fill="#f59e0b" />
      <ellipse cx="11" cy="38.5" rx="4.5" ry="1.8" fill="#f59e0b" />
      <ellipse cx="23" cy="38.5" rx="4.5" ry="1.8" fill="#f59e0b" />
      <path d="M5 20 q-3 8 2 13" stroke="#111827" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M29 20 q3 8 -2 13" stroke="#111827" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Contenu de la « Gazette » : de vrais éléments DOM, propres à chaque étage */
function useGazette(floor: number) {
  return useMemo(() => {
    if (floor >= 1 && floor <= 4) {
      return exhibitsOnFloor(floor).map((e) => ({ k: e.id, kicker: String(e.year), title: e.title, text: e.short }));
    }
    if (floor === 0) {
      return [
        { k: "team", kicker: "Équipe", title: CREDITS.team, text: CREDITS.members.join(", ") },
        { k: "uni", kicker: "Établissement", title: CREDITS.university, text: `${CREDITS.faculty} · ${CREDITS.school}` },
        { k: "event", kicker: "Événement", title: CREDITS.event, text: "Une nuit, cinq défis, quarante ans de réussites." },
        { k: "tip1", kicker: "Astuce", title: "Jetons de Chronos", text: "Chaque pancarte lue rapporte 2 jetons." },
        { k: "tip2", kicker: "Astuce", title: "Ascenseur", text: "Sens unique vers le haut, jusqu'au Rooftop." },
        { k: "tip3", kicker: "Astuce", title: "Chrono", text: "Appuie sur C pour poser une question." },
      ];
    }
    return [
      { k: "m1", kicker: "Rooftop", title: "Merci !", text: "Vous avez parcouru quarante ans de progrès." },
      { k: "m2", kicker: "Van Gogh", title: "La Nuit étoilée", text: "Un ciel peint en shader, tourbillons compris." },
      { k: "m3", kicker: "Ascenseur", title: "Accès libre", text: "Revisitez n'importe quel étage." },
      { k: "m4", kicker: "Secret", title: "Étage 3", text: "Avez-vous trouvé la Salle des Dérives ?" },
      { k: "m5", kicker: "Équipe", title: CREDITS.team, text: CREDITS.members.join(", ") },
    ];
  }, [floor]);
}

export function PinguGame() {
  const floor = useMuseum((s) => s.floor);
  const visitorId = useMuseum((s) => s.visitorId);
  const cards = useGazette(floor);
  const top = cards.slice(0, Math.ceil(cards.length / 2) - 1 || 1);
  const bottom = cards.slice(top.length);

  const pinguRef = useRef<HTMLDivElement>(null);
  const solids = useRef<Solid[]>([]);
  const keys = useRef(new Set<string>());
  const jumpQueued = useRef(false);
  const body = useRef({ x: 30, y: 0, vx: 0, vy: 0, onGround: false, climbing: false, facing: 1, coyote: 0, dropUntil: 0, dead: 0, walk: 0 });
  const [showScan, setShowScan] = useState(false);
  const [scanView, setScanView] = useState<Solid[]>([]);
  const [stats, setStats] = useState({ time: 0, falls: 0 });
  const [won, setWon] = useState<null | { granted: number }>(null);
  const [ouch, setOuch] = useState(false);
  const startTime = useRef(performance.now());
  const wonRef = useRef(false);

  const exit = useCallback(() => {
    useMuseum.getState().setPingu(false);
  }, []);

  const respawn = useCallback(() => {
    const b = body.current;
    // Départ au pied de l'échelle la plus basse (sinon en bas à gauche)
    const start = solids.current.filter((s) => s.kind === "ladder").sort((a, c) => c.y2 - a.y2)[0];
    b.x = start ? start.x1 + (start.x2 - start.x1 - W) / 2 : 30;
    b.y = window.innerHeight - H - 2;
    b.vx = 0;
    b.vy = 0;
    b.climbing = false;
    b.onGround = true;
  }, []);

  const restart = useCallback(() => {
    respawn();
    wonRef.current = false;
    setWon(null);
    setStats({ time: 0, falls: 0 });
    startTime.current = performance.now();
  }, [respawn]);

  // Scan initial + périodique (le DOM peut bouger : toasts, bulle de la mascotte, redimensionnement…)
  useEffect(() => {
    const rescan = () => {
      solids.current = scanDom();
      setScanView(solids.current);
    };
    rescan();
    respawn();
    const id = window.setInterval(rescan, 500);
    window.addEventListener("resize", rescan);
    return () => {
      clearInterval(id);
      window.removeEventListener("resize", rescan);
    };
  }, [respawn]);

  // Clavier
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        exit();
        return;
      }
      if (e.code === "KeyR") restart();
      const map: Record<string, string> = {
        ArrowLeft: "left",
        KeyA: "left",
        ArrowRight: "right",
        KeyD: "right",
        ArrowUp: "up",
        KeyW: "up",
        Space: "up",
        ArrowDown: "down",
        KeyS: "down",
      };
      const k = map[e.code];
      if (!k) return;
      e.preventDefault();
      if (k === "up" && !e.repeat) jumpQueued.current = true;
      keys.current.add(k);
    };
    const up = (e: KeyboardEvent) => {
      const k = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", Space: "up", ArrowDown: "down", KeyS: "down" }[e.code];
      if (k) keys.current.delete(k);
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
    };
  }, [exit, restart]);

  // Boucle physique
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let statTick = 0;
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const b = body.current;
      const k = keys.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const list = solids.current;
      const left = k.has("left");
      const right = k.has("right");
      const upKey = k.has("up");
      const downKey = k.has("down");

      if (b.dead > 0) {
        b.dead -= dt;
        if (b.dead <= 0) respawn();
      } else if (!wonRef.current) {
        const cx = b.x + W / 2;
        const ladder = list.find((s) => s.kind === "ladder" && cx > s.x1 - 6 && cx < s.x2 + 6 && b.y + H >= s.y1 - 2 && b.y < s.y2);
        if (ladder && (upKey || downKey) && !(downKey && b.y + H >= ladder.y2 - 1)) b.climbing = true;
        if (!ladder) b.climbing = false;

        if (b.climbing && ladder) {
          b.vx = (Number(right) - Number(left)) * MOVE * 0.55;
          b.vy = (Number(downKey) - Number(upKey)) * CLIMB;
          if (jumpQueued.current && (left || right)) {
            b.climbing = false;
            b.vy = -JUMP * 0.75;
          }
          // Sommet de l'échelle : on y prend pied
          if (b.y + H + b.vy * dt <= ladder.y1) {
            b.y = ladder.y1 - H;
            b.vy = 0;
            b.climbing = false;
            b.onGround = true;
          }
        } else {
          const target = (Number(right) - Number(left)) * MOVE;
          b.vx += (target - b.vx) * (1 - Math.exp(-(b.onGround ? 18 : 7) * dt));
          b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * dt);
          if (b.onGround) b.coyote = COYOTE;
          else b.coyote -= dt;
          if (jumpQueued.current && b.coyote > 0) {
            b.vy = -JUMP;
            b.coyote = 0;
            b.onGround = false;
            ambient.jump();
          }
          if (downKey && b.onGround && b.y + H < vh - 2) b.dropUntil = now + 220;
        }
        jumpQueued.current = false;
        if (left !== right) b.facing = right ? 1 : -1;

        // Axe X + murs
        const prevX = b.x;
        b.x = Math.max(0, Math.min(vw - W, b.x + b.vx * dt));
        for (const s of list) {
          if (s.kind !== "wall" || !overlap(b.x, b.y, W, H, s, 1)) continue;
          b.x = prevX + W / 2 <= s.x1 ? s.x1 - W : prevX >= s.x2 - 1 ? s.x2 : prevX;
          b.vx = 0;
        }

        // Axe Y + plateformes à sens unique
        const prevBottom = b.y + H;
        const prevTop = b.y;
        b.y += b.vy * dt;
        b.onGround = false;
        if (!b.climbing && b.vy >= 0 && now > b.dropUntil) {
          let land = Infinity;
          for (const s of list) {
            if (s.kind === "hazard" || s.kind === "goal") continue;
            if (b.x + W - 6 <= s.x1 || b.x + 6 >= s.x2) continue;
            if (prevBottom <= s.y1 + 1 && b.y + H >= s.y1) land = Math.min(land, s.y1);
          }
          if (land !== Infinity) {
            b.y = land - H;
            b.vy = 0;
            b.onGround = true;
          }
        }
        // Les murs sont aussi pleins par le dessous
        if (b.vy < 0) {
          for (const s of list) {
            if (s.kind === "wall" && overlap(b.x, b.y, W, H, s, 2) && prevTop >= s.y2 - 1) {
              b.y = s.y2;
              b.vy = 0;
            }
          }
        }
        if (b.y + H >= vh) {
          b.y = vh - H;
          b.vy = 0;
          b.onGround = true;
        }
        if (b.y < 0) {
          b.y = 0;
          b.vy = Math.max(0, b.vy);
        }

        // Dangers et objectif
        for (const s of list) {
          if (s.kind === "hazard" && overlap(b.x, b.y, W, H, s, 5)) {
            b.dead = 0.6;
            ambient.lose();
            setOuch(true);
            window.setTimeout(() => setOuch(false), 900);
            setStats((st) => ({ ...st, falls: st.falls + 1 }));
            break;
          }
          if (s.kind === "goal" && overlap(b.x, b.y, W, H, s, 2) && !wonRef.current) {
            wonRef.current = true;
            ambient.win();
            apiPost<{ state: ServerVisitorState; granted: number }>("/api/visitor/reward", { id: visitorId, source: "pingu", floor })
              .then(({ state, granted }) => {
                useMuseum.getState().applyServer(state);
                setWon({ granted });
                if (granted > 0) useMuseum.getState().toast(`Clé de l'étage obtenue : +${granted} Jetons de Chronos !`, "success");
              })
              .catch(() => setWon({ granted: -1 }));
          }
        }
        b.walk += Math.abs(b.vx) * dt * 0.08;
      }

      const el = pinguRef.current;
      if (el) {
        const tilt = b.onGround && Math.abs(b.vx) > 20 ? Math.sin(b.walk * 6) * 8 : b.climbing ? Math.sin(b.y * 0.15) * 6 : 0;
        el.style.transform = `translate(${b.x}px, ${b.y}px) scaleX(${b.facing}) rotate(${tilt}deg)`;
        el.style.opacity = b.dead > 0 ? String(0.3 + 0.7 * Math.abs(Math.sin(now / 60))) : "1";
      }
      statTick += dt;
      if (statTick > 0.25 && !wonRef.current) {
        statTick = 0;
        setStats((st) => ({ ...st, time: (performance.now() - startTime.current) / 1000 }));
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [floor, visitorId, respawn]);

  const counts = scanView.reduce<Record<Kind, number>>((acc, s) => ((acc[s.kind] += 1), acc), { platform: 0, wall: 0, ladder: 0, hazard: 0, goal: 0 });
  const rungs = (n: number) => Array.from({ length: n }, (_, i) => <li key={i} className="h-0 border-t-4 border-amber-200/70" />);

  return (
    <>
      {/* Voile sur la scène 3D (sous le HUD et la mascotte, qui restent des plateformes) */}
      <div className="fixed inset-0 z-[15] bg-[#0b0d12]/80 backdrop-blur-[2px]" />

      <div className="pingu-page fixed inset-x-0 top-[9rem] bottom-0 z-[16] mx-auto grid max-w-6xl grid-cols-[56px_1fr_56px] grid-rows-[auto_1fr_1fr] gap-x-3 px-3 text-white">
        {/* En-tête : titre + barre d'outils */}
        <header className="col-span-2 flex flex-wrap items-end justify-between gap-2 pb-2">
          <div>
            <h2 className="font-serif text-2xl font-bold sm:text-3xl">🐧 Le pingouin prend la page !</h2>
            <p className="text-sm text-white/65">
              Gazette du musée · {FLOORS[floor].name}. Pingu a scanné {scanView.length} éléments réels de cette page : à lui le poisson doré !
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" data-pingu-ignore>
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs">
              ⏱ {stats.time.toFixed(1)} s · 💥 {stats.falls}
            </span>
            <button className="btn px-3 py-1.5 text-xs" onClick={() => setShowScan((v) => !v)} aria-pressed={showScan}>
              {showScan ? "Masquer" : "Voir"} le scan
            </button>
            <button className="btn px-3 py-1.5 text-xs" onClick={restart}>
              ⟲ Recommencer <kbd className="kbd">R</kbd>
            </button>
            <button className="btn btn-accent px-3 py-1.5 text-xs" onClick={exit}>
              Quitter <kbd className="kbd">Échap</kbd>
            </button>
          </div>
        </header>
        <div className="flex items-end justify-center pb-1">
          <span data-pingu="goal" className="animate-float text-4xl drop-shadow-[0_0_12px_rgba(250,204,21,0.8)]" role="img" aria-label="Poisson doré">
            🐟
          </span>
        </div>

        {/* Zone haute : articles + échelle de droite */}
        <div />
        <section className="flex flex-wrap items-end gap-3 self-end pb-6">
          {top.map((c) => (
            <article key={c.k} className="glass max-w-[15rem] flex-1 basis-40 rounded-xl p-3">
              <p className="accent-text text-[11px] font-bold tracking-widest uppercase">{c.kicker}</p>
              <h3 className="text-sm font-bold">{c.title}</h3>
            </article>
          ))}
        </section>
        <ul data-pingu="ladder" className="flex flex-col justify-around border-x-4 border-amber-300/80 bg-amber-200/5" aria-label="Échelle">
          {rungs(10)}
        </ul>

        {/* Zone basse : échelle de gauche + articles (avec obstacles) + palier */}
        <ul data-pingu="ladder" className="flex flex-col justify-around border-x-4 border-amber-300/80 bg-amber-200/5" aria-label="Échelle">
          {rungs(10)}
        </ul>
        <section className="relative flex flex-wrap items-start gap-3 self-start">
          {bottom.map((c, i) => (
            <article key={c.k} className="glass relative max-w-[14rem] flex-1 basis-36 rounded-xl p-3">
              {i % 2 === 1 && (
                <span data-pingu="hazard" className="absolute -top-7 left-1/2 -translate-x-1/2 text-xl" role="img" aria-label="Café renversé (obstacle)">
                  ☕
                </span>
              )}
              <p className="accent-text text-[11px] font-bold tracking-widest uppercase">{c.kicker}</p>
              <h3 className="text-sm font-bold">{c.title}</h3>
              <p className="mt-1 text-xs text-white/70">{c.text}</p>
            </article>
          ))}
          {bottom.length > 2 && (
            <div data-pingu="wall" className="absolute -top-24 left-[46%] h-24 w-4 rounded-t-md bg-gradient-to-b from-orange-300 to-orange-600" title="Colonne (mur)" />
          )}
        </section>
        <div className="self-start">
          <div data-pingu="platform" className="h-3 rounded bg-amber-300/80" title="Palier" />
        </div>
      </div>

      {/* Visualisation du scan DOM */}
      {showScan &&
        scanView.map((s, i) => (
          <div key={i} className="pingu-outline" style={{ left: s.x1, top: s.y1, width: s.x2 - s.x1, height: s.y2 - s.y1, borderColor: KIND_COLOR[s.kind] }} />
        ))}
      {showScan && (
        <div className="glass fixed bottom-3 left-1/2 z-[61] -translate-x-1/2 rounded-full px-4 py-1.5 text-xs" data-pingu-ignore>
          <span style={{ color: KIND_COLOR.platform }}>■ {counts.platform} plateformes</span> · <span style={{ color: KIND_COLOR.ladder }}>■ {counts.ladder} échelles</span> ·{" "}
          <span style={{ color: KIND_COLOR.wall }}>■ {counts.wall} murs</span> · <span style={{ color: KIND_COLOR.hazard }}>■ {counts.hazard} dangers</span>
        </div>
      )}

      {/* Pingu lui-même */}
      <div ref={pinguRef} className="pointer-events-none fixed top-0 left-0 z-[60] origin-center will-change-transform" data-pingu-ignore aria-hidden>
        <PinguSprite />
      </div>
      {ouch && (
        <div className="pointer-events-none fixed inset-x-0 top-1/3 z-[61] text-center text-3xl font-black text-red-300 drop-shadow" role="status">
          Aïe ! Café renversé…
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        Mode Pingu actif. Flèches gauche et droite pour marcher, flèche haut ou Espace pour sauter, haut et bas sur les échelles, Échap pour quitter.
      </p>

      <PinguTouchPad keys={keys} jumpQueued={jumpQueued} />

      {won && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" data-pingu-ignore>
          <div className="glass animate-pop max-w-sm rounded-2xl p-6 text-center" role="dialog" aria-label="Victoire">
            <p className="text-5xl" aria-hidden>
              🐟🗝️
            </p>
            <h2 className="mt-2 text-xl font-bold">Poisson doré attrapé !</h2>
            <p className="mt-1 text-sm text-white/75">
              Clé de l&apos;étage « {FLOORS[floor].name} » obtenue en {stats.time.toFixed(1)} s ({stats.falls} chute{stats.falls > 1 ? "s" : ""}).
            </p>
            <p className="mt-2 font-semibold text-[var(--color-chronos)]">
              {won.granted > 0 ? `+${won.granted} Jetons de Chronos` : won.granted === 0 ? "Clé déjà obtenue : pas de nouveaux jetons" : "Serveur hors ligne : récompense non enregistrée"}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button className="btn" onClick={restart}>
                Rejouer
              </button>
              <button className="btn btn-accent" onClick={exit} autoFocus>
                Retour au musée
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function PinguTouchPad({ keys, jumpQueued }: { keys: React.RefObject<Set<string>>; jumpQueued: React.RefObject<boolean> }) {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => setCoarse(matchMedia("(pointer: coarse)").matches), []);
  if (!coarse) return null;
  const bind = (k: string) => ({
    onPointerDown: () => {
      keys.current.add(k);
      if (k === "up") jumpQueued.current = true;
    },
    onPointerUp: () => keys.current.delete(k),
    onPointerLeave: () => keys.current.delete(k),
    onPointerCancel: () => keys.current.delete(k),
  });
  const btn = "grid h-12 w-12 place-items-center rounded-xl bg-white/15 text-lg select-none active:bg-white/30";
  return (
    <div className="fixed bottom-3 left-1/2 z-[62] flex -translate-x-1/2 gap-2" data-pingu-ignore>
      <button className={btn} aria-label="Gauche" {...bind("left")}>
        ◀
      </button>
      <button className={btn} aria-label="Sauter / monter" {...bind("up")}>
        ▲
      </button>
      <button className={btn} aria-label="Descendre" {...bind("down")}>
        ▼
      </button>
      <button className={btn} aria-label="Droite" {...bind("right")}>
        ▶
      </button>
    </div>
  );
}
