"use client";
/** Coque du bâtiment : sols, plafonds, murs (issus de world.ts), éclairage d'ambiance et signalétique d'étage. */
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ContactShadows, MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { FLOORS, type FloorId } from "@/lib/floors";
import { ELEVATOR, HALL, floorBounds } from "@/lib/layout";
import { useMuseum } from "@/store/museum";
import { buildWalls, type WallBox } from "./world";
import { canvasTexture } from "./textures";
import { useGfx } from "./graphics";
import { FLOOR_SETS, WALL_SET, configurePbr, metricBox, usePbr, type PbrSet } from "./materials";

/** Identité visuelle de chaque niveau : du musée classique au hall holographique */
export const THEME: Record<FloorId, { wall: string; shaft: string; floor: string; ceiling: string; rough: number; metal: number }> = {
  0: { wall: "#f1ede6", shaft: "#ddd8cf", floor: "#cfc7b8", ceiling: "#f7f4ee", rough: 0.35, metal: 0.05 }, // hall en pierre claire
  1: { wall: "#6b2c31", shaft: "#d9cdb8", floor: "#7a5a3c", ceiling: "#efe6d6", rough: 0.55, metal: 0 }, // galerie classique : murs bordeaux, parquet
  2: { wall: "#eceef1", shaft: "#c9ced6", floor: "#8d939b", ceiling: "#f4f6f8", rough: 0.4, metal: 0.05 }, // white cube, béton ciré
  3: { wall: "#353148", shaft: "#4a4563", floor: "#24212f", ceiling: "#2b2838", rough: 0.45, metal: 0.1 }, // ardoise violette
  4: { wall: "#111827", shaft: "#1f2937", floor: "#0b1220", ceiling: "#0d1422", rough: 0.4, metal: 0.15 }, // hall holographique
  5: { wall: "#cfc8bd", shaft: "#bdb5a8", floor: "#3b3430", ceiling: "#000000", rough: 0.9, metal: 0 }, // toit-terrasse
};

/**
 * Éclairage d'ambiance : les galeries (étages 1 à 4) sont volontairement plus sombres,
 * pour que chaque œuvre se détache sous son propre spot (voir Gallery.tsx).
 */
const AMBIENT = [0.55, 0.2, 0.22, 0.14, 0.09, 0.22];
const HEMI = [0.55, 0.24, 0.26, 0.2, 0.15, 0.25];
const CEILING_LIGHT = [14, 5, 5.5, 3.5, 3, 0];

const wallColor = (w: WallBox, floor: FloorId) => (w.tone === "dark" ? "#1d1719" : w.tone === "shaft" ? THEME[floor].shaft : THEME[floor].wall);
const wallPos = (w: WallBox): [number, number, number] => [(w.x1 + w.x2) / 2, (w.y0 ?? 0) + w.h / 2, (w.z1 + w.z2) / 2];

/** Murs unis : affichés le temps que les textures d'enduit se chargent */
function PlainWalls({ floor, walls }: { floor: FloorId; walls: WallBox[] }) {
  return (
    <group>
      {walls.map((w, i) => (
        <mesh key={i} position={wallPos(w)}>
          <boxGeometry args={[w.x2 - w.x1, w.h, w.z2 - w.z1]} />
          <meshStandardMaterial color={wallColor(w, floor)} roughness={w.tone === "dark" ? 0.95 : 0.85} />
        </mesh>
      ))}
    </group>
  );
}

