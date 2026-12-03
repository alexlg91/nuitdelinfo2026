"use client";
/** Étage 2 (2017–2026) — écrans HD, bornes interactives, écrans télévisés. */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AnimatedScreen, ClassicPedestal, Spin, Vitrine, chrome, gold, type DrawFn } from "../common";
import { FONT } from "../textures";

const MONO = '"Cascadia Mono", Consolas, "Courier New", monospace';

/** Borne verticale avec écran face au public */
function Kiosk({ w = 1.8, h = 1.1, y = 1.75, draw, fps = 12, children }: { w?: number; h?: number; y?: number; draw: DrawFn; fps?: number; children?: React.ReactNode }) {
  return (
    <group>
      <mesh position={[0, 0.04, -0.6]}>
        <boxGeometry args={[1.0, 0.08, 0.6]} />
        <meshStandardMaterial color="#202227" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, y / 2, -0.6]}>
        <boxGeometry args={[0.12, y, 0.12]} />
        <meshStandardMaterial color="#2a2d33" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, y, -0.66]}>
        <boxGeometry args={[w + 0.1, h + 0.1, 0.08]} />
        <meshStandardMaterial color="#111317" metalness={0.4} roughness={0.4} />
      </mesh>
      <AnimatedScreen width={w} height={h} position={[0, y, -0.615]} draw={draw} fps={fps} />
      {children}
    </group>
  );
}

const TOKENS = ["Le", "musée", "des", "réussites", "de", "l'humanité"];

const drawAttention: DrawFn = (ctx, t, w, h) => {
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#e6edff";
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText("Self-Attention · tête 3/8", 18, 28);
  const n = TOKENS.length;
  const cell = Math.min((w - 140) / n, (h - 90) / n);
  const ox = 120;
  const oy = 60;
  ctx.font = `14px ${FONT}`;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = "#9fb3ff";
    ctx.save();
    ctx.translate(ox + i * cell + cell / 2, oy - 6);
    ctx.rotate(-0.6);
    ctx.fillText(TOKENS[i], 0, 0);
    ctx.restore();
    ctx.fillText(TOKENS[i], 14, oy + i * cell + cell * 0.62);
    // Softmax animée par ligne
    const raw = TOKENS.map((_, j) => Math.exp(2.2 * Math.sin(t * 0.9 + i * 1.3 + j * 0.8) + (i === j ? 1 : 0)));
    const sum = raw.reduce((a, b) => a + b, 0);
    for (let j = 0; j < n; j++) {
      const a = raw[j] / sum;
      ctx.fillStyle = `rgba(${Math.round(80 + 175 * a)}, ${Math.round(120 + 60 * a)}, 255, ${0.15 + a * 0.85})`;
      ctx.fillRect(ox + j * cell + 2, oy + i * cell + 2, cell - 4, cell - 4);
    }
  }
  ctx.fillStyle = "#6b7bb5";
  ctx.font = `13px ${FONT}`;
  ctx.fillText("softmax(QKᵀ / √d) · V", w - 190, h - 14);
};

export function Transformer2017() {
  return (
    <Kiosk draw={drawAttention}>
      <mesh position={[0, 0.5, 0.2]}>
        <boxGeometry args={[0.9, 1.0, 0.5]} />
        <meshStandardMaterial color="#f5f5f7" roughness={0.5} />
      </mesh>
      <AnimatedScreen width={0.7} height={0.38} position={[0, 1.02, 0.25]} rotation={[-Math.PI / 2 + 0.5, 0, 0]} fps={4} draw={(ctx, t, w, h) => {
        ctx.fillStyle = "#101522";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#cfe0ff";
        ctx.font = `700 34px ${FONT}`;
        ctx.fillText("Attention Is All You Need", 20, 60);
        ctx.font = `24px ${FONT}`;
        ctx.fillStyle = "#8ea6e8";
        ctx.fillText(`Juin 2017 · Encodeur ⇄ Décodeur · ${Math.floor(t) % 2 ? "▶" : "■"}`, 20, 110);
      }} />
    </Kiosk>
  );
}

