"use client";
/** Scène 3D : un étage à la fois (remonté à chaque changement), plus le contrôleur joueur. */
import { Suspense, useCallback, useEffect } from "react";
import { Canvas, useThree, type RootState } from "@react-three/fiber";
import { Environment, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import type { FloorId } from "@/lib/floors";
import { useMuseum } from "@/store/museum";
import { usePrefs } from "@/store/prefs";
import { reportClientError } from "@/lib/client/report";
import { Building } from "./Building";
import { Companion } from "./Companion";
import { Elevator } from "./Elevator";
import { GalleryDecor } from "./Decor";
import { Bench, CasinoTable, GameStation } from "./Furniture";
import { Gallery } from "./Gallery";
import { MAX_DEGRADE, nextDegrade, useAutoQuality, useGfx } from "./graphics";
import { Lobby } from "./Lobby";
import { preloadPbr } from "./materials";
import { Player } from "./Player";
import { PostFX } from "./PostFX";
import { Rooftop } from "./Rooftop";
import { SecretRoom } from "./SecretRoom";
import { player } from "./player-state";

/** HDRI CC0 (Poly Haven « Sculpture Exhibition »), servi localement : reflets des métaux et vernis */
const HDRI = "/hdri/sculpture_exhibition_1k.hdr";
const ENV_INTENSITY = [0.5, 0.32, 0.3, 0.16, 0.1, 0.06];
const BACKGROUND = (floor: FloorId) => (floor === 5 ? "#05070f" : floor >= 3 ? "#0b0d12" : "#dcdad5");
/** Brume légère : donne de la profondeur aux grandes salles sans masquer les œuvres */
const FOG: Partial<Record<FloorId, [number, number]>> = { 0: [26, 95], 1: [22, 85], 2: [24, 90], 3: [14, 70], 4: [12, 62] };

function FloorScene({ floor }: { floor: FloorId }) {
  return (
    <group>
      <Building floor={floor} />
      <Elevator floor={floor} />
      {floor === 0 && <Lobby />}
      {/* Galeries : œuvres, banc, casino, poste de jeu de l'époque et décor léger.
          Le hall n'a plus ni croupier ni borne de jeu. */}
      {floor >= 1 && floor <= 4 && (
        <>
          <Gallery floor={floor} />
          <Bench />
          <CasinoTable floor={floor} />
          <GameStation floor={floor} />
          <GalleryDecor floor={floor} />
        </>
      )}
      {floor === 3 && <SecretRoom />}
      {floor === 5 && <Rooftop />}
    </group>
  );
}

/**
 * Qualité adaptative : si les images par seconde chutent, on baisse d'abord la
 * résolution, puis on coupe N8AO, puis les reflets (voir graphics.ts). Les saccades
 * de chargement d'un étage et les menus ouverts ne comptent pas.
 */
function AdaptiveQuality() {
  const onDecline = useCallback(() => {
    const a = useAutoQuality.getState();
    const st = useMuseum.getState();
    // Onglet masqué ou en arrière-plan : le navigateur bride l'affichage, ce n'est pas la faute du GPU
    if (document.visibilityState !== "visible" || !document.hasFocus()) return;
    if (performance.now() < a.settleUntil || !st.started || st.paused || st.modal || st.pingu) return;
    a.setDegrade(nextDegrade(usePrefs.getState().quality, a.degrade));
    a.settle(3000);
  }, []);
  const onIncline = useCallback(() => {
    const a = useAutoQuality.getState();
    if (a.degrade > 0 && performance.now() >= a.settleUntil) {
      a.setDegrade(a.degrade - 1);
      a.settle(3000);
    }
  }, []);
  // Trop d'allers-retours : on reste sur le réglage le plus sûr
  const onFallback = useCallback(() => {
    const a = useAutoQuality.getState();
    a.setDegrade(Math.max(a.degrade, MAX_DEGRADE - 1));
  }, []);
  // Retour au premier plan : quelques secondes de grâce avant de juger les performances
  useEffect(() => {
    const settle = () => useAutoQuality.getState().settle(3000);
    document.addEventListener("visibilitychange", settle);
    window.addEventListener("focus", settle);
    return () => {
      document.removeEventListener("visibilitychange", settle);
      window.removeEventListener("focus", settle);
    };
  }, []);
  return <PerformanceMonitor onDecline={onDecline} onIncline={onIncline} onFallback={onFallback} flipflops={4} />;
}

declare global {
  interface Window {
    __museum?: { store: typeof useMuseum; player: typeof player; gfx: typeof useAutoQuality; prefs: typeof usePrefs; r3f?: () => RootState };
  }
}

/** Développement uniquement : accès à la scène R3F pour le profilage depuis la console */
function DevBridge() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && window.__museum) window.__museum.r3f = get;
  }, [get]);
  return null;
}

export default function MuseumCanvas() {
  const floor = useMuseum((s) => s.floor);
  const inSecretRoom = useMuseum((s) => s.inSecretRoom);
  const gfx = useGfx();

  // API de debug (développement uniquement) : window.__museum.store.getState()…
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") window.__museum = { store: useMuseum, player, gfx: useAutoQuality, prefs: usePrefs };
    preloadPbr();
    return () => {
      if (window.__museum) delete window.__museum;
    };
  }, []);
  // Le chargement d'un nouvel étage provoque des saccades passagères : pas de dégradation
  useEffect(() => {
    useAutoQuality.getState().settle();
  }, [floor]);

  const fog = inSecretRoom ? undefined : FOG[floor];
  return (
    <Canvas
      style={{ position: "absolute", inset: 0 }}
      dpr={[gfx.dprMin, gfx.dpr]}
      camera={{ fov: 72, near: 0.05, far: 900, position: [0, 1.65, 16] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        // AgX : utilisé tel quel en qualité « Bas » ; avec le post-traitement, c'est l'effet ToneMapping qui l'applique
        gl.toneMapping = THREE.AgXToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.domElement.setAttribute("aria-label", "Vue 3D du musée. Cliquez pour contrôler la caméra.");
        const canvas = gl.domElement;
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          // R3F force la perte de contexte au démontage (changement de page) : ce n'est pas une erreur
          window.setTimeout(() => {
            if (canvas.isConnected) reportClientError(new Error("WebGL context lost (GPU réinitialisé ou mémoire saturée)"), "webgl", { level: "warn" });
          }, 300);
        });
      }}
    >
      <color attach="background" args={[BACKGROUND(floor)]} />
      {fog && <fog attach="fog" args={[BACKGROUND(floor), fog[0], fog[1]]} />}
      {/* Reflets des métaux (chrome, or) : HDRI local, aucune ressource téléchargée à l'exécution */}
      <Suspense fallback={null}>
        <Environment files={HDRI} environmentIntensity={inSecretRoom ? 0.04 : ENV_INTENSITY[floor]} />
      </Suspense>
      <Suspense fallback={null}>
        <FloorScene key={floor} floor={floor} />
      </Suspense>
      <Companion />
      <Player />
      <PostFX gfx={gfx} dark={floor >= 3} />
      <AdaptiveQuality />
      <DevBridge />
    </Canvas>
  );
}
