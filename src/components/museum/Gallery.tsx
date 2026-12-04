"use client";
/**
 * Galerie d'un étage : place chaque œuvre, sa pancarte uniforme et son spot.
 * Chaque œuvre a son propre spot à cône net et son halo au sol ; les œuvres clés ont en
 * plus un faisceau volumétrique. Effets d'étage : poussière dans la lumière (étage 1),
 * étincelles autour des objets en lévitation (étage 3).
 */
import { useEffect, useMemo, type ComponentType } from "react";
import { Sparkles } from "@react-three/drei";
import { exhibitsOnFloor, type Exhibit } from "@/lib/exhibits";
import { FLOORS, type FloorId } from "@/lib/floors";
import { slotFor } from "@/lib/layout";
import { useMuseum } from "@/store/museum";
import { Interactive, Spot } from "./common";
import { useGfx } from "./graphics";
import { DustMotes, FloorHalos, LightCones, type Beam, type V3 } from "./LightFX";
import { plaqueTexture } from "./textures";
import { Crispr2012, Higgs2012, IPhone2007, ISS2011, Ligo2016, Obama2008, Paris2015 } from "./models/Floor1Models";
import { GenAI2022, Jwst2021, Malaria2024, MarsRovers2019, Neuralink2020, SpinalBridge2023, Transformer2017, WorldCup2018 } from "./models/Floor2Models";
import { Asi2028, Exo2029, FlyingCar2030, Iter2032, LastPhone2036, MarsWalk2034, NeuralLearning2031 } from "./models/Floor3Models";
import { Ageless2046, BodyCustom2044, Cure2040, DeExtinction2043, FusionWorld2039, MoonColony2042, Teleport2037 } from "./models/Floor4Models";

const MODELS: Record<string, ComponentType> = {
  "iphone-2007": IPhone2007,
  "obama-2008": Obama2008,
  "iss-2011": ISS2011,
  "crispr-2012": Crispr2012,
  "higgs-2012": Higgs2012,
  "paris-2015": Paris2015,
  "ligo-2016": Ligo2016,
  "transformer-2017": Transformer2017,
  "worldcup-2018": WorldCup2018,
  "mars-rovers-2019": MarsRovers2019,
  "neuralink-2020": Neuralink2020,
  "jwst-2021": Jwst2021,
  "genai-2022": GenAI2022,
  "spinal-bridge-2023": SpinalBridge2023,
  "malaria-2024": Malaria2024,
  "asi-2028": Asi2028,
  "exo-2029": Exo2029,
  "flying-car-2030": FlyingCar2030,
  "neural-learning-2031": NeuralLearning2031,
  "iter-2032": Iter2032,
  "mars-walk-2034": MarsWalk2034,
  "last-phone-2036": LastPhone2036,
  "teleport-2037": Teleport2037,
  "fusion-world-2039": FusionWorld2039,
  "cure-2040": Cure2040,
  "moon-colony-2042": MoonColony2042,
  "de-extinction-2043": DeExtinction2043,
  "body-custom-2044": BodyCustom2044,
  "ageless-2046": Ageless2046,
};

/** Pancarte uniforme sur pupitre incliné (identique dans tout le musée) */
function Plaque({ exhibit }: { exhibit: Exhibit }) {
  const viewed = useMuseum((s) => s.viewed.includes(exhibit.id));
  const tex = useMemo(
    () => plaqueTexture(exhibit.year, exhibit.title, exhibit.short, `${FLOORS[exhibit.floor].name} · ${FLOORS[exhibit.floor].era}`),
    [exhibit],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const data = useMemo(() => ({ kind: "plaque" as const, id: exhibit.id, label: `Lire la pancarte : ${exhibit.title}` }), [exhibit]);
  return (
    <Interactive data={data}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.08, 1.0, 0.08]} />
        <meshStandardMaterial color="#2c2c30" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.4, 0.04, 0.3]} />
        <meshStandardMaterial color="#2c2c30" metalness={0.6} roughness={0.35} />
      </mesh>
      <group position={[0, 1.05, 0.02]} rotation={[-0.55, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.82, 0.54, 0.03]} />
          <meshStandardMaterial color="#2c2c30" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.0155]}>
          <planeGeometry args={[0.78, 0.49]} />
          <meshStandardMaterial map={tex} roughness={0.7} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0.36, 0.22, 0.03]}>
          <circleGeometry args={[0.025, 20]} />
          <meshBasicMaterial color={viewed ? "#22c55e" : "#d4a63c"} toneMapped={false} />
        </mesh>
      </group>
    </Interactive>
  );
}