export function WorldCup2018() {
  const trophy = useMemo(() => {
    const pts = [
      [0.16, 0], [0.17, 0.05], [0.12, 0.08], [0.1, 0.16], [0.06, 0.24], [0.05, 0.32], [0.09, 0.4], [0.13, 0.48], [0.12, 0.56], [0.08, 0.62], [0.0, 0.64],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  const confetti = useMemo(() => Array.from({ length: 60 }, (_, i) => ({ x: (i * 97) % 512, s: 40 + ((i * 53) % 80), c: ["#1f4fd1", "#ffffff", "#e0303a", "#ffd54a"][i % 4] })), []);
  return (
    <group>
      <ClassicPedestal h={1.1} w={1.0} d={1.0} />
      <Spin speed={0.4} position={[0, 1.1, 0]}>
        <mesh geometry={trophy} scale={1.3}>
          <meshStandardMaterial {...gold} />
        </mesh>
        <mesh position={[0, 0.84, 0]}>
          <sphereGeometry args={[0.1, 24, 24]} />
          <meshStandardMaterial {...gold} roughness={0.2} />
        </mesh>
      </Spin>
      <Vitrine w={0.9} h={1.1} d={0.9} y={1.1} />
      {/* Téléviseur mural sur pied */}
      <group position={[0, 0, -0.95]}>
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[0.1, 2.0, 0.1]} />
          <meshStandardMaterial color="#2a2d33" />
        </mesh>
        <mesh position={[0, 2.35, -0.02]}>
          <boxGeometry args={[1.75, 1.0, 0.06]} />
          <meshStandardMaterial color="#0d0e12" />
        </mesh>
        <AnimatedScreen width={1.65} height={0.92} position={[0, 2.35, 0.015]} fps={15} draw={(ctx, t, w, h) => {
          ctx.fillStyle = "#1f3fa8";
          ctx.fillRect(0, 0, w / 3, h);
          ctx.fillStyle = "#f4f4f4";
          ctx.fillRect(w / 3, 0, w / 3, h);
          ctx.fillStyle = "#d8283a";
          ctx.fillRect((2 * w) / 3, 0, w / 3, h);
          for (const c of confetti) {
            ctx.fillStyle = c.c;
            const y = ((t * c.s + c.x) % (h + 20)) - 10;
            ctx.fillRect((c.x + Math.sin(t * 2 + c.x) * 10) % w, y, 6, 10);
          }
          ctx.fillStyle = "rgba(0,0,0,0.55)";
          ctx.fillRect(0, h * 0.32, w, h * 0.42);
          ctx.fillStyle = "#fff";
          ctx.textAlign = "center";
          ctx.font = `900 34px ${FONT}`;
          ctx.fillText("CHAMPIONS DU MONDE !", w / 2, h * 0.47);
          ctx.font = `700 24px ${FONT}`;
          ctx.fillText("FRANCE 4 – 2 CROATIE · 15.07.2018", w / 2, h * 0.6);
          ctx.fillStyle = Math.floor(t * 2) % 2 ? "#ffd54a" : "#ffffff";
          ctx.font = `40px ${FONT}`;
          ctx.fillText("★ ★", w / 2, h * 0.24);
          ctx.textAlign = "left";
        }} />
      </group>
    </group>
  );
}

export function MarsRovers2019() {
  const terrain = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.8, 1.4, 40, 30);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      p.setZ(i, 0.05 * Math.sin(x * 5) * Math.cos(y * 4) + 0.03 * Math.sin(x * 13 + y * 7) + (x > 0.4 ? (x - 0.4) * 0.35 : 0));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const rover = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (rover.current) rover.current.position.x = -0.35 + Math.sin(s.clock.elapsedTime * 0.25) * 0.3;
  });
  const history = useMemo(() => Array.from({ length: 80 }, (_, i) => 0.5 + 0.3 * Math.sin(i * 0.31) + 0.1 * Math.sin(i * 1.7)), []);
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.0, 0.9, 1.6]} />
        <meshStandardMaterial color="#f5f5f2" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={terrain}>
        <meshStandardMaterial color="#b5532c" roughness={0.95} />
      </mesh>
      <group ref={rover} position={[0, 1.0, 0.1]} scale={0.5}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.36, 0.1, 0.26]} />
          <meshStandardMaterial color="#e8e8e8" metalness={0.4} roughness={0.4} />
        </mesh>
        {[-0.15, 0, 0.15].map((x) =>
          [-0.16, 0.16].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 0.04, z]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.04, 16]} />
              <meshStandardMaterial color="#333" />
            </mesh>
          )),
        )}
        <mesh position={[0.12, 0.3, 0]}>
          <boxGeometry args={[0.03, 0.3, 0.03]} />
          <meshStandardMaterial color="#ddd" />
        </mesh>
        <mesh position={[0.12, 0.47, 0]}>
          <boxGeometry args={[0.08, 0.06, 0.06]} />
          <meshStandardMaterial color="#ccc" />
        </mesh>
      </group>
      <Vitrine w={1.95} h={0.6} d={1.55} y={0.9} tint="#fff1e8" />
      <group position={[0, 0, -1.0]}>
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[0.08, 2.3, 0.08]} />
          <meshStandardMaterial color="#2a2d33" />
        </mesh>
        <AnimatedScreen width={1.4} height={0.8} position={[0, 2.15, 0.06]} fps={10} draw={(ctx, t, w, h) => {
          ctx.fillStyle = "#120a06";
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = "rgba(255,140,80,0.15)";
          for (let x = 0; x < w; x += 32) ctx.strokeRect(x, 0, 32, h);
          ctx.fillStyle = "#ffb27a";
          ctx.font = `700 22px ${MONO}`;
          ctx.fillText(`TÉLÉMÉTRIE · SOL ${2387 + Math.floor(t / 6)}`, 16, 30);
          ctx.font = `16px ${MONO}`;
          ctx.fillText(`CH₄ : ${(0.4 + 0.25 * Math.sin(t * 0.7)).toFixed(2)} ppb   T : ${(-63 + 5 * Math.sin(t * 0.3)).toFixed(0)} °C`, 16, 56);
          ctx.strokeStyle = "#ff8a4c";
          ctx.lineWidth = 2;
          ctx.beginPath();
          history.forEach((v, i) => {
            const x = 16 + (i / (history.length - 1)) * (w - 32);
            const y = h - 20 - (v + 0.15 * Math.sin(t + i * 0.2)) * (h - 100);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.fillStyle = "#7cf2a4";
          ctx.fillText(Math.floor(t) % 2 ? "● LIAISON DSN ACTIVE" : "○ LIAISON DSN ACTIVE", w - 230, 30);
        }} />
      </group>
    </group>
  );
}

