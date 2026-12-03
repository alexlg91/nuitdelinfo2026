"use client";
/** Briques 3D réutilisables : interactions, écrans animés, matériaux holographiques, socles, spots. */
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Hover } from "@/store/museum";
import { makeCanvas } from "./textures";

// ───────────── Registre des objets interactifs (raycast depuis le centre de l'écran) ─────────────

export const interactables = new Set<THREE.Object3D>();

export function Interactive({ data, children, position, rotation }: { data: Hover; children: ReactNode; position?: [number, number, number]; rotation?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.userData.interact = data;
    interactables.add(g);
    return () => {
      interactables.delete(g);
    };
  }, [data]);
  return (
    <group ref={ref} position={position} rotation={rotation}>
      {children}
    </group>
  );
}

// ───────────── Écran animé (CanvasTexture redessinée à ~fps images/s) ─────────────

export type DrawFn = (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void;

export function AnimatedScreen({
  width,
  height,
  res = 512,
  fps = 12,
  draw,
  position,
  rotation,
  opacity = 1,
  glow = 1,
  side = THREE.DoubleSide,
}: {
  width: number;
  height: number;
  res?: number;
  fps?: number;
  draw: DrawFn;
  position?: [number, number, number];
  rotation?: [number, number, number];
  opacity?: number;
  glow?: number;
  side?: THREE.Side;
}) {
  const ch = Math.round((res * height) / width);
  const { canvas, ctx } = useMemo(() => makeCanvas(res, ch), [res, ch]);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [canvas]);
  const acc = useRef(1);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((state, dt) => {
    acc.current += dt;
    if (acc.current < 1 / fps) return;
    acc.current = 0;
    draw(ctx, state.clock.elapsedTime, res, ch);
    tex.needsUpdate = true;
  });
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={tex} transparent={opacity < 1} opacity={opacity} toneMapped={false} color={new THREE.Color(glow, glow, glow)} side={side} depthWrite={opacity >= 1} />
    </mesh>
  );
}

// ───────────── Matériau holographique (fresnel + scanlines + scintillement) ─────────────

const holoVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const holoFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);
    float scan = 0.5 + 0.5 * sin(vWorld.y * 55.0 - uTime * 5.0);
    float band = smoothstep(0.92, 1.0, fract(vWorld.y * 0.6 - uTime * 0.35));
    float flicker = 0.9 + 0.1 * sin(uTime * 37.0) * sin(uTime * 13.0);
    float a = (0.12 + fres * 0.85 + scan * 0.12 + band * 0.5) * uOpacity * flicker;
    vec3 col = uColor * (0.7 + fres * 1.2 + band * 0.8);
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  }
`;

export function useHolo(color: string, opacity = 1) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uOpacity: { value: opacity } },
        vertexShader: holoVertex,
        fragmentShader: holoFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [color, opacity],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime;
  });
  return mat;
}

// ───────────── Animation de lévitation / rotation ─────────────

export function Spin({ speed = 0.4, axis = "y", children, position }: { speed?: number; axis?: "x" | "y" | "z"; children: ReactNode; position?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation[axis] += dt * speed;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

export function Levitate({ amp = 0.12, speed = 1.2, children, position }: { amp?: number; speed?: number; children: ReactNode; position?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const phase = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame((s) => {
    if (ref.current) ref.current.position.y = (position?.[1] ?? 0) + Math.sin(s.clock.elapsedTime * speed + phase) * amp;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

// ───────────── Socles et éclairage ─────────────

export function ClassicPedestal({ h = 1, w = 1.4, d = 1.4, color = "#fbfbf8" }: { h?: number; w?: number; d?: number; color?: string }) {
  return (
    <group>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[w + 0.12, 0.06, d + 0.12]} />
        <meshStandardMaterial color="#d8d6d0" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function Vitrine({ w = 1.2, h = 0.9, d = 1.2, y = 1, tint = "#dff3ff" }: { w?: number; h?: number; d?: number; y?: number; tint?: string }) {
  return (
    <mesh position={[0, y + h / 2, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshPhysicalMaterial color={tint} transparent opacity={0.18} roughness={0.05} metalness={0} transmission={0} depthWrite={false} />
    </mesh>
  );
}

export function LevitationBase({ color = "#8b5cf6" }: { color?: string }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (ring.current) (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(s.clock.elapsedTime * 2) * 0.2;
  });
  return (
    <group>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[1.05, 1.15, 0.3, 48]} />
        <meshStandardMaterial color="#f2f2f5" metalness={0.3} roughness={0.25} />
      </mesh>
      <mesh ref={ring} position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.92, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function HoloProjector({ color = "#22d3ee" }: { color?: string }) {
  const beam = useHolo(color, 0.25);
  return (
    <group>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[1.0, 1.1, 0.24, 48]} />
        <meshStandardMaterial color="#1b1f2a" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.95, 64]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.4, 0]} material={beam}>
        <cylinderGeometry args={[1.05, 0.9, 2.3, 48, 1, true]} />
      </mesh>
    </group>
  );
}

export function Spot({ position, target, intensity = 30, color = "#fff6e5", angle = 0.55 }: { position: [number, number, number]; target: [number, number, number]; intensity?: number; color?: string; angle?: number }) {
  const light = useRef<THREE.SpotLight>(null);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    tgt.position.set(...target);
    tgt.updateMatrixWorld();
    if (light.current) light.current.target = tgt;
  }, [target, tgt]);
  return <spotLight ref={light} position={position} intensity={intensity} angle={angle} penumbra={0.7} decay={1.6} distance={14} color={color} />;
}

export const gold = { color: "#d4a63c", metalness: 1, roughness: 0.28 } as const;
export const bronze = { color: "#9b6a3c", metalness: 0.85, roughness: 0.4 } as const;
export const chrome = { color: "#d9dde3", metalness: 1, roughness: 0.15 } as const;
