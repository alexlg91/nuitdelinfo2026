"use client";
/** Étage 1 (2006–2016) — tableaux, sculptures physiques, vitrines muséales classiques. */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { ClassicPedestal, Spin, Vitrine, bronze, chrome, gold } from "../common";
import { canvasTexture, FONT, SERIF } from "../textures";

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function IPhone2007() {
  const screen = useMemo(
    () =>
      canvasTexture(256, 480, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#1b3d6e");
        g.addColorStop(1, "#06101f");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const colors = ["#5ac8fa", "#4cd964", "#ffcc00", "#ff9500", "#ff3b30", "#5856d6", "#34aadc", "#ff2d55", "#8e8e93", "#007aff", "#4cd964", "#ffcc00", "#ff9500", "#5ac8fa", "#ff3b30", "#5856d6"];
        colors.forEach((c, i) => {
          const x = 22 + (i % 4) * 56;
          const y = 50 + Math.floor(i / 4) * 70;
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.roundRect(x, y, 42, 42, 10);
          ctx.fill();
        });
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(0, h - 80, w, 80);
        ["#4cd964", "#5ac8fa", "#ff9500", "#ff2d55"].forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.roundRect(22 + i * 56, h - 64, 42, 42, 10);
          ctx.fill();
        });
        ctx.fillStyle = "#fff";
        ctx.font = `600 18px ${FONT}`;
        ctx.fillText("9:42", w / 2 - 20, 24);
      }),
    [],
  );
  return (
    <group>
      <ClassicPedestal h={1.05} w={1.1} d={1.1} />
      <mesh position={[0, 1.09, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 0.06, 48]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      <Spin speed={0.5} position={[0, 1.45, 0]}>
        <group rotation={[-0.25, 0, 0]}>
          <RoundedBox args={[0.3, 0.56, 0.05]} radius={0.04} smoothness={4}>
            <meshStandardMaterial color="#111114" metalness={0.6} roughness={0.25} />
          </RoundedBox>
          <mesh position={[0, 0.01, 0.0265]}>
            <planeGeometry args={[0.25, 0.4]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.236, 0.027]}>
            <circleGeometry args={[0.022, 24]} />
            <meshStandardMaterial color="#2a2a2e" />
          </mesh>
          <mesh position={[0, 0, -0.026]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.29, 0.55]} />
            <meshStandardMaterial {...chrome} roughness={0.35} />
          </mesh>
        </group>
      </Spin>
      <Vitrine w={1} h={0.95} d={1} y={1.05} />
    </group>
  );
}

