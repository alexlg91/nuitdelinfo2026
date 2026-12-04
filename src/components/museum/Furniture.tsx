"use client";
/** Mobilier commun : Machine à Proba Chronologique (casino), postes de jeu Pingu de chaque étage, bancs. */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOORS, type FloorId } from "@/lib/floors";
import { ARCADE_POS, BENCH_POS, CASINO_POS } from "@/lib/layout";
import { AnimatedScreen, Interactive, Levitate, Spin, chrome, gold, useHolo } from "./common";
import { useGfx } from "./graphics";
import { canvasTexture, FONT } from "./textures";

function wheelTexture() {
  return canvasTexture(512, 512, (ctx, w) => {
    const n = 20;
    const c = w / 2;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, c - 4, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2);
      ctx.fillStyle = i === 0 ? "#1f9d55" : i % 2 ? "#b91c1c" : "#141414";
      ctx.fill();
    }
    ctx.fillStyle = "#e7c26a";
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      ctx.save();
      ctx.translate(c + Math.cos(a) * (c - 40), c + Math.sin(a) * (c - 40));
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(String(2006 + i * 2).slice(2), 0, 0);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(c, c, c * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = "#6b3f1f";
    ctx.fill();
  });
}

export function CasinoTable({ floor }: { floor: FloorId }) {
  const wheel = useRef<THREE.Group>(null);
  const tex = useMemo(() => wheelTexture(), []);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((_, dt) => {
    if (wheel.current) wheel.current.rotation.y += dt * 0.6;
  });
  const accent = FLOORS[floor].accent;
  const data = useMemo(() => ({ kind: "casino" as const, label: "Jouer à la Machine à Proba Chronologique" }), []);
  // Néons : surexposés (> 1) seulement quand le Bloom est actif, pour qu'ils rayonnent
  const gfx = useGfx();
  const neon = gfx.bloom ? 2.4 : 1;
  const neonColor = useMemo(() => new THREE.Color(accent).multiplyScalar(gfx.bloom ? 3 : 1), [accent, gfx.bloom]);
  return (
    <Interactive data={data} position={[CASINO_POS.x, 0, CASINO_POS.z]}>
      {/* Liseré néon au pied de la table */}
      {[
        { p: [0, 0.07, 1.215], s: [3.62, 0.04, 0.03] },
        { p: [0, 0.07, -1.215], s: [3.62, 0.04, 0.03] },
        { p: [1.815, 0.07, 0], s: [0.03, 0.04, 2.4] },
        { p: [-1.815, 0.07, 0], s: [0.03, 0.04, 2.4] },
      ].map((n, i) => (
        <mesh key={i} position={n.p as [number, number, number]}>
          <boxGeometry args={n.s as [number, number, number]} />
          <meshBasicMaterial color={neonColor} toneMapped={false} />
        </mesh>
      ))}
      {/* Table */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[3.6, 0.9, 2.4]} />
        <meshStandardMaterial color="#3b2416" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.91, 0]}>
        <boxGeometry args={[3.4, 0.03, 2.2]} />
        <meshStandardMaterial color="#14532d" roughness={0.95} />
      </mesh>
      {/* Roulette */}
      <group position={[-1.05, 0.95, 0]}>
        <mesh>
          <cylinderGeometry args={[0.72, 0.78, 0.12, 48]} />
          <meshStandardMaterial color="#5a341b" roughness={0.5} />
        </mesh>
        <group ref={wheel} position={[0, 0.07, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.66, 48]} />
            <meshStandardMaterial map={tex} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <coneGeometry args={[0.12, 0.12, 16]} />
            <meshStandardMaterial {...gold} />
          </mesh>
        </group>
      </group>
      {/* Plateau de mises chronologiques */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0.1 + i * 0.32, 0.93, -0.3]}>
          <boxGeometry args={[0.28, 0.005, 0.9]} />
          <meshStandardMaterial color={i === 4 ? "#b8893a" : "#166534"} emissive={i === 4 ? "#4a3000" : "#000"} />
        </mesh>
      ))}
      {[
        [0.4, 0.55, "#ef4444"],
        [0.9, 0.6, "#3b82f6"],
        [1.3, 0.45, "#fbbf24"],
      ].map(([x, z, c], i) => (
        <group key={i} position={[x as number, 0.93, z as number]}>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[0, 0.012 + k * 0.022, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.02, 24]} />
              <meshStandardMaterial color={c as string} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Enseigne flottante (recto/verso pour rester lisible des deux côtés) */}
      {[0, Math.PI].map((ry) => (
        <AnimatedScreen key={ry} width={2.6} height={0.62} res={1024} position={[0, 2.55, ry ? -0.01 : 0.01]} rotation={[0, ry, 0]} fps={6} glow={neon} side={THREE.FrontSide} draw={(ctx, t, w, h) => {
          ctx.fillStyle = "#0a0f1a";
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 10;
          ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const fit = (text: string, weight: number, size: number, y: number) => {
            ctx.font = `${weight} ${size}px ${FONT}`;
            const scale = Math.min(1, (w * 0.9) / ctx.measureText(text).width);
            ctx.font = `${weight} ${Math.floor(size * scale)}px ${FONT}`;
            ctx.fillText(text, w / 2, y);
          };
          ctx.fillStyle = "#ffe08a";
          fit("MACHINE À PROBA CHRONOLOGIQUE", 800, 72, h * 0.4);
          ctx.fillStyle = Math.floor(t * 2) % 2 ? "#ffffff" : accent;
          fit("Croupier IA · Jetons de Chronos · E pour jouer", 600, 40, h * 0.74);
        }} />
      ))}
      <mesh position={[0, 1.75, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.0]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      {/* Croupier robot */}
      <group position={[1.2, 0.9, 1.45]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <capsuleGeometry args={[0.18, 0.3, 8, 16]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.34, 0.26, 0.26]} />
          <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.3} />
        </mesh>
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} position={[x, 0.84, -0.135]}>
            <circleGeometry args={[0.035, 16]} />
            <meshBasicMaterial color="#5eead4" toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <mesh position={[0, 0.98, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.05, 24]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>
    </Interactive>
  );
}

