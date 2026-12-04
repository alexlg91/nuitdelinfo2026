"use client";
/**
 * Chrono en 3D : un petit sablier ailé qui accompagne le visiteur dans la scène.
 *  - il flotte en bas à droite du champ de vision (≈ 35° du centre, sous la ligne des yeux) ;
 *  - il suit avec un léger retard (amortissement), sans jamais traverser les murs ni le mobilier :
 *    la position visée est « rognée » le long du segment joueur → cible contre les boîtes de collision ;
 *  - il vieillit avec les étages (esquisse filaire → enfant → jeune adulte → cyborg → sage holographique) ;
 *  - il s'anime quand il parle (bulle affichée) et s'inquiète dans la Salle des Dérives.
 * Réglages (activer / désactiver, fréquence) : menu Échap.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FLOORS, type FloorId } from "@/lib/floors";
import { useMuseum } from "@/store/museum";
import { usePrefs } from "@/store/prefs";
import { useHolo } from "./common";
import { EYE_HEIGHT, player } from "./player-state";
import { buildColliders, type Box } from "./world";

type Stage = 0 | 1 | 2 | 3 | 4;

const PALETTE: Record<Stage, { frame: string; glass: string; sand: string; wing: string; eye: string }> = {
  0: { frame: "#5f584c", glass: "#6f6759", sand: "#6f6759", wing: "#6f6759", eye: "#2b2924" },
  1: { frame: "#c8913a", glass: "#fff5dd", sand: "#f2c26b", wing: "#ffe9b0", eye: "#3b2a12" },
  2: { frame: "#2f7de1", glass: "#e8f2ff", sand: "#7fb3ff", wing: "#b9dcff", eye: "#0c1f3d" },
  3: { frame: "#5b5f6b", glass: "#ece6ff", sand: "#a78bfa", wing: "#c4b5fd", eye: "#1e1a2b" },
  4: { frame: "#22d3ee", glass: "#22d3ee", sand: "#a5f3fc", wing: "#67e8f9", eye: "#ecfeff" },
};

/** Positions candidates (avant, droite) par rapport au regard, par ordre de préférence */
const OFFSETS: [number, number][] = [
  [1.85, 1.25],
  [1.85, -1.25],
  [1.2, 0.75],
  [1.0, -0.65],
];
const HOVER_DROP = 0.38; // sous la ligne des yeux
const RADIUS = 0.3;

function inside(x: number, z: number, boxes: Box[]) {
  for (const b of boxes) if (x > b.x1 - RADIUS && x < b.x2 + RADIUS && z > b.z1 - RADIUS && z < b.z2 + RADIUS) return true;
  return false;
}

/** Fraction libre du segment (ox, oz) → (tx, tz) avant le premier obstacle (0..1) */
function freeFraction(ox: number, oz: number, tx: number, tz: number, boxes: Box[]) {
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (inside(ox + (tx - ox) * t, oz + (tz - oz) * t, boxes)) return (i - 1) / steps;
  }
  return 1;
}

function target(boxes: Box[], out: THREE.Vector3) {
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  let best = { f: -1, x: player.x, z: player.z };
  for (const [fwd, right] of OFFSETS) {
    const tx = player.x - sin * fwd + cos * right;
    const tz = player.z - cos * fwd - sin * right;
    const f = freeFraction(player.x, player.z, tx, tz, boxes);
    const cand = { f, x: player.x + (tx - player.x) * f, z: player.z + (tz - player.z) * f };
    if (f >= 0.85) {
      best = cand;
      break;
    }
    if (f > best.f) best = cand;
  }
  out.set(best.x, EYE_HEIGHT - HOVER_DROP + player.y, best.z);
  return out;
}

function useWingShape() {
  return useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.06, 0.12, 0.26, 0.17, 0.33, 0.08);
    s.bezierCurveTo(0.25, 0.04, 0.3, -0.04, 0.23, -0.09);
    s.bezierCurveTo(0.15, -0.06, 0.07, -0.09, 0, -0.03);
    return new THREE.ShapeGeometry(s, 10);
  }, []);
}