/** Œuvres clés : faisceau volumétrique visible (deux par étage) */
const KEY_WORKS = new Set([
  "iphone-2007",
  "higgs-2012",
  "jwst-2021",
  "genai-2022",
  "asi-2028",
  "iter-2032",
  "teleport-2037",
  "fusion-world-2039",
]);

/** Spot de chaque étage : intensité, teinte, opacité du halo au sol */
const LIGHTING: Record<number, { intensity: number; color: string; halo: number }> = {
  1: { intensity: 44, color: "#ffe6c2", halo: 0.1 },
  2: { intensity: 40, color: "#fff4e6", halo: 0.08 },
  3: { intensity: 34, color: "#e9e2ff", halo: 0.16 },
  4: { intensity: 28, color: "#cfefff", halo: 0.2 },
};

/** Angle du cône (rad) : serré pour un bord net ; rayon au sol ≈ 2,2 m autour du socle */
const SPOT_ANGLE = 0.36;
const SPOT_HEIGHT = 5.75;

export function Gallery({ floor }: { floor: FloorId }) {
  const gfx = useGfx();
  const list = useMemo(() => exhibitsOnFloor(floor), [floor]);
  const light = LIGHTING[floor] ?? LIGHTING[1];
  const accent = FLOORS[floor].accent;
  // Lampe légèrement décalée vers l'allée pour éclairer la face visible de l'œuvre
  const beams = useMemo(
    () =>
      list.map((ex, i) => {
        const slot = slotFor(i);
        const dir = slot.side === "west" ? 1 : -1;
        const lamp: V3 = [slot.x + dir * 1.4, SPOT_HEIGHT, slot.z];
        const target: V3 = [slot.x, 0.9, slot.z];
        // Prolongement de l'axe lampe → cible jusqu'au sol (centre du halo)
        const t = lamp[1] / (lamp[1] - target[1]);
        const onFloor: V3 = [lamp[0] + (target[0] - lamp[0]) * t, 0, lamp[2] + (target[2] - lamp[2]) * t];
        const beam: Beam = { light: lamp, floor: onFloor, radius: Math.tan(SPOT_ANGLE) * lamp[1] * 0.92 };
        return { id: ex.id, slot, target, beam, key: KEY_WORKS.has(ex.id) };
      }),
    [list],
  );
  const allBeams = useMemo(() => beams.map((b) => b.beam), [beams]);
  const keyBeams = useMemo(() => beams.filter((b) => b.key).map((b) => b.beam), [beams]);
  return (
    <group>
      {list.map((ex, i) => {
        const { slot, target, beam } = beams[i];
        const Model = MODELS[ex.id];
        const toCenter = slot.side === "west" ? Math.PI / 2 : -Math.PI / 2;
        return (
          <group key={ex.id}>
            <group position={[slot.x, 0, slot.z]} rotation={[0, toCenter, 0]}>
              {Model ? <Model /> : null}
            </group>
            <group position={[slot.plaque.x, 0, slot.plaque.z]} rotation={[0, slot.plaque.rotY, 0]}>
              <Plaque exhibit={ex} />
            </group>
            <Spot position={beam.light} target={target} intensity={light.intensity} color={light.color} angle={SPOT_ANGLE} penumbra={0.18} />
          </group>
        );
      })}
      <FloorHalos beams={allBeams} color={light.color} opacity={light.halo} />
      {gfx.volumetric && keyBeams.length > 0 && <LightCones beams={keyBeams} color={light.color} opacity={floor >= 3 ? 0.13 : 0.09} />}
      {floor === 1 && gfx.particles && <DustMotes beams={allBeams} motion={gfx.motion} />}
      {floor === 3 &&
        gfx.particles &&
        beams.map(({ id, slot }) => (
          <Sparkles key={id} position={[slot.x, 1.9, slot.z]} count={26} scale={[2.4, 2.2, 2.4]} size={2.6} speed={gfx.motion ? 0.35 : 0} opacity={0.85} color={accent} noise={1} />
        ))}
    </group>
  );
}
