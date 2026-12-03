"use client";
/** Application du musée : scène 3D + HUD + mascotte + modales + mini-jeu Pingu. */
import { useEffect, useRef, useState } from "react";
import { FLOORS } from "@/lib/floors";
import { ambient } from "@/lib/client/audio";
import { unlockPointer } from "@/lib/client/pointer";
import { useMuseumSync } from "@/hooks/useMuseumSync";
import { useMuseum } from "@/store/museum";
import MuseumCanvas from "@/components/museum/MuseumCanvas";
import { ErrorBoundary } from "@/components/system/ErrorBoundary";
import { Mascot } from "@/components/mascot/Mascot";
import { PinguGame } from "@/components/pingu/PinguGame";
import { CenterOverlay, HUD } from "./HUD";
import { IntroScreen } from "./IntroScreen";
import { Modals } from "./Modals";
import { FadeOverlay, TeleportBanner, Toasts, TouchControls } from "./Overlays";
import { PauseMenu } from "./PauseMenu";

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

function NoWebGL() {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="glass max-w-lg rounded-2xl p-6 text-center">
        <h2 className="text-xl font-bold">WebGL indisponible</h2>
        <p className="mt-2 text-sm text-white/70">
          Votre navigateur ne peut pas afficher le musée en 3D (accélération matérielle désactivée ?). Les pancartes, la mascotte, le casino et
          Pingu restent accessibles depuis le menu.
        </p>
      </div>
    </div>
  );
}

/** Raccourcis globaux : P (Pingu), M (son), Échap (menu pause) */
function useGlobalShortcuts() {
  const lastLockChange = useRef(0);
  useEffect(() => {
    const onLock = () => (lastLockChange.current = performance.now());
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      const s = useMuseum.getState();
      if (!s.started) return;
      const key = e.key.toLowerCase();
      if (e.code === "KeyP" && !s.modal && !e.repeat) {
        unlockPointer();
        s.setPingu(!s.pingu);
      } else if (key === "m" && !e.repeat) {
        ambient.start();
        ambient.setMuted(!ambient.getPrefs().muted);
      } else if (e.key === "Escape" && !s.modal && !s.pingu && !s.chatOpen && !document.pointerLockElement) {
        // Ignorer l'Échap qui vient de libérer la souris (déjà traité par pointerlockchange)
        if (performance.now() - lastLockChange.current < 350) return;
        s.setPaused(!s.paused);
      }
    };
    document.addEventListener("pointerlockchange", onLock);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerlockchange", onLock);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

export default function MuseumApp() {
  useMuseumSync();
  useGlobalShortcuts();
  const started = useMuseum((s) => s.started);
  const floor = useMuseum((s) => s.floor);
  const pingu = useMuseum((s) => s.pingu);
  const paused = useMuseum((s) => s.paused);
  const modal = useMuseum((s) => s.modal);
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => setWebgl(webglAvailable()), []);
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", FLOORS[floor].accent);
  }, [floor]);

  return (
    <div className="absolute inset-0 select-none">
      {webgl === false ? (
        <NoWebGL />
      ) : webgl ? (
        <ErrorBoundary scope="MuseumCanvas">
          <MuseumCanvas />
        </ErrorBoundary>
      ) : null}
      <FadeOverlay />
      {started && <HUD />}
      {started && <CenterOverlay />}
      {started && !pingu && <TouchControls />}
      <Toasts />
      <Mascot />
      <TeleportBanner />
      {started && paused && !modal && !pingu && <PauseMenu />}
      {pingu && <PinguGame />}
      {!started && <IntroScreen />}
      <Modals />
    </div>
  );
}