export function Neuralink2020() {
  const brain = useMemo(() => {
    const g = new THREE.SphereGeometry(0.36, 48, 32);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = 1 + 0.06 * Math.sin(v.x * 30) * Math.sin(v.y * 26) * Math.sin(v.z * 28);
      v.multiplyScalar(n);
      v.x *= 1.2;
      v.y *= 0.85;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const spikes = useMemo(() => Array.from({ length: 24 }, (_, i) => ({ rate: 0.5 + ((i * 37) % 10) / 6, ph: i * 0.7 })), []);
  return (
    <group>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.1, 1.0, 0.8]} />
        <meshStandardMaterial color="#eef3f6" roughness={0.4} />
      </mesh>
      <Spin speed={0.4} position={[0, 1.55, 0]}>
        <mesh geometry={brain}>
          <meshStandardMaterial color="#f4a7b9" roughness={0.6} transparent opacity={0.85} />
        </mesh>
        <mesh geometry={brain} scale={1.01}>
          <meshBasicMaterial color="#ff5c8a" wireframe transparent opacity={0.35} />
        </mesh>
        <mesh position={[0, 0.33, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.03, 32]} />
          <meshStandardMaterial {...chrome} />
        </mesh>
      </Spin>
      <Kiosk w={1.4} h={0.85} y={1.9} draw={(ctx, t, w, h) => {
        ctx.fillStyle = "#05121a";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#7fe3ff";
        ctx.font = `700 20px ${FONT}`;
        ctx.fillText("ACTIVITÉ NEURONALE · 1024 électrodes", 14, 26);
        spikes.forEach((s, i) => {
          const y = 46 + i * ((h - 60) / spikes.length);
          ctx.fillStyle = "rgba(127,227,255,0.12)";
          ctx.fillRect(14, y, w - 28, 1);
          for (let k = 0; k < 14; k++) {
            const x = 14 + ((k * 61 + (t * 60 * s.rate + s.ph * 50)) % (w - 28));
            if (Math.sin(k * 3.7 + i) > 0.2) {
              ctx.fillStyle = "#ff5c8a";
              ctx.fillRect(w - x, y - 5, 2, 10);
            }
          }
        });
      }} />
    </group>
  );
}