function useHourglassGeometry() {
  return useMemo(() => {
    const pts = [
      [0.0, -0.2],
      [0.14, -0.2],
      [0.135, -0.13],
      [0.09, -0.06],
      [0.022, -0.005],
      [0.022, 0.005],
      [0.09, 0.06],
      [0.135, 0.13],
      [0.14, 0.2],
      [0.0, 0.2],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 28);
  }, []);
}

function Body({ stage, worried }: { stage: Stage; worried: boolean }) {
  const p = PALETTE[stage];
  const sketch = stage === 0;
  const holo = stage === 4;
  const glassGeo = useHourglassGeometry();
  const wingGeo = useWingShape();
  const holoMat = useHolo("#22d3ee", 0.9);
  const wingL = useRef<THREE.Group>(null);
  const wingR = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const reduced = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => () => {
    glassGeo.dispose();
    wingGeo.dispose();
  }, [glassGeo, wingGeo]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const flap = reduced ? 0.25 : 0.35 + Math.sin(t * 9) * 0.35;
    if (wingL.current) wingL.current.rotation.y = flap;
    if (wingR.current) wingR.current.rotation.y = -flap;
    if (stream.current) stream.current.scale.y = 0.85 + Math.sin(t * 14) * 0.15;
  });

  const frameMat = sketch ? (
    <meshBasicMaterial color={p.frame} wireframe />
  ) : (
    <meshStandardMaterial color={p.frame} metalness={stage >= 3 ? 0.8 : 0.4} roughness={0.35} emissive={holo ? p.frame : "#000"} emissiveIntensity={holo ? 0.8 : 0} />
  );

  return (
    <group>
      {/* Verre */}
      {holo ? (
        <mesh geometry={glassGeo} material={holoMat} />
      ) : sketch ? (
        <mesh geometry={glassGeo}>
          <meshBasicMaterial color={p.glass} wireframe transparent opacity={0.7} />
        </mesh>
      ) : (
        <mesh geometry={glassGeo} renderOrder={2}>
          <meshStandardMaterial color={p.glass} transparent opacity={0.32} roughness={0.08} metalness={0.1} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* Sable */}
      {!sketch && (
        <>
          <mesh position={[0, 0.075, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.085, 0.09, 20]} />
            <meshStandardMaterial color={p.sand} emissive={p.sand} emissiveIntensity={holo ? 1 : 0.25} />
          </mesh>
          <mesh position={[0, -0.155, 0]}>
            <coneGeometry args={[0.12, 0.08, 20]} />
            <meshStandardMaterial color={p.sand} emissive={p.sand} emissiveIntensity={holo ? 1 : 0.25} />
          </mesh>
          <mesh ref={stream} position={[0, -0.06, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.13, 6]} />
            <meshBasicMaterial color={p.sand} toneMapped={false} />
          </mesh>
        </>
      )}
      {/* Montures */}
      {[0.215, -0.215].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.165, 0.165, 0.035, 28]} />
          {frameMat}
        </mesh>
      ))}
      {/* Yeux (dans le bulbe supérieur, tournés vers le visiteur) */}
      {[-0.045, 0.045].map((x) => (
        <group key={x} position={[x, 0.12, 0.118]}>
          <mesh scale={[1, worried ? 0.7 : 1, 1]}>
            <sphereGeometry args={[0.028, 14, 10]} />
            {sketch ? <meshBasicMaterial color="#4a443a" wireframe /> : <meshBasicMaterial color={holo ? "#ecfeff" : "#ffffff"} toneMapped={false} />}
          </mesh>
          {!(stage === 3 && x > 0) && (
            <mesh position={[0, -0.004, 0.022]}>
              <sphereGeometry args={[0.014, 10, 8]} />
              <meshBasicMaterial color={holo ? "#0891b2" : p.eye} />
            </mesh>
          )}
        </group>
      ))}
      {/* Cyborg : visière rouge sur l'œil droit + antenne */}
      {stage === 3 && (
        <>
          <mesh position={[0.045, 0.12, 0.14]}>
            <boxGeometry args={[0.06, 0.025, 0.01]} />
            <meshBasicMaterial color="#ef4444" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.29, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.12, 6]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.355, 0]}>
            <sphereGeometry args={[0.018, 10, 8]} />
            <meshBasicMaterial color="#a78bfa" toneMapped={false} />
          </mesh>
        </>
      )}
      {/* Jeune adulte : casque audio */}
      {stage === 2 && (
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.15, 0.012, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#173c73" roughness={0.5} />
        </mesh>
      )}
      {/* Sage : auréole */}
      {holo && (
        <mesh position={[0, 0.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.008, 8, 32]} />
          <meshBasicMaterial color="#a5f3fc" toneMapped={false} />
        </mesh>
      )}
      {/* Ailes */}
      <group ref={wingR} position={[0.11, 0.02, -0.03]}>
        <mesh geometry={wingGeo}>
          <meshStandardMaterial color={p.wing} side={THREE.DoubleSide} transparent opacity={holo ? 0.45 : 0.85} wireframe={sketch} emissive={holo ? p.wing : "#000"} emissiveIntensity={holo ? 0.8 : 0} depthWrite={false} />
        </mesh>
      </group>
      <group ref={wingL} position={[-0.11, 0.02, -0.03]} scale={[-1, 1, 1]}>
        <mesh geometry={wingGeo}>
          <meshStandardMaterial color={p.wing} side={THREE.DoubleSide} transparent opacity={holo ? 0.45 : 0.85} wireframe={sketch} emissive={holo ? p.wing : "#000"} emissiveIntensity={holo ? 0.8 : 0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function CompanionBody({ floor }: { floor: FloorId }) {
  const root = useRef<THREE.Group>(null);
  const bobber = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const secretOpen = useMuseum((s) => s.secretOpen);
  const inSecret = useMuseum((s) => s.inSecretRoom);
  const boxes = useMemo(() => buildColliders(floor, secretOpen), [floor, secretOpen]);
  const want = useMemo(() => new THREE.Vector3(), []);
  const snap = useRef(true);
  const stage = FLOORS[floor].mascotStage as Stage;

  // Téléportation (arrivée à un étage, MCP, reset) : Chrono réapparaît directement à côté du visiteur
  useEffect(
    () =>
      useMuseum.subscribe((s, prev) => {
        if (s.teleport !== prev.teleport) snap.current = true;
      }),
    [],
  );

  useFrame((s, rawDt) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    target(boxes, want);
    if (snap.current) {
      g.position.copy(want);
      snap.current = false;
    } else {
      const k = 1 - Math.exp(-3.2 * dt);
      g.position.x += (want.x - g.position.x) * k;
      g.position.z += (want.z - g.position.z) * k;
      g.position.y += (want.y - g.position.y) * (1 - Math.exp(-5 * dt));
      // Garde-fou : jamais à l'intérieur d'un mur
      if (inside(g.position.x, g.position.z, boxes)) g.position.set(want.x, g.position.y, want.z);
    }
    // Toujours tourné vers le visiteur
    g.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
    const talking = useMuseum.getState().mascotQueue.length > 0;
    if (bobber.current) {
      const t = s.clock.elapsedTime;
      bobber.current.position.y = Math.sin(t * (talking ? 5 : 2)) * (talking ? 0.03 : 0.045);
      bobber.current.rotation.z = Math.sin(t * 1.3) * 0.08;
      const pulse = talking ? 1 + Math.sin(t * 12) * 0.035 : 1;
      bobber.current.scale.setScalar(pulse);
    }
  });

  return (
    <group ref={root} scale={0.85}>
      <group ref={bobber}>
        <Body stage={stage} worried={inSecret} />
      </group>
    </group>
  );
}

export function Companion() {
  const enabled = usePrefs((s) => s.mascotEnabled);
  const started = useMuseum((s) => s.started);
  const floor = useMuseum((s) => s.floor);
  if (!enabled || !started) return null;
  return <CompanionBody key={floor} floor={floor} />;
}
