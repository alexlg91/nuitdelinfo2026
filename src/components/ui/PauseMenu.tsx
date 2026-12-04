"use client";
/**
 * Menu Échap : seul endroit où s'affichent les informations de visite (étage, jetons,
 * progression, ascenseur), les réglages (guide Chrono, graphismes, son), les commandes,
 * les crédits et le RESET.
 */
import { openModal } from "@/lib/client/actions";
import { pointerLockSupported, resumeControl } from "@/lib/client/pointer";
import { exhibitsOnFloor } from "@/lib/exhibits";
import { FLOORS } from "@/lib/floors";
import { MASCOT_NAME } from "@/lib/mascot-brain";
import { useMuseum } from "@/store/museum";
import { FREQ_LABELS, QUALITY_LABELS, usePrefs, type GraphicsQuality, type MascotFrequency } from "@/store/prefs";
import { prefersReducedMotion, useAutoQuality } from "@/components/museum/graphics";
import { AudioControl, ResetButton } from "./HUD";
import { Modal } from "./Modal";

const QUICK_KEYS: [string, string][] = [
  ["ZQSD", "se déplacer"],
  ["Maj", "courir"],
  ["Espace", "sauter"],
  ["E", "interagir"],
  ["C", `parler à ${MASCOT_NAME}`],
  ["M", "son"],
];

function StatusCard() {
  const floor = useMuseum((s) => s.floor);
  const tokens = useMuseum((s) => s.tokens);
  const viewed = useMuseum((s) => s.viewed);
  const online = useMuseum((s) => s.serverOnline);
  const free = useMuseum((s) => s.rooftopReached);
  const inSecret = useMuseum((s) => s.inSecretRoom);
  const f = FLOORS[floor];
  const here = exhibitsOnFloor(floor);
  const seenHere = here.filter((e) => viewed.includes(e.id)).length;
  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.04] p-3" aria-label="Position et progression">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-14 shrink-0 place-items-center rounded-xl text-sm font-black text-black" style={{ background: f.accent }}>
          {f.short}
        </div>
        <div className="min-w-0">
          <p className="truncate text-base leading-tight font-bold">{inSecret ? "Salle des Dérives" : f.name}</p>
          <p className="truncate text-xs text-white/65">{inSecret ? "Ce que le musée ne montre pas" : `${f.era} · ${f.support}`}</p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-white/10 px-2.5 py-1 font-semibold">
          <span aria-hidden>⏳</span> <span className="text-[var(--color-chronos)]">{tokens}</span> Jetons de Chronos
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-white/80">
          <span aria-hidden>📜</span> {viewed.length} œuvre{viewed.length > 1 ? "s" : ""} lue{viewed.length > 1 ? "s" : ""}
          {here.length > 0 && ` · ${seenHere}/${here.length} à cet étage`}
        </span>
        {!online && <span className="rounded-full bg-amber-500/25 px-2.5 py-1 text-xs font-semibold text-amber-100">Hors ligne</span>}
      </div>
      <p className="mt-2 text-[11px] text-white/55">Ascenseur : {free ? "accès libre à tous les étages" : "sens unique, il monte d'un étage à chaque trajet"}</p>
    </section>
  );
}