export function Obama2008() {
  const portrait = useMemo(
    () =>
      canvasTexture(600, 800, (ctx, w, h) => {
        // Portrait stylisé (silhouette, aplats) — évocation, pas une reproduction
        ctx.fillStyle = "#c8323a";
        ctx.fillRect(0, 0, w / 2, h);
        ctx.fillStyle = "#1f3f7a";
        ctx.fillRect(w / 2, 0, w / 2, h);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        for (let i = 0; i < 14; i++) ctx.fillRect(0, i * 60, w, 24);
        ctx.fillStyle = "#f4efe3";
        for (let i = 0; i < 12; i++) {
          const x = 40 + (i % 4) * 140;
          const y = 40 + Math.floor(i / 4) * 60;
          ctx.font = `40px ${SERIF}`;
          ctx.fillText("★", x, y);
        }
        ctx.fillStyle = "#13203a";
        ctx.beginPath();
        ctx.ellipse(w / 2, 330, 118, 150, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(60, h);
        ctx.quadraticCurveTo(w / 2, 420, w - 60, h);
        ctx.fill();
        ctx.fillStyle = "#e8c98a";
        ctx.beginPath();
        ctx.ellipse(w / 2 + 30, 320, 70, 112, 0.1, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
        ctx.fillStyle = "#f4efe3";
        ctx.font = `900 64px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText("YES WE CAN", w / 2, h - 60);
        ctx.font = `700 34px ${FONT}`;
        ctx.fillText("4 NOVEMBRE 2008", w / 2, h - 18);
      }),
    [],
  );
  const seal = useMemo(
    () =>
      canvasTexture(256, 256, (ctx, w) => {
        ctx.fillStyle = "#1f3f7a";
        ctx.beginPath();
        ctx.arc(w / 2, w / 2, 120, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#d4a63c";
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.fillStyle = "#d4a63c";
        ctx.font = `700 90px ${SERIF}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("★", w / 2, w / 2);
      }),
    [],
  );
  return (
    <group>
      {/* Cimaise autoportante */}
      <mesh position={[0, 1.6, -0.95]}>
        <boxGeometry args={[2.3, 3.2, 0.14]} />
        <meshStandardMaterial color="#f3f2ee" roughness={0.8} />
      </mesh>
      <group position={[0, 2.05, -0.85]}>
        <mesh>
          <planeGeometry args={[1.2, 1.6]} />
          <meshStandardMaterial map={portrait} roughness={0.85} />
        </mesh>
        {[
          [0, 0.86, 1.42, 0.12],
          [0, -0.86, 1.42, 0.12],
          [0.66, 0, 0.12, 1.84],
          [-0.66, 0, 0.12, 1.84],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.03]}>
            <boxGeometry args={[w, h, 0.08]} />
            <meshStandardMaterial {...gold} />
          </mesh>
        ))}
      </group>
      {/* Pupitre */}
      <group position={[0, 0, 0.45]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.7, 1.1, 0.45]} />
          <meshStandardMaterial color="#6b4428" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.13, -0.02]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[0.8, 0.05, 0.55]} />
          <meshStandardMaterial color="#5a3820" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.65, 0.231]}>
          <circleGeometry args={[0.2, 32]} />
          <meshStandardMaterial map={seal} />
        </mesh>
        <mesh position={[0, 1.3, 0.12]} rotation={[0.5, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.3]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh position={[0, 1.44, 0.2]}>
          <sphereGeometry args={[0.025, 16, 16]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>
    </group>
  );
}

export function ISS2011() {
  return (
    <group>
      <ClassicPedestal h={0.5} w={1.8} d={1.8} />
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 4.3, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 3.4]} />
          <meshStandardMaterial color="#555" />
        </mesh>
      ))}
      <Spin speed={0.15} position={[0, 2.6, 0]}>
        <group rotation={[0.15, 0, 0.1]}>
          <mesh>
            <boxGeometry args={[2.2, 0.07, 0.07]} />
            <meshStandardMaterial color="#c8c8c8" metalness={0.6} roughness={0.4} />
          </mesh>
          {[-1.0, -0.82, 0.82, 1.0].map((x) =>
            [-1, 1].map((s) => (
              <mesh key={`${x}${s}`} position={[x, 0, s * 0.5]}>
                <boxGeometry args={[0.14, 0.01, 0.82]} />
                <meshStandardMaterial color="#c9952f" metalness={0.7} roughness={0.3} emissive="#3a2408" />
              </mesh>
            )),
          )}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.9, 20]} />
            <meshStandardMaterial color="#efefef" roughness={0.5} />
          </mesh>
          <mesh position={[0.18, 0, 0.25]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.065, 0.065, 0.42, 20]} />
            <meshStandardMaterial color="#e6e6e6" roughness={0.5} />
          </mesh>
          <mesh position={[-0.15, 0, -0.3]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.36, 20]} />
            <meshStandardMaterial color="#e6e6e6" roughness={0.5} />
          </mesh>
          {[-0.4, 0.4].map((x) => (
            <mesh key={x} position={[x, 0.12, 0]}>
              <boxGeometry args={[0.04, 0.22, 0.3]} />
              <meshStandardMaterial color="#ffffff" roughness={0.6} />
            </mesh>
          ))}
        </group>
      </Spin>
    </group>
  );
}

