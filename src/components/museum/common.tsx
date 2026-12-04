"use client";
/** Briques 3D réutilisables : interactions, écrans animés, matériaux holographiques, socles, spots. */
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Hover } from "@/store/museum";
import { prefersReducedMotion } from "./graphics";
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

/**
 * Chaque mise à jour d'un écran renvoie toute sa texture au GPU : c'était le premier poste
 * de dépense de l'étage 2 (≈ 16 ms/image en 1080p sur un GPU intégré). On ne redessine donc
 * que les écrans dans le champ de la caméra, et les écrans lointains au ralenti.
 */
const FAR_SCREEN = 12;
const FAR_FPS = 4;
const screenView = { frame: -1, frustum: new THREE.Frustum(), m: new THREE.Matrix4() };
const _sphere = new THREE.Sphere();

function screenVisible(camera: THREE.Camera, mesh: THREE.Mesh, frame: number) {
  if (screenView.frame !== frame) {
    screenView.frame = frame;
    screenView.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    screenView.frustum.setFromProjectionMatrix(screenView.m);
  }
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  _sphere.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
  if (!screenView.frustum.intersectsSphere(_sphere)) return 0;
  return _sphere.center.distanceTo(camera.position);
}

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
  const mesh = useRef<THREE.Mesh>(null);
  const first = useRef(true);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((state, dt) => {
    acc.current += dt;
    const m = mesh.current;
    let interval = 1 / fps;
    // Le premier dessin a toujours lieu (sinon l'écran resterait noir jusqu'au premier regard)
    if (m && !first.current) {
      const dist = screenVisible(state.camera, m, state.gl.info.render.frame);
      if (dist === 0) return; // hors champ : ni dessin ni envoi au GPU
      if (dist > FAR_SCREEN) interval = Math.max(interval, 1 / FAR_FPS);
    }
    if (acc.current < interval) return;
    acc.current = 0;
    first.current = false;
    draw(ctx, state.clock.elapsedTime, res, ch);
    tex.needsUpdate = true;
  });
  return (
    <mesh ref={mesh} position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={tex} transparent={opacity < 1} opacity={opacity} toneMapped={false} color={new THREE.Color(glow, glow, glow)} side={side} depthWrite={opacity >= 1} />
    </mesh>
  );
}

// ───────────── Matériau holographique (fresnel + scanlines + scintillement) ─────────────
// Les bords (Fresnel) sont volontairement surexposés (uBoost > 1) : c'est ce qui
// déclenche le Bloom sélectif du post-traitement sur les hologrammes de l'étage 4.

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
  uniform float uBoost;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);
    // Scanlines fines qui défilent + bande de balayage lente
    float lines = smoothstep(0.18, 0.42, abs(fract(vWorld.y * 32.0 - uTime * 1.4) - 0.5));
    float band = smoothstep(0.9, 1.0, fract(vWorld.y * 0.6 - uTime * 0.35));
    float flicker = 0.92 + 0.08 * sin(uTime * 37.0) * sin(uTime * 13.0);
    float a = (0.12 + fres * 0.85 + band * 0.5) * (0.55 + 0.45 * lines) * uOpacity * flicker;
    vec3 col = uColor * (0.6 + fres * uBoost + band * 0.9);
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

const REDUCED_MOTION = prefersReducedMotion();

export function useHolo(color: string, opacity = 1) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0.7 }, uOpacity: { value: opacity }, uBoost: { value: 2.6 } },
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
    // prefers-reduced-motion : hologramme figé (ni défilement ni scintillement)
    if (!REDUCED_MOTION) mat.uniforms.uTime.value = s.clock.elapsedTime;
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

export function Spot({
  position,
  target,
  intensity = 30,
  color = "#fff6e5",
  angle = 0.55,
  penumbra = 0.7,
  distance = 14,
}: {
  position: [number, number, number];
  target: [number, number, number];
  intensity?: number;
  color?: string;
  angle?: number;
  /** 0 = bord du cône net, 1 = très diffus */
  penumbra?: number;
  distance?: number;
}) {
  const light = useRef<THREE.SpotLight>(null);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    tgt.position.set(...target);
    tgt.updateMatrixWorld();
    if (light.current) light.current.target = tgt;
  }, [target, tgt]);
  return <spotLight ref={light} position={position} intensity={intensity} angle={angle} penumbra={penumbra} decay={1.6} distance={distance} color={color} />;
}

export const gold = { color: "#d4a63c", metalness: 1, roughness: 0.28 } as const;
export const bronze = { color: "#9b6a3c", metalness: 0.85, roughness: 0.4 } as const;
export const chrome = { color: "#d9dde3", metalness: 1, roughness: 0.15 } as const;