export function Jwst2021() {
  const hexes = useMemo(() => {
    const r = 0.2;
    const out: [number, number][] = [];
    for (let q = -2; q <= 2; q++)
      for (let s = -2; s <= 2; s++) {
        const d = Math.max(Math.abs(q), Math.abs(s), Math.abs(-q - s));
        if (d === 0 || d > 2) continue;
        out.push([r * 1.5 * q * 1.02, r * Math.sqrt(3) * (s + q / 2) * 1.02]);
      }
    return out;
  }, []);
  const nebula = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#020208";
    ctx.fillRect(0, 0, 1024, 512);
    const colors = ["255,120,60", "255,190,90", "120,90,255", "60,160,255", "255,80,140"];
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 1024;
      const y = 256 + (Math.random() - 0.5) * 300 * Math.random();
      const r = 20 + Math.random() * 120;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${colors[i % 5]},0.18)`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random()})`;
      ctx.fillRect(Math.random() * 1024, Math.random() * 512, 1.5, 1.5);
    }
    return c;
  }, []);
  return (
    <group>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[1.6, 0.7, 1.0]} />
        <meshStandardMaterial color="#1a1c22" metalness={0.5} roughness={0.4} />
      </mesh>
      <group position={[0, 1.65, 0.1]} rotation={[-0.15, 0, 0]}>
        {hexes.map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0]} rotation={[Math.PI / 2, 0, Math.PI / 6]}>
            <cylinderGeometry args={[0.2, 0.2, 0.04, 6]} />
            <meshStandardMaterial color="#e8b547" metalness={1} roughness={0.12} emissive="#3a2600" />
          </mesh>
        ))}
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.45]} rotation={[Math.PI / 2 - 0.6 * Math.sin(a), 0, -0.6 * Math.cos(a)]}>
            <cylinderGeometry args={[0.012, 0.012, 1.0]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.9]}>
          <cylinderGeometry args={[0.08, 0.08, 0.03, 6]} />
          <meshStandardMaterial color="#e8b547" metalness={1} roughness={0.15} />
        </mesh>
      </group>
      <group position={[0, 0, -1.0]}>
        <mesh position={[0, 1.2, 0]}>
          <boxGeometry args={[0.08, 2.4, 0.08]} />
          <meshStandardMaterial color="#2a2d33" />
        </mesh>
        <AnimatedScreen width={1.6} height={0.8} position={[0, 2.5, 0.06]} fps={12} draw={(ctx, t, w, h) => {
          const off = (t * 12) % 1024;
          ctx.drawImage(nebula, off, 0, w, 512, 0, 0, w, h);
          if (off + w > 1024) ctx.drawImage(nebula, 0, 0, off + w - 1024, 512, 1024 - off, 0, off + w - 1024, h);
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.font = `600 16px ${FONT}`;
          ctx.fillText("JWST · NIRCam · infrarouge proche", 12, h - 12);
        }} />
      </group>
    </group>
  );
}

const PROMPTS = [
  { q: "Explique la photosynthèse à un enfant de 5 ans.", a: "Les plantes mangent la lumière du soleil ! Avec l'eau et l'air, elles fabriquent leur nourriture et rejettent de l'oxygène." },
  { q: "Écris un haïku sur un musée du futur.", a: "Couloirs de lumière / le temps dort sous les vitrines / demain se souvient." },
  { q: "Traduis « Nuit de l'Info » en anglais.", a: "« Night of Information » — mais on garde le nom original, c'est plus chic." },
];