export function Crispr2012() {
  const helix = useMemo(() => {
    const pts: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
    for (let i = 0; i < 26; i++) {
      const t = i * 0.42;
      const y = i * 0.06;
      pts.push({ a: new THREE.Vector3(Math.cos(t) * 0.28, y, Math.sin(t) * 0.28), b: new THREE.Vector3(Math.cos(t + Math.PI) * 0.28, y, Math.sin(t + Math.PI) * 0.28) });
    }
    return pts;
  }, []);
  const rungColors = ["#e2574c", "#3f8fd2", "#4cb06a", "#e3b23c"];
  return (
    <group>
      <ClassicPedestal h={0.95} w={1.1} d={1.1} color="#ecebe6" />
      <Spin speed={0.35} position={[0, 1.0, 0]}>
        {helix.map(({ a, b }, i) => {
          const mid = a.clone().add(b).multiplyScalar(0.5);
          const len = a.distanceTo(b);
          const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
          return (
            <group key={i}>
              <mesh position={a}>
                <sphereGeometry args={[0.045, 16, 16]} />
                <meshStandardMaterial {...bronze} />
              </mesh>
              <mesh position={b}>
                <sphereGeometry args={[0.045, 16, 16]} />
                <meshStandardMaterial {...bronze} />
              </mesh>
              <mesh position={mid} quaternion={quat}>
                <cylinderGeometry args={[0.014, 0.014, len, 8]} />
                <meshStandardMaterial color={rungColors[i % 4]} roughness={0.5} />
              </mesh>
            </group>
          );
        })}
      </Spin>
      {/* Ciseaux moléculaires */}
      <group position={[0.05, 1.8, 0.32]} rotation={[0, 0, 0.1]}>
        {[0.45, -0.45].map((r) => (
          <group key={r} rotation={[0, 0, r]}>
            <mesh position={[0.32, 0, 0]}>
              <boxGeometry args={[0.6, 0.06, 0.02]} />
              <meshStandardMaterial {...chrome} />
            </mesh>
            <mesh position={[-0.3, 0, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.09, 0.02, 12, 32]} />
              <meshStandardMaterial color="#c83b3b" metalness={0.3} roughness={0.4} />
            </mesh>
          </group>
        ))}
        <mesh>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      </group>
    </group>
  );
}

export function Higgs2012() {
  const tracks = useMemo(() => {
    const rand = seeded(42);
    return Array.from({ length: 16 }, () => {
      const dir = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
      const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize().multiplyScalar((rand() - 0.5) * 0.5);
      const pts = [0, 0.33, 0.66, 1].map((k) => dir.clone().multiplyScalar(k * (0.45 + rand() * 0.35)).add(side.clone().multiplyScalar(k * k)));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 6, false);
    });
  }, []);
  const core = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (core.current) core.current.scale.setScalar(1 + Math.sin(s.clock.elapsedTime * 3) * 0.12);
  });
  return (
    <group>
      <ClassicPedestal h={0.9} w={1.2} d={1.2} />
      <Spin speed={0.2} position={[0, 1.75, 0]}>
        {tracks.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial {...(i % 3 === 0 ? gold : bronze)} />
          </mesh>
        ))}
        <mesh ref={core}>
          <sphereGeometry args={[0.08, 24, 24]} />
          <meshStandardMaterial color="#fff3c4" emissive="#ffcf4d" emissiveIntensity={3} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.025, 12, 64]} />
          <meshStandardMaterial {...bronze} />
        </mesh>
        <mesh rotation={[0, 0, 0]}>
          <torusGeometry args={[0.7, 0.018, 12, 64]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      </Spin>
    </group>
  );
}