/** Dessin d'un pingouin en pixel-art (écran d'attraction de la borne) */
function drawPinguAttract(ctx: CanvasRenderingContext2D, t: number, w: number, h: number) {
  ctx.fillStyle = "#08122b";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(Math.sin(t * 2 + i) + 1) / 3})`;
    ctx.fillRect((i * 53) % w, (i * 37) % (h / 2), 3, 3);
  }
  // Plateformes
  ctx.fillStyle = "#38bdf8";
  [[30, h - 40, 140], [200, h - 100, 120], [60, h - 160, 110], [230, h - 220, 120]].forEach(([x, y, ww]) => ctx.fillRect(x, y, ww, 12));
  // Pingouin qui saute
  const px = 60 + ((t * 70) % (w - 120));
  const py = h - 40 - Math.abs(Math.sin(t * 3)) * 90;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(px, py - 46, 30, 40);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(px + 7, py - 36, 16, 26);
  ctx.fillStyle = "#f97316";
  ctx.fillRect(px + 10, py - 30, 10, 5);
  ctx.fillRect(px + 4, py - 6, 9, 5);
  ctx.fillRect(px + 17, py - 6, 9, 5);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(px - 2, py - 22, 34, 5);
  // Poisson doré
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.ellipse(w - 60, 52 + Math.sin(t * 4) * 4, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("PINGU PREND LA PAGE !", w / 2, 34);
  if (Math.floor(t * 2) % 2) {
    ctx.fillStyle = "#facc15";
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText("APPUIE SUR E", w / 2, h - 10);
  }
  ctx.textAlign = "left";
}

/**
 * Poste de jeu de l'étage (remplace l'ancienne borne d'arcade) : un appareil de l'époque
 * exposée, même interaction (E → mini-jeu Pingu), même emprise au sol (1,2 × 1,1 m).
 * Repère local : l'avant (+z) fait face à la salle.
 */
const STATION_LABELS: Record<number, string> = {
  1: "Jouer à Pingu sur la console Wii",
  2: "Jouer à Pingu sur le PC",
  3: "S'installer dans le fauteuil cockpit",
  4: "Enfiler le casque de réalité virtuelle",
};

/** Étage 1 (2006–2016) : télévision à écran plat, console Wii et ses télécommandes */
function WiiSetup() {
  return (
    <group>
      <mesh position={[0, 0.25, -0.05]}>
        <boxGeometry args={[1.15, 0.5, 0.45]} />
        <meshStandardMaterial color="#6b4a2f" roughness={0.6} />
      </mesh>
      {[-0.29, 0.29].map((x) => (
        <mesh key={x} position={[x, 0.25, 0.176]}>
          <boxGeometry args={[0.5, 0.36, 0.01]} />
          <meshStandardMaterial color="#5a3d26" roughness={0.6} />
        </mesh>
      ))}
      {/* Téléviseur et son pied */}
      <mesh position={[0, 0.53, -0.1]}>
        <boxGeometry args={[0.3, 0.04, 0.18]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 0.66, -0.12]}>
        <boxGeometry args={[0.06, 0.24, 0.04]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 0.98, -0.1]}>
        <boxGeometry args={[1.0, 0.6, 0.06]} />
        <meshStandardMaterial color="#141414" roughness={0.35} />
      </mesh>
      <AnimatedScreen width={0.92} height={0.52} position={[0, 0.98, -0.066]} fps={15} res={400} draw={drawPinguAttract} />
      {/* Barre de capteurs */}
      <mesh position={[0, 1.3, -0.08]}>
        <boxGeometry args={[0.24, 0.02, 0.03]} />
        <meshStandardMaterial color="#0d0d0d" roughness={0.3} />
      </mesh>
      {/* Console Wii debout, fente lumineuse bleue */}
      <group position={[0.43, 0.5, 0.02]}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.07, 0.24, 0.32]} />
          <meshStandardMaterial color="#f4f5f6" roughness={0.3} />
        </mesh>
        <mesh position={[0.036, 0.2, 0.0]}>
          <planeGeometry args={[0.005, 0.005]} />
          <meshBasicMaterial color="#4fc3f7" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.2, 0.161]}>
          <planeGeometry args={[0.012, 0.16]} />
          <meshBasicMaterial color="#4fc3f7" toneMapped={false} />
        </mesh>
      </group>
      {/* Télécommandes posées sur le meuble */}
      {[-0.42, -0.3].map((x, i) => (
        <mesh key={x} position={[x, 0.515, 0.06]} rotation={[0, i ? 0.25 : -0.15, 0]}>
          <boxGeometry args={[0.04, 0.03, 0.15]} />
          <meshStandardMaterial color="#f4f5f6" roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/** Étage 2 (2017–2026) : PC de jeu, écran large et tour aux ventilateurs RGB */
function GamingPC() {
  return (
    <group>
      <mesh position={[0, 0.74, -0.05]}>
        <boxGeometry args={[1.2, 0.04, 0.6]} />
        <meshStandardMaterial color="#1f2937" roughness={0.45} />
      </mesh>
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, 0.36, -0.05]}>
          <boxGeometry args={[0.05, 0.72, 0.55]} />
          <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      {/* Écran */}
      <mesh position={[0, 0.77, -0.22]}>
        <boxGeometry args={[0.26, 0.02, 0.16]} />
        <meshStandardMaterial color="#111" metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.88, -0.25]}>
        <boxGeometry args={[0.05, 0.22, 0.03]} />
        <meshStandardMaterial color="#111" metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.1, -0.22]}>
        <boxGeometry args={[0.7, 0.42, 0.03]} />
        <meshStandardMaterial color="#0b0b0d" roughness={0.3} />
      </mesh>
      <AnimatedScreen width={0.66} height={0.38} position={[0, 1.1, -0.204]} fps={15} res={400} draw={drawPinguAttract} />
      {/* Clavier rétroéclairé et souris */}
      <mesh position={[-0.05, 0.77, 0.08]}>
        <boxGeometry args={[0.46, 0.02, 0.15]} />
        <meshStandardMaterial color="#111" roughness={0.5} />
      </mesh>
      <mesh position={[-0.05, 0.757, 0.08]}>
        <boxGeometry args={[0.47, 0.004, 0.16]} />
        <meshBasicMaterial color="#ec4899" toneMapped={false} />
      </mesh>
      <mesh position={[0.32, 0.775, 0.09]} scale={[1, 0.5, 1.4]}>
        <sphereGeometry args={[0.035, 12, 8]} />
        <meshStandardMaterial color="#111" roughness={0.4} />
      </mesh>
      {/* Tour sous le bureau, vitre et ventilateurs RGB */}
      <group position={[0.36, 0, -0.08]}>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[0.22, 0.48, 0.44]} />
          <meshStandardMaterial color="#0f0f12" metalness={0.5} roughness={0.35} />
        </mesh>
        {[0.16, 0.34].map((y, i) => (
          <mesh key={y} position={[0, y, 0.222]}>
            <ringGeometry args={[0.04, 0.055, 24]} />
            <meshBasicMaterial color={i ? "#22d3ee" : "#a855f7"} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Étage 3 (2027–2036) : fauteuil cockpit ergonomique, écrans incurvés sur portique */
function CockpitChair() {
  const shell = "#2a2340";
  return (
    <group>
      <mesh position={[0, 0.03, -0.1]}>
        <cylinderGeometry args={[0.38, 0.42, 0.06, 32]} />
        <meshStandardMaterial color="#17141f" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.061, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.36, 0.4, 40]} />
        <meshBasicMaterial color="#a78bfa" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.25, -0.1]}>
        <cylinderGeometry args={[0.07, 0.09, 0.36, 16]} />
        <meshStandardMaterial color="#3b3552" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Assise, dossier inclinable, appui-tête */}
      <mesh position={[0, 0.48, -0.05]}>
        <boxGeometry args={[0.62, 0.12, 0.62]} />
        <meshStandardMaterial color={shell} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.95, -0.36]} rotation={[-0.28, 0, 0]}>
        <boxGeometry args={[0.6, 0.86, 0.12]} />
        <meshStandardMaterial color={shell} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.44, -0.5]} rotation={[-0.28, 0, 0]}>
        <boxGeometry args={[0.36, 0.18, 0.12]} />
        <meshStandardMaterial color="#3b3552" roughness={0.5} />
      </mesh>
      {/* Accoudoirs et plateaux de commande */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.37, 0, 0]}>
          <mesh position={[0, 0.66, -0.08]}>
            <boxGeometry args={[0.09, 0.06, 0.5]} />
            <meshStandardMaterial color="#3b3552" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.71, 0.14]}>
            <boxGeometry args={[0.2, 0.025, 0.16]} />
            <meshStandardMaterial color="#111" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.725, 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.17, 0.13]} />
            <meshBasicMaterial color="#8b5cf6" toneMapped={false} transparent opacity={0.6} />
          </mesh>
        </group>
      ))}
      {/* Portique et écrans incurvés (position rangée, au-dessus du dossier) */}
      <mesh position={[0, 1.35, -0.62]}>
        <boxGeometry args={[0.06, 1.1, 0.06]} />
        <meshStandardMaterial color="#3b3552" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.88, -0.38]}>
        <boxGeometry args={[0.06, 0.06, 0.5]} />
        <meshStandardMaterial color="#3b3552" metalness={0.7} roughness={0.3} />
      </mesh>
      <group position={[0, 1.66, 0.04]} rotation={[-0.22, 0, 0]}>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[0.74, 0.4, 0.03]} />
          <meshStandardMaterial color="#0b0a10" roughness={0.3} />
        </mesh>
        <AnimatedScreen width={0.7} height={0.36} position={[0, 0, -0.003]} fps={15} res={400} draw={drawPinguAttract} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.36, 0, -0.02]} rotation={[0, -s * 0.55, 0]}>
            <mesh position={[s * 0.2, 0, 0]}>
              <boxGeometry args={[0.42, 0.4, 0.03]} />
              <meshStandardMaterial color="#0b0a10" roughness={0.3} />
            </mesh>
            <mesh position={[s * 0.2, 0, 0.017]}>
              <planeGeometry args={[0.38, 0.36]} />
              <meshBasicMaterial color="#4c1d95" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Étage 4 (2037–2046) : casque de réalité virtuelle en lévitation sur un socle */
function VRHeadset() {
  const holo = useHolo("#22d3ee", 0.6);
  return (
    <group>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.2, 0.26, 1.0, 32]} />
        <meshStandardMaterial color="#0b1220" metalness={0.7} roughness={0.25} />
      </mesh>
      {[0.03, 1.0].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[y > 0.5 ? 0.17 : 0.24, y > 0.5 ? 0.21 : 0.28, 40]} />
          <meshBasicMaterial color="#22d3ee" toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 1.25, 0]} material={holo}>
        <cylinderGeometry args={[0.2, 0.2, 0.5, 32, 1, true]} />
      </mesh>
      <Levitate position={[0, 1.3, 0]} amp={0.04} speed={1.4}>
        <Spin speed={0.5}>
          <mesh>
            <boxGeometry args={[0.26, 0.13, 0.14]} />
            <meshStandardMaterial color="#e5e7eb" metalness={0.2} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.071]}>
            <planeGeometry args={[0.24, 0.05]} />
            <meshBasicMaterial color="#67e8f9" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.13, 0.014, 8, 32]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
        </Spin>
      </Levitate>
      {/* Aperçu holographique de ce qu'on voit dans le casque */}
      <AnimatedScreen width={0.62} height={0.36} position={[0, 1.82, 0.05]} fps={15} res={400} draw={drawPinguAttract} opacity={0.8} />
    </group>
  );
}

export function GameStation({ floor }: { floor: FloorId }) {
  const data = useMemo(() => ({ kind: "arcade" as const, label: STATION_LABELS[floor] ?? "Jouer à Pingu" }), [floor]);
  return (
    <Interactive data={data} position={[ARCADE_POS.x, 0, ARCADE_POS.z]} rotation={[0, Math.PI, 0]}>
      {floor === 1 && <WiiSetup />}
      {floor === 2 && <GamingPC />}
      {floor === 3 && <CockpitChair />}
      {floor === 4 && <VRHeadset />}
    </Interactive>
  );
}

export function Bench({ position = [BENCH_POS.x, 0, BENCH_POS.z] as [number, number, number], rotation = 0 }: { position?: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.4, 0.08, 0.6]} />
        <meshStandardMaterial color="#8a6b4e" roughness={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.0, 0.22, 0]}>
          <boxGeometry args={[0.08, 0.44, 0.5]} />
          <meshStandardMaterial color="#2c2c30" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}