function MascotSettings() {
  const enabled = usePrefs((s) => s.mascotEnabled);
  const frequency = usePrefs((s) => s.mascotFrequency);
  const setMascot = usePrefs((s) => s.setMascot);
  return (
    <section className="rounded-xl border border-white/10 p-3" aria-label={`Réglages du guide ${MASCOT_NAME}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">Guide {MASCOT_NAME}</span>
        <button className={`btn px-3 py-1.5 text-xs ${enabled ? "btn-accent" : ""}`} onClick={() => setMascot({ enabled: !enabled })} aria-pressed={enabled}>
          {enabled ? "Activé" : "Désactivé"}
        </button>
      </div>
      <label className={`mt-2 flex items-center justify-between gap-2 text-xs text-white/75 ${enabled ? "" : "opacity-50"}`}>
        Fréquence des interventions
        <span className="font-semibold text-white">{FREQ_LABELS[frequency]}</span>
      </label>
      <input
        type="range"
        min={0}
        max={3}
        step={1}
        value={frequency}
        disabled={!enabled}
        onChange={(e) => setMascot({ frequency: Number(e.target.value) as MascotFrequency })}
        className="mt-1 w-full accent-[var(--accent)]"
        aria-label={`Fréquence des interventions de ${MASCOT_NAME}`}
        aria-valuetext={FREQ_LABELS[frequency]}
      />
      <p className="mt-1 text-[11px] text-white/50">
        {MASCOT_NAME} vous suit dans les salles. <kbd className="kbd">C</kbd> pour lui poser une question.
      </p>
    </section>
  );
}

const QUALITY_HINTS: Record<GraphicsQuality, string> = {
  low: "Rendu direct, sans post-traitement ni reflets : pour les machines modestes.",
  medium: "Bloom, tone mapping AgX et reflets légers, sans occlusion ambiante.",
  high: "Occlusion ambiante N8AO, Bloom, reflets des sols et effets d'étage complets.",
};

function GraphicsSettings() {
  const quality = usePrefs((s) => s.quality);
  const setQuality = usePrefs((s) => s.setQuality);
  const degrade = useAutoQuality((s) => s.degrade);
  const choose = (q: GraphicsQuality) => {
    setQuality(q);
    // Nouveau choix explicite : la dégradation automatique repart de zéro
    useAutoQuality.getState().setDegrade(0);
  };
  return (
    <section className="rounded-xl border border-white/10 p-3" aria-label="Qualité graphique">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">Graphismes</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Qualité graphique">
          {(["low", "medium", "high"] as const).map((q) => (
            <button
              key={q}
              role="radio"
              aria-checked={quality === q}
              className={`btn px-2.5 py-1.5 text-xs ${quality === q ? "btn-accent" : ""}`}
              onClick={() => choose(q)}
            >
              {QUALITY_LABELS[q]}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1.5 text-[11px] text-white/55">{QUALITY_HINTS[quality]}</p>
      {degrade > 0 && <p className="mt-1 text-[11px] text-amber-200/80">Allégé automatiquement pour rester fluide sur cette machine.</p>}
      {prefersReducedMotion() && <p className="mt-1 text-[11px] text-white/55">Animations réduites (préférence du système respectée).</p>}
    </section>
  );
}

export function PauseMenu() {
  const floor = useMuseum((s) => s.floor);
  const resume = () => {
    useMuseum.getState().setPaused(false);
    if (pointerLockSupported()) resumeControl();
  };
  return (
    <Modal size="lg" kicker={`${FLOORS[floor].name} · ${FLOORS[floor].era}`} title="Pause" onClose={resume}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <button className="btn btn-accent py-3 text-base" onClick={resume} data-autofocus>
            ▶ Reprendre la visite
          </button>
          <StatusCard />
          <div className="grid grid-cols-2 gap-2">
            <button className="btn py-2.5" onClick={() => openModal({ kind: "controls" })}>
              ⌨️ Commandes
            </button>
            <button className="btn py-2.5" onClick={() => openModal({ kind: "credits" })}>
              ★ Crédits
            </button>
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-white/10 p-3 text-xs text-white/75" aria-label="Commandes principales">
            {QUICK_KEYS.map(([k, label]) => (
              <div key={k} className="flex items-center gap-2">
                <dt>
                  <kbd className="kbd">{k}</kbd>
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="grid content-start gap-2">
          <MascotSettings />
          <GraphicsSettings />
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
            <span className="text-sm text-white/75">Musique d&apos;ambiance</span>
            <AudioControl compact />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/20 p-3">
            <span className="text-xs text-white/75">Recommencer depuis le hall (jetons et progression effacés)</span>
            <ResetButton />
          </div>
          <a className="btn py-2 text-xs" href="/admin/logs" target="_blank" rel="noreferrer">
            🧾 Journal des erreurs
          </a>
        </div>
      </div>
    </Modal>
  );
}