/** Murs enduits (normale + rugosité Poly Haven), UV en mètres pour ne jamais étirer le relief */
function PlasterWalls({ floor, walls }: { floor: FloorId; walls: WallBox[] }) {
  const gfx = useGfx();
  const maps = usePbr(WALL_SET);
  useLayoutEffect(() => configurePbr(maps), [maps]);
  const geometries = useMemo(() => walls.map((w) => metricBox(w.x2 - w.x1, w.h, w.z2 - w.z1, WALL_SET.tile)), [walls]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  const normalScale = useMemo(() => new THREE.Vector2(WALL_SET.normalScale, WALL_SET.normalScale), []);
  return (
    <group>
      {walls.map((w, i) => (
        <mesh key={i} geometry={geometries[i]} position={wallPos(w)}>
          {/* Enduit très mat (rugosité ≈ 0,9) : le Lambert rend pareil, pour une fraction du coût par lumière */}
          {gfx.cheapWalls ? (
            <meshLambertMaterial color={wallColor(w, floor)} normalMap={maps.normalMap} normalScale={normalScale} />
          ) : (
            <meshStandardMaterial
              color={wallColor(w, floor)}
              roughness={w.tone === "dark" ? 0.95 : 0.88}
              roughnessMap={maps.roughnessMap}
              normalMap={maps.normalMap}
              normalScale={normalScale}
            />
          )}
        </mesh>
      ))}
    </group>
  );
}

function Walls({ floor }: { floor: FloorId }) {
  const walls = useMemo(() => buildWalls(floor), [floor]);
  return (
    <Suspense fallback={<PlainWalls floor={floor} walls={walls} />}>
      <PlasterWalls floor={floor} walls={walls} />
    </Suspense>
  );
}

/** Sol PBR de l'étage ; réfléchissant aux étages 3 et 4 si la qualité le permet */
function TexturedFloor({ set, w, d, cz }: { set: PbrSet; w: number; d: number; cz: number }) {
  const gfx = useGfx();
  const maps = usePbr(set);
  useLayoutEffect(() => configurePbr(maps, w / set.tile, d / set.tile), [maps, w, d, set.tile]);
  const normalScale = useMemo(() => new THREE.Vector2(set.normalScale, set.normalScale), [set.normalScale]);
  const reflect = set.reflect && gfx.reflections > 0 ? set.reflect : null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, cz]}>
      <planeGeometry args={[w, d]} />
      {reflect ? (
        <MeshReflectorMaterial
          key={gfx.reflections}
          resolution={gfx.reflections}
          blur={[220, 70]}
          mixBlur={1}
          mixStrength={reflect.mixStrength}
          mirror={reflect.mirror}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color={set.tint}
          roughness={set.roughness}
          metalness={set.metalness}
          {...maps}
          normalScale={normalScale}
        />
      ) : (
        <meshStandardMaterial color={set.tint} roughness={set.roughness} metalness={set.metalness} {...maps} normalScale={normalScale} />
      )}
    </mesh>
  );
}

function FloorSurface({ floor, w, d, cz }: { floor: FloorId; w: number; d: number; cz: number }) {
  const theme = THEME[floor];
  const plain = (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, cz]}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={theme.floor} roughness={theme.rough} metalness={theme.metal} />
    </mesh>
  );
  const set = FLOOR_SETS[floor];
  if (!set) return plain;
  return (
    <Suspense fallback={plain}>
      <TexturedFloor set={set} w={w} d={d} cz={cz} />
    </Suspense>
  );
}

/**
 * Panneau fléché suspendu devant la sortie de l'ascenseur (remplace l'ancienne
 * signalétique murale d'étage). Une seule flèche : la visite commence à droite en
 * sortant de la cabine (côté ouest). Suspendu au-dessus du passage, il n'a pas besoin
 * de collision et ne masque pas le voyant de l'ascenseur depuis le fond de la salle.
 */
const SIGN_POS = { z: ELEVATOR.z2 + 4, y: 3.45, w: 1.5, h: 0.7 } as const;