export function GenAI2022() {
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.6, 0.9, 0.9]} />
        <meshStandardMaterial color="#f4f4f6" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.92, 0.15]}>
        <boxGeometry args={[0.9, 0.03, 0.3]} />
        <meshStandardMaterial color="#2b2d31" />
      </mesh>
      <mesh position={[0, 1.05, -0.3]}>
        <boxGeometry args={[0.1, 0.25, 0.1]} />
        <meshStandardMaterial color="#2b2d31" />
      </mesh>
      <AnimatedScreen width={1.5} height={0.9} position={[0, 1.6, -0.3]} fps={14} draw={(ctx, t, w, h) => {
        ctx.fillStyle = "#101114";
        ctx.fillRect(0, 0, w, h);
        const cycle = 9;
        const k = Math.floor(t / cycle) % PROMPTS.length;
        const local = t % cycle;
        const p = PROMPTS[k];
        ctx.font = `16px ${MONO}`;
        ctx.fillStyle = "#7d8590";
        ctx.fillText("assistant — session publique · nov. 2022", 14, 22);
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(14, 36, w - 28, 2);
        ctx.fillStyle = "#e6edf3";
        ctx.font = `600 18px ${MONO}`;
        const q = p.q.slice(0, Math.floor(local * 18));
        wrap(ctx, `> ${q}`, 14, 66, w - 28, 22);
        if (local > 2.8) {
          const words = p.a.split(" ");
          const n = Math.min(words.length, Math.floor((local - 2.8) * 4));
          ctx.fillStyle = "#a5d6ff";
          ctx.font = `17px ${MONO}`;
          wrap(ctx, words.slice(0, n).join(" ") + (Math.floor(t * 3) % 2 ? " ▌" : ""), 14, 130, w - 28, 22);
          ctx.fillStyle = "#7d8590";
          ctx.font = `13px ${MONO}`;
          ctx.fillText(`tokens: ${n * 2 + 7}  ·  ${(n * 13.7).toFixed(0)} ms`, 14, h - 12);
        }
      }} />
    </group>
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  let line = "";
  for (const word of text.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lh;
    } else line = test;
  }
  ctx.fillText(line, x, y);
}

export function SpinalBridge2023() {
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  useFrame((s) => {
    const a = Math.sin(s.clock.elapsedTime * 2) * 0.4;
    if (legL.current) legL.current.rotation.x = a;
    if (legR.current) legR.current.rotation.x = -a;
  });
  return (
    <group>
      <Kiosk w={1.3} h={1.3} y={1.85} fps={20} draw={(ctx, t, w, h) => {
        ctx.fillStyle = "#06141a";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#5fe1c8";
        ctx.lineWidth = 3;
        // Silhouette schématique
        ctx.beginPath();
        ctx.arc(w / 2, 90, 50, 0, Math.PI * 2);
        ctx.moveTo(w / 2, 140);
        ctx.lineTo(w / 2, 330);
        ctx.moveTo(w / 2, 330);
        ctx.lineTo(w / 2 - 60, 470);
        ctx.moveTo(w / 2, 330);
        ctx.lineTo(w / 2 + 60, 470);
        ctx.stroke();
        ctx.fillStyle = "#ffcf5a";
        ctx.beginPath();
        ctx.arc(w / 2 + 22, 72, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(w / 2, 300, 9, 0, Math.PI * 2);
        ctx.fill();
        // Ondes sans fil
        for (let i = 0; i < 3; i++) {
          const r = ((t * 60 + i * 30) % 90) + 10;
          ctx.strokeStyle = `rgba(255,207,90,${1 - r / 100})`;
          ctx.beginPath();
          ctx.arc(w / 2 + 22, 72, r, 0.3, 1.4);
          ctx.stroke();
        }
        // Influx descendant
        const p = (t * 0.6) % 1;
        const pts: [number, number][] = [[w / 2 + 22, 72], [w / 2 + 70, 190], [w / 2, 300], [w / 2 - 60, 470]];
        const seg = Math.min(2, Math.floor(p * 3));
        const lp = p * 3 - seg;
        const [a, b] = [pts[seg], pts[seg + 1]];
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(a[0] + (b[0] - a[0]) * lp, a[1] + (b[1] - a[1]) * lp, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#9ff5e4";
        ctx.font = `700 22px ${FONT}`;
        ctx.fillText("Pont numérique cerveau → moelle", 14, h - 40);
        ctx.font = `16px ${FONT}`;
        ctx.fillText("Décodage de l'intention · stimulation épidurale", 14, h - 16);
      }} />
      {/* Statue de marcheur */}
      <group position={[0.85, 0, 0.3]} scale={0.8}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.35, 0.4, 0.6, 32]} />
          <meshStandardMaterial color="#f6f6f4" roughness={0.6} />
        </mesh>
        <group position={[0, 0.6, 0]}>
          <mesh position={[0, 1.1, 0]}>
            <capsuleGeometry args={[0.14, 0.45, 8, 16]} />
            <meshStandardMaterial color="#cfd8dc" metalness={0.3} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.62, 0]}>
            <sphereGeometry args={[0.12, 24, 24]} />
            <meshStandardMaterial color="#cfd8dc" metalness={0.3} roughness={0.4} />
          </mesh>
          <group ref={legL} position={[-0.08, 0.8, 0]}>
            <mesh position={[0, -0.38, 0]}>
              <capsuleGeometry args={[0.06, 0.6, 8, 16]} />
              <meshStandardMaterial color="#cfd8dc" metalness={0.3} roughness={0.4} />
            </mesh>
          </group>
          <group ref={legR} position={[0.08, 0.8, 0]}>
            <mesh position={[0, -0.38, 0]}>
              <capsuleGeometry args={[0.06, 0.6, 8, 16]} />
              <meshStandardMaterial color="#cfd8dc" metalness={0.3} roughness={0.4} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

