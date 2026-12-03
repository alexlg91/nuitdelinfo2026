"use client";
/** Scène 3D : un étage à la fois (remonté à chaque changement), plus le contrôleur joueur. */
import { Suspense, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { FloorId } from "@/lib/floors";
import { useMuseum } from "@/store/museum";
import { reportClientError } from "@/lib/client/report";
import { Building } from "./Building";
import { Elevator } from "./Elevator";
import { ArcadeCabinet, Bench, CasinoTable } from "./Furniture";
import { Gallery } from "./Gallery";
import { Lobby } from "./Lobby";
import { Player } from "./Player";
import { Rooftop } from "./Rooftop";
import { SecretRoom } from "./SecretRoom";
import { player } from "./player-state";

function FloorScene({ floor }: { floor: FloorId }) {
  return (
    <group>
      <Building floor={floor} />
      <Elevator floor={floor} />
      {floor === 0 && <Lobby />}
      {floor >= 1 && floor <= 4 && (
        <>
          <Gallery floor={floor} />
          <Bench />
        </>
      )}
      {floor <= 4 && (
        <>
          <CasinoTable floor={floor} />
          <ArcadeCabinet floor={floor} />
        </>
      )}
      {floor === 3 && <SecretRoom />}
      {floor === 5 && <Rooftop />}
    </group>
  );
}

declare global {
  interface Window {
    __museum?: { store: typeof useMuseum; player: typeof player };
  }
}

export default function MuseumCanvas() {
  const floor = useMuseum((s) => s.floor);
  const inSecretRoom = useMuseum((s) => s.inSecretRoom);

  // API de debug (développement uniquement) : window.__museum.store.getState()…
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") window.__museum = { store: useMuseum, player };
    return () => {
      if (window.__museum) delete window.__museum;
    };
  }, []);

  return (
    <Canvas
      style={{ position: "absolute", inset: 0 }}
      dpr={[1, 1.75]}
      camera={{ fov: 72, near: 0.05, far: 900, position: [0, 1.65, 16] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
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
      <color attach="background" args={[floor === 5 ? "#05070f" : floor >= 3 ? "#0b0d12" : "#dcdad5"]} />
      {/* Reflets des métaux (chrome, or) : environnement 100 % local, aucun HDR téléchargé */}
      <Environment resolution={128} frames={1} environmentIntensity={inSecretRoom ? 0.05 : [0.35, 0.4, 0.35, 0.18, 0.12, 0.15][floor]}>
        <Lightformer intensity={2.2} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[30, 30, 1]} />
        <Lightformer intensity={1.2} position={[0, 2, -15]} scale={[20, 4, 1]} />
        <Lightformer intensity={1.2} position={[0, 2, 15]} rotation={[0, Math.PI, 0]} scale={[20, 4, 1]} />
        <Lightformer intensity={0.8} color="#ffe2b0" position={[-15, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[20, 4, 1]} />
        <Lightformer intensity={0.8} color="#cfe3ff" position={[15, 2, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[20, 4, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <FloorScene key={floor} floor={floor} />
      </Suspense>
      <Player />
    </Canvas>
  );
}