function ArrowSign({ floor }: { floor: FloorId }) {
  const accent = FLOORS[floor].accent;
  const dark = floor >= 3;
  const tex = useMemo(
    () =>
      canvasTexture(512, 240, (ctx, w, h) => {
        ctx.fillStyle = dark ? "#14121c" : "#f6f6f3";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 10;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        // Flèche vers la droite du visiteur (tige + pointe)
        const cy = h / 2;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(96, cy - 26);
        ctx.lineTo(300, cy - 26);
        ctx.lineTo(300, cy - 70);
        ctx.lineTo(416, cy);
        ctx.lineTo(300, cy + 70);
        ctx.lineTo(300, cy + 26);
        ctx.lineTo(96, cy + 26);
        ctx.closePath();
        ctx.fill();
      }),
    [accent, dark],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const { z, y, w, h } = SIGN_POS;
  const cable = HALL.height - (y + h / 2);
  return (
    <group position={[0, y, z]}>
      <mesh>
        <boxGeometry args={[w + 0.06, h + 0.06, 0.05]} />
        <meshStandardMaterial color={dark ? "#0c0b12" : "#d9d6cf"} roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Face tournée vers l'ascenseur (−z) : la droite de la texture = la droite du visiteur */}
      <mesh position={[0, 0, -0.027]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {[-w / 2 + 0.15, w / 2 - 0.15].map((x) => (
        <mesh key={x} position={[x, h / 2 + cable / 2, 0]}>
          <cylinderGeometry args={[0.008, 0.008, cable, 6]} />
          <meshStandardMaterial color="#8a8a8a" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Lights({ floor }: { floor: FloorId }) {
  const amb = useRef<THREE.AmbientLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  useFrame((_, dt) => {
    const dark = useMuseum.getState().inSecretRoom;
    const k = dark ? 0.08 : 1;
    if (amb.current) amb.current.intensity = THREE.MathUtils.lerp(amb.current.intensity, AMBIENT[floor] * k, Math.min(1, dt * 2));
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(hemi.current.intensity, HEMI[floor] * k, Math.min(1, dt * 2));
  });
  const accent = FLOORS[floor].accent;
  return (
    <>
      <ambientLight ref={amb} intensity={AMBIENT[floor]} />
      <hemisphereLight ref={hemi} args={[floor === 5 ? "#5b7bd6" : "#ffffff", floor === 5 ? "#0b1020" : "#bdbdb8", HEMI[floor]]} />
      {floor !== 5 && (
        <>
          <pointLight position={[0, 5.2, -6]} intensity={CEILING_LIGHT[floor]} distance={26} decay={1.4} color="#fff8ee" />
          <pointLight position={[0, 5.2, 10]} intensity={CEILING_LIGHT[floor]} distance={26} decay={1.4} color="#fff8ee" />
          {floor >= 3 && <pointLight position={[0, 1.2, 2]} intensity={4} distance={18} color={accent} />}
        </>
      )}
    </>
  );
}

function CeilingPanels({ floor }: { floor: FloorId }) {
  const glow = floor === 4 ? "#a5f3fc" : floor === 3 ? "#ddd6fe" : "#fffdf6";
  const panels = useMemo(() => {
    const out: [number, number][] = [];
    // Hall plus étroit : deux rangées au lieu de trois, sans dépasser le mur d'entrée
    const xs = floor === 0 ? [-4.5, 4.5] : [-10, 0, 10];
    const zMax = floorBounds(floor).south - 2;
    for (const x of xs) for (let z = -14; z <= zMax; z += 8) out.push([x, z]);
    return out;
  }, [floor]);
  return (
    <group>
      {panels.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, HALL.height - 0.02, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 1.2]} />
          <meshBasicMaterial color={glow} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function AccentStrip({ floor }: { floor: FloorId }) {
  if (floor < 2 || floor === 5) return null;
  const c = FLOORS[floor].accent;
  const { halfW: W, halfD: D } = HALL;
  return (
    <group>
      {[
        { p: [0, 0.06, D - 0.02], s: [2 * W, 0.04, 0.02] },
        { p: [-W + 0.02, 0.06, 0], s: [0.02, 0.04, 2 * D] },
        { p: [W - 0.02, 0.06, 0], s: [0.02, 0.04, 2 * D] },
      ].map((b, i) => (
        <mesh key={i} position={b.p as [number, number, number]}>
          <boxGeometry args={b.s as [number, number, number]} />
          <meshBasicMaterial color={c} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Building({ floor }: { floor: FloorId }) {
  const rooftop = floor === 5;
  const theme = THEME[floor];
  // Sol et plafond taillés aux limites du niveau (le hall est plus petit que les galeries)
  const b = floorBounds(floor);
  const span: [number, number] = [b.halfW * 2 + 1, b.south - b.north + 1];
  const cz = (b.north + b.south) / 2;
  return (
    <group>
      <Lights floor={floor} />
      <FloorSurface floor={floor} w={span[0]} d={span[1]} cz={cz} />
      {/* Ombres de contact sous les socles, bancs et meubles : calculées une seule fois (décor fixe) */}
      {!rooftop && (
        <ContactShadows
          position={[0, 0.02, cz]}
          scale={[span[0], span[1]]}
          far={1.3}
          blur={2.4}
          opacity={floor >= 3 ? 0.8 : 0.6}
          resolution={1024}
          frames={1}
        />
      )}
      {!rooftop && (
        <>
          {/* Plafond mat : Lambert, visuellement identique et bien moins cher face aux 8 spots */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HALL.height, cz]}>
            <planeGeometry args={span} />
            <meshLambertMaterial color={theme.ceiling} />
          </mesh>
          <CeilingPanels floor={floor} />
          {floor !== 0 && <ArrowSign floor={floor} />}
        </>
      )}
      <Walls floor={floor} />
      <AccentStrip floor={floor} />
    </group>
  );
}