export function Paris2015() {
  const earth = useMemo(
    () =>
      canvasTexture(1024, 512, (ctx, w, h) => {
        ctx.fillStyle = "#2c6fb0";
        ctx.fillRect(0, 0, w, h);
        const rand = seeded(7);
        // Continents stylisés (taches organiques)
        const blobs: [number, number, number][] = [
          [0.25, 0.35, 0.09], [0.22, 0.55, 0.06], [0.3, 0.72, 0.05], [0.5, 0.3, 0.07], [0.52, 0.55, 0.08], [0.55, 0.42, 0.05],
          [0.7, 0.35, 0.11], [0.78, 0.5, 0.06], [0.85, 0.72, 0.05], [0.6, 0.9, 0.12], [0.15, 0.25, 0.05],
        ];
        for (const [bx, by, br] of blobs) {
          for (let i = 0; i < 18; i++) {
            ctx.fillStyle = rand() < 0.7 ? "#4f8f4a" : "#b9a36a";
            ctx.beginPath();
            ctx.arc((bx + (rand() - 0.5) * br * 1.6) * w, (by + (rand() - 0.5) * br * 1.4) * h, br * w * (0.2 + rand() * 0.35), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillRect(0, 0, w, 18);
        ctx.fillRect(0, h - 22, w, 22);
      }),
    [],
  );
  const treaty = useMemo(
    () =>
      canvasTexture(512, 360, (ctx, w, h) => {
        ctx.fillStyle = "#efe6cf";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#2a2a2a";
        ctx.textAlign = "center";
        ctx.font = `700 34px ${SERIF}`;
        ctx.fillText("ACCORD DE PARIS", w / 2, 60);
        ctx.font = `italic 22px ${SERIF}`;
        ctx.fillText("12 décembre 2015 — COP21", w / 2, 96);
        ctx.font = `20px ${SERIF}`;
        ["… contenir l'élévation de la température", "moyenne de la planète nettement en dessous", "de 2 °C … et poursuivre l'action menée", "pour la limiter à 1,5 °C …"].forEach((l, i) => ctx.fillText(l, w / 2, 150 + i * 30));
        ctx.font = `italic 26px ${SERIF}`;
        ctx.fillText("~ signatures ~", w / 2, h - 40);
      }),
    [],
  );
  return (
    <group>
      <ClassicPedestal h={0.8} w={1.3} d={1.3} />
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.08, 0.2, 0.3, 24]} />
        <meshStandardMaterial {...bronze} />
      </mesh>
      <group position={[0, 1.7, 0]} rotation={[0, 0, 0.41]}>
        <Spin speed={0.25}>
          <mesh>
            <sphereGeometry args={[0.5, 48, 48]} />
            <meshStandardMaterial map={earth} roughness={0.55} />
          </mesh>
        </Spin>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.6, 0.015, 10, 64]} />
          <meshStandardMaterial {...bronze} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6, 0.012, 10, 64]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      </group>
      {/* Traité sous verre */}
      <group position={[0.75, 0, 0.55]} rotation={[0, -0.4, 0]}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[0.6, 0.9, 0.45]} />
          <meshStandardMaterial color="#f7f7f4" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.91, 0]} rotation={[-Math.PI / 2 + 0.25, 0, 0]}>
          <planeGeometry args={[0.5, 0.35]} />
          <meshStandardMaterial map={treaty} roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[0.58, 0.18, 0.43]} />
          <meshPhysicalMaterial color="#e8f6ff" transparent opacity={0.2} roughness={0.05} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

export function Ligo2016() {
  const geo = useMemo(() => new THREE.PlaneGeometry(2.1, 2.1, 48, 48), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const bh = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      const r = Math.sqrt(x * x + y * y);
      const z = -0.42 * Math.exp(-r * r * 3) + (0.05 * Math.sin(r * 14 - t * 4)) / (1 + r * 4);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
    if (bh.current) bh.current.rotation.y = t * 2.2;
  });
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.3, 0.9, 2.3]} />
        <meshStandardMaterial color="#f7f7f4" roughness={0.6} />
      </mesh>
      {/* Bras de l'interféromètre en L */}
      <mesh position={[-0.2, 0.93, 1.05]}>
        <boxGeometry args={[1.8, 0.06, 0.06]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      <mesh position={[-1.05, 0.93, 0.2]}>
        <boxGeometry args={[0.06, 0.06, 1.8]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      <mesh position={[0, 1.55, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={geo}>
        <meshStandardMaterial color="#9b6a3c" metalness={0.7} roughness={0.35} wireframe />
      </mesh>
      <group ref={bh} position={[0, 1.22, 0]}>
        {[0.17, -0.17].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <sphereGeometry args={[0.07, 24, 24]} />
            <meshStandardMaterial color="#0b0b0d" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
