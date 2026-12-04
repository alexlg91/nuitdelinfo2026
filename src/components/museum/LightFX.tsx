"use client";
/**
 * Effets de lumière légers des galeries, chacun en une seule draw call :
 *  - FloorHalos : halo net au sol sous chaque spot d'œuvre (InstancedMesh) ;
 *  - LightCones : faisceaux « volumétriques » des œuvres clés (cônes additifs) ;
 *  - DustMotes : poussière qui danse dans les faisceaux (étage 1, Points + shader).
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type V3 = [number, number, number];

/** Un spot : position de la lampe et point visé au sol (y = 0) */
export interface Beam {
  light: V3;
  floor: V3;
  /** Rayon du disque éclairé au sol */
  radius: number;
}

const UP = new THREE.Vector3(0, 1, 0);

// ───────────── Halos au sol ─────────────

const haloVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const haloFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    // Bord net (cône serré), cœur un peu plus lumineux
    float a = smoothstep(1.0, 0.9, r) * (0.7 + 0.3 * (1.0 - r));
    gl_FragColor = vec4(uColor, a * uOpacity);
    #include <colorspace_fragment>
  }
`;

export function FloorHalos({ beams, color, opacity }: { beams: Beam[]; color: string; opacity: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
        vertexShader: haloVertex,
        fragmentShader: haloFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color, opacity],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    beams.forEach((b, i) => {
      o.position.set(b.floor[0], 0.012, b.floor[2]);
      o.scale.setScalar(b.radius);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [beams]);
  return <instancedMesh ref={mesh} args={[geometry, material, beams.length]} renderOrder={1} />;
}

// ───────────── Faisceaux volumétriques ─────────────

const coneVertex = /* glsl */ `
  varying float vH;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vH = 1.0 - uv.y; // 0 à la lampe, 1 au sol
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const coneFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vH;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float facing = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.8);
    float fall = mix(1.0, 0.35, vH) * smoothstep(1.0, 0.8, vH) * smoothstep(0.0, 0.06, vH);
    gl_FragColor = vec4(uColor, facing * fall * uOpacity);
    #include <colorspace_fragment>
  }
`;

export function LightCones({ beams, color, opacity = 0.1 }: { beams: Beam[]; color: string; opacity?: number }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
        vertexShader: coneVertex,
        fragmentShader: coneFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color, opacity],
  );
  const cones = useMemo(
    () =>
      beams.map((b) => {
        const top = new THREE.Vector3(...b.light);
        const bottom = new THREE.Vector3(...b.floor);
        const axis = top.clone().sub(bottom);
        const len = axis.length();
        const geometry = new THREE.CylinderGeometry(0.07, b.radius, len, 40, 1, true);
        return {
          geometry,
          position: top.clone().add(bottom).multiplyScalar(0.5),
          quaternion: new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize()),
        };
      }),
    [beams],
  );
  useEffect(
    () => () => {
      material.dispose();
      cones.forEach((c) => c.geometry.dispose());
    },
    [material, cones],
  );
  return (
    <group>
      {cones.map((c, i) => (
        <mesh key={i} geometry={c.geometry} material={material} position={c.position} quaternion={c.quaternion} renderOrder={2} />
      ))}
    </group>
  );
}

// ───────────── Poussière dans la lumière ─────────────

const dustVertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    float t = uTime * 0.18 + aSeed * 6.2831;
    p.x += sin(t * 1.3 + aSeed * 11.0) * 0.14;
    p.z += cos(t * 1.1 + aSeed * 7.0) * 0.14;
    p.y += sin(t * 0.6 + aSeed * 3.0) * 0.22;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (0.012 + 0.014 * aSeed) * uScale / -mv.z;
    vAlpha = 0.45 + 0.55 * sin(uTime * 0.9 + aSeed * 23.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const dustFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * max(vAlpha, 0.0) * uOpacity;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

export function DustMotes({ beams, color = "#ffe9c4", perBeam = 70, motion = true }: { beams: Beam[]; color?: string; perBeam?: number; motion?: boolean }) {
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(() => {
    const pos: number[] = [];
    const seeds: number[] = [];
    let s = 1234;
    const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const v = new THREE.Vector3();
    const a = new THREE.Vector3();
    const u = new THREE.Vector3();
    const w = new THREE.Vector3();
    for (const b of beams) {
      const top = new THREE.Vector3(...b.light);
      a.set(...b.floor).sub(top);
      const len = a.length();
      a.normalize();
      u.set(1, 0, 0).cross(a).normalize();
      w.copy(a).cross(u).normalize();
      for (let i = 0; i < perBeam; i++) {
        const h = 0.18 + rand() * 0.72; // pas collée à la lampe ni au sol
        const r = b.radius * h * Math.sqrt(rand()) * 0.8;
        const ang = rand() * Math.PI * 2;
        v.copy(top)
          .addScaledVector(a, len * h)
          .addScaledVector(u, Math.cos(ang) * r)
          .addScaledVector(w, Math.sin(ang) * r);
        pos.push(v.x, v.y, v.z);
        seeds.push(rand());
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
    return g;
  }, [beams, perBeam]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 3 }, uScale: { value: 400 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0.55 } },
        vertexShader: dustVertex,
        fragmentShader: dustFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useEffect(() => {
    material.uniforms.uScale.value = (size.height * dpr) / 2;
  }, [material, size.height, dpr]);
  useFrame((s) => {
    if (motion) material.uniforms.uTime.value = s.clock.elapsedTime;
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}