export function Malaria2024() {
  const vials = useMemo(() => {
    const out: [number, number, number, string][] = [];
    const caps = ["#e74c3c", "#3498db", "#2ecc71", "#f1c40f"];
    for (let shelf = 0; shelf < 3; shelf++) for (let i = 0; i < 7; i++) out.push([-0.42 + i * 0.14, 0.46 + shelf * 0.42, 0.08, caps[(i + shelf) % 4]]);
    return out;
  }, []);
  return (
    <group>
      {/* Vitrine réfrigérée */}
      <mesh position={[0, 0.95, -0.25]}>
        <boxGeometry args={[1.25, 1.9, 0.4]} />
        <meshStandardMaterial color="#f3f6f8" roughness={0.4} />
      </mesh>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.95, 0.1]}>
          <boxGeometry args={[0.05, 1.9, 0.3]} />
          <meshStandardMaterial color="#f3f6f8" roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.875, 0.1]}>
        <boxGeometry args={[1.25, 0.05, 0.3]} />
        <meshStandardMaterial color="#f3f6f8" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.05, -0.04]}>
        <planeGeometry args={[1.1, 1.6]} />
        <meshBasicMaterial color="#bff3ff" toneMapped={false} />
      </mesh>
      {[0.45, 0.87, 1.29].map((y) => (
        <mesh key={y} position={[0, y, 0.08]}>
          <boxGeometry args={[1.05, 0.02, 0.2]} />
          <meshStandardMaterial color="#e8f7ff" transparent opacity={0.7} />
        </mesh>
      ))}
      {vials.map(([x, y, z, c], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.14, 16]} />
            <meshPhysicalMaterial color="#e9fbff" transparent opacity={0.55} roughness={0.05} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.038, 0.038, 0.04, 16]} />
            <meshStandardMaterial color={c} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.05, 0.25]}>
        <planeGeometry args={[1.15, 1.75]} />
        <meshPhysicalMaterial color="#e8fbff" transparent opacity={0.15} roughness={0.02} depthWrite={false} />
      </mesh>
      <AnimatedScreen width={1.2} height={0.5} position={[0, 2.25, 0.0]} fps={8} draw={(ctx, t, w, h) => {
        ctx.fillStyle = "#081a12";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#8ef0b6";
        ctx.font = `700 22px ${FONT}`;
        ctx.fillText("Vaccins antipaludiques RTS,S & R21", 14, 30);
        const doses = Math.floor(18_000_000 + ((t * 41_237) % 5_000_000));
        ctx.font = `800 34px ${FONT}`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(doses.toLocaleString("fr-FR") + " doses", 14, 78);
        const countries = ["CIV", "CMR", "BEN", "BFA", "GHA", "KEN", "MWI", "NGA"];
        countries.forEach((c, i) => {
          const v = 0.3 + 0.6 * Math.abs(Math.sin(i * 1.3 + t * 0.2));
          ctx.fillStyle = "#2fbf71";
          ctx.fillRect(14 + i * 60, h - 20 - v * 80, 40, v * 80);
          ctx.fillStyle = "#cfe";
          ctx.font = `12px ${FONT}`;
          ctx.fillText(c, 18 + i * 60, h - 6);
        });
      }} />
    </group>
  );
}
