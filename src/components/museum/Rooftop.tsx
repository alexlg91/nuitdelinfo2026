"use client";
/**
 * Le Rooftop : fin du parcours, à ciel ouvert sous un dôme reproduisant
 * l'atmosphère de « La Nuit étoilée » de Van Gogh (shader procédural animé :
 * tourbillons, étoiles à halos concentriques, croissant de lune, coups de pinceau).
 */
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Bench } from "./Furniture";

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`;

const skyFragment = /* glsl */ `
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
  vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }

  vec2 swirl(vec2 q, vec2 c, float strength, float radius, float speed) {
    vec2 dv = q - c;
    float d2 = dot(dv, dv);
    float k = exp(-d2 / (radius * radius));
    return c + rot(dv, strength * k + uTime * speed * k);
  }

  void main() {
    vec3 d = normalize(vDir);
    float up = max(d.y, 0.0);
    // Projection stéréographique : pas de couture en azimut, zénith au centre
    vec2 p = d.xz / (1.0 + up) * 3.0;

    vec2 q = p;
    q = swirl(q, vec2(0.35, 0.25), 3.2, 0.85, 0.22);
    q = swirl(q, vec2(-1.25, 1.05), -2.6, 0.7, -0.18);
    q = swirl(q, vec2(1.55, -1.1), 2.4, 0.65, 0.2);
    q = swirl(q, vec2(-0.7, -1.55), -2.2, 0.6, -0.16);

    float n = fbm(q * 1.4 + vec2(uTime * 0.015, 0.0));
    // Coups de pinceau : bruit très anisotrope dans l'espace tourbillonnant
    float strokes = noise(vec2(q.x * 26.0, q.y * 4.0) + n * 3.0);
    float rings = 0.5 + 0.5 * sin(length(q - vec2(0.35, 0.25)) * 26.0 + n * 6.0 - uTime * 0.6);

    vec3 deep = vec3(0.035, 0.075, 0.24);
    vec3 mid = vec3(0.12, 0.26, 0.56);
    vec3 light = vec3(0.47, 0.64, 0.86);
    vec3 col = mix(deep, mid, smoothstep(0.25, 0.75, n));
    col = mix(col, light, smoothstep(0.62, 0.85, n) * 0.75);
    float swirlMask = exp(-dot(p - vec2(0.35, 0.25), p - vec2(0.35, 0.25)) / 1.4);
    col += vec3(0.55, 0.7, 0.85) * rings * swirlMask * 0.28;
    col *= 0.82 + 0.36 * strokes;

    // Étoiles à halos concentriques (positions dans le plan stéréographique)
    vec3 stars[11] = vec3[11](
      vec3(1.2, 0.9, 0.09), vec3(-0.9, 0.3, 0.07), vec3(0.1, -1.2, 0.08), vec3(-1.9, -0.6, 0.06),
      vec3(2.1, 0.2, 0.06), vec3(-0.2, 1.7, 0.07), vec3(0.9, -2.1, 0.06), vec3(-2.2, 1.6, 0.05),
      vec3(1.8, 1.9, 0.05), vec3(-1.4, -2.0, 0.06), vec3(0.0, 0.0, 0.05)
    );
    for (int i = 0; i < 11; i++) {
      vec2 sp = stars[i].xy;
      float r = stars[i].z * (1.0 + 0.12 * sin(uTime * 1.7 + float(i) * 1.3));
      float dist = length(p - sp);
      float core = smoothstep(r, r * 0.3, dist);
      float halo = exp(-dist * dist / (r * r * 14.0));
      float ring = (0.5 + 0.5 * sin(dist * 70.0 - uTime * 2.2 + float(i))) * exp(-dist / (r * 3.5));
      col = mix(col, vec3(1.0, 0.93, 0.6), halo * 0.55);
      col += vec3(0.95, 0.85, 0.45) * ring * 0.35 + vec3(1.0, 0.97, 0.8) * core * 1.4;
    }

    // Croissant de lune orangé
    vec2 mp = vec2(2.25, -0.35);
    float md = length(p - mp);
    float disc = smoothstep(0.24, 0.22, md);
    float bite = smoothstep(0.22, 0.2, length(p - mp - vec2(0.09, 0.07)));
    float moon = clamp(disc - bite, 0.0, 1.0);
    col = mix(col, vec3(1.0, 0.82, 0.35), exp(-md * md / 0.25) * 0.6);
    col = mix(col, vec3(1.0, 0.75, 0.2), moon);

    // Horizon : vers le bleu nuit de la ville endormie
    float horizon = smoothstep(0.0, 0.18, d.y);
    col = mix(vec3(0.02, 0.03, 0.08), col, horizon);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function StarryNightSky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );
  const ref = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime;
    ref.current?.position.copy(camera.position);
  });
  return (
    <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[300, 64, 32]} />
    </mesh>
  );
}

/** Cyprès en forme de flamme, clin d'œil au tableau */
function Cypress() {
  const layers = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ y: 0.6 + i * 0.75, r: 1.0 - i * 0.09, tw: Math.sin(i * 1.7) * 0.25 })), []);
  return (
    <group position={[-11, 0, 12]}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.8, 0.9, 0.7, 24]} />
        <meshStandardMaterial color="#cfc8bd" roughness={0.8} />
      </mesh>
      {layers.map((l, i) => (
        <mesh key={i} position={[l.tw * 0.3, l.y + 0.6, 0]} rotation={[0, i * 0.8, l.tw * 0.25]}>
          <coneGeometry args={[l.r, 1.6, 7]} />
          <meshStandardMaterial color={i % 2 ? "#13261a" : "#0d1c14"} roughness={0.95} flatShading />
        </mesh>
      ))}
    </group>
  );
}

/** Ville endormie en contrebas : fenêtres éclairées */
function SleepingTown() {
  const inst = useRef<THREE.InstancedMesh>(null);
  const count = 420;
  useMemo(() => undefined, []);
  const matrices = useMemo(() => {
    const dummy = new THREE.Object3D();
    const arr: THREE.Matrix4[] = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 45 + Math.random() * 120;
      dummy.position.set(Math.cos(a) * r, -28 + Math.random() * 6, Math.sin(a) * r);
      dummy.scale.set(0.6 + Math.random() * 0.8, 0.5 + Math.random() * 0.6, 0.6);
      dummy.updateMatrix();
      arr.push(dummy.matrix.clone());
    }
    return arr;
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -30, 0]}>
        <circleGeometry args={[260, 48]} />
        <meshBasicMaterial color="#05070f" />
      </mesh>
      <instancedMesh
        ref={(m) => {
          inst.current = m;
          if (m) matrices.forEach((mat, i) => m.setMatrixAt(i, mat));
        }}
        args={[undefined, undefined, count]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#ffcf6b" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function Telescope() {
  return (
    <group position={[11, 0, -8]} rotation={[0, -0.6, 0]}>
      {[0, 2.1, 4.2].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25]} rotation={[Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3]}>
          <cylinderGeometry args={[0.025, 0.025, 1.1]} />
          <meshStandardMaterial color="#2c2c30" />
        </mesh>
      ))}
      <mesh position={[0, 1.25, 0]} rotation={[0.9, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.12, 1.1, 24]} />
        <meshStandardMaterial color="#b8893a" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function Rooftop() {
  return (
    <group>
      <StarryNightSky />
      <SleepingTown />
      <directionalLight position={[30, 40, -10]} intensity={0.7} color="#9db4ff" />
      <pointLight position={[0, 3, -14]} intensity={6} distance={20} color="#ffd98a" />
      <Cypress />
      <Bench position={[6, 0, 6]} />
      <Bench position={[-6, 0, 6]} />
      <Telescope />
      {/* Guirlande lumineuse */}
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} position={[-15 + i * 2, 2.6 + Math.sin(i * 0.9) * 0.15, 20]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshBasicMaterial color="#ffe6a3" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
