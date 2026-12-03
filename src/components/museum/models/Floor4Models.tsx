"use client";
/** Étage 4 (2037–2046) — hologrammes purs (shaders cyan/dorés) et champs d'énergie. */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HoloProjector, Spin, useHolo } from "../common";

const CYAN = "#22d3ee";
const GOLD = "#fbbf24";
const GREEN = "#4ade80";

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function Teleport2037() {
  const ringMat = useHolo(CYAN);
  const cubeMat = useHolo(GOLD);
  const inst = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const cells = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) out.push(new THREE.Vector3(x, y, z).multiplyScalar(0.11));
    return out;
  }, []);
  useFrame((s) => {
    if (!inst.current) return;
    const t = (s.clock.elapsedTime % 5) / 5;
    cells.forEach((c, i) => {
      const delay = (i / cells.length) * 0.35;
      const k = THREE.MathUtils.clamp((t - 0.15 - delay) / 0.4, 0, 1);
      const ease = k * k * (3 - 2 * k);
      const x = THREE.MathUtils.lerp(-0.8, 0.8, ease) + c.x * (1 + Math.sin(ease * Math.PI) * 3);
      const y = c.y * (1 + Math.sin(ease * Math.PI) * 3) + Math.sin(ease * Math.PI) * 0.2;
      const scale = 0.09 * (1 - Math.sin(ease * Math.PI) * 0.6);
      dummy.position.set(x, y, c.z * (1 + Math.sin(ease * Math.PI) * 3));
      dummy.rotation.set(ease * 3, ease * 2, 0);
      dummy.scale.setScalar(scale / 0.09);
      dummy.updateMatrix();
      inst.current!.setMatrixAt(i, dummy.matrix);
    });
    inst.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <HoloProjector color={CYAN} />
      <group position={[0, 1.5, 0]}>
        {[-0.8, 0.8].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={ringMat}>
            <torusGeometry args={[0.42, 0.04, 16, 64]} />
          </mesh>
        ))}
        <instancedMesh ref={inst} args={[undefined, undefined, cells.length]} material={cubeMat}>
          <boxGeometry args={[0.09, 0.09, 0.09]} />
        </instancedMesh>
      </group>
    </group>
  );
}

function arcBetween(a: THREE.Vector3, b: THREE.Vector3, lift: number) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  mid.setLength(mid.length() + lift);
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}

export function FusionWorld2039() {
  const earth = useHolo(CYAN, 0.9);
  const energy = useHolo(GOLD);
  const { arcs, plants } = useMemo(() => {
    const rand = seeded(11);
    const pts = Array.from({ length: 12 }, () => new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).setLength(0.62));
    const curves = Array.from({ length: 14 }, (_, i) => arcBetween(pts[i % 12], pts[(i * 5 + 3) % 12], 0.22));
    return { arcs: curves, plants: pts };
  }, []);
  const tubes = useMemo(() => arcs.map((c) => new THREE.TubeGeometry(c, 32, 0.008, 6, false)), [arcs]);
  const pulses = useRef<THREE.Group>(null);
  useFrame((s) => {
    pulses.current?.children.forEach((m, i) => {
      const p = arcs[i].getPoint((s.clock.elapsedTime * 0.5 + i * 0.13) % 1);
      m.position.copy(p);
    });
  });
  return (
    <group>
      <HoloProjector color={CYAN} />
      <Spin speed={0.2} position={[0, 1.65, 0]}>
        <mesh material={earth}>
          <sphereGeometry args={[0.6, 32, 24]} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.605, 24, 16]} />
          <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.25} toneMapped={false} />
        </mesh>
        {tubes.map((g, i) => (
          <mesh key={i} geometry={g} material={energy} />
        ))}
        {plants.map((p, i) => (
          <mesh key={i} position={p} material={energy}>
            <octahedronGeometry args={[0.035]} />
          </mesh>
        ))}
        <group ref={pulses}>
          {arcs.map((_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#fff6c8" toneMapped={false} />
            </mesh>
          ))}
        </group>
      </Spin>
    </group>
  );
}

export function Cure2040() {
  const membrane = useHolo(CYAN, 0.7);
  const nucleus = useHolo(GOLD);
  const organelle = useHolo(GREEN);
  const inst = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => {
    const rand = seeded(5);
    return Array.from({ length: 60 }, () => ({ dir: new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize(), ph: rand() }));
  }, []);
  const group = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (group.current) group.current.scale.setScalar(1 + Math.sin(t * 1.2) * 0.04);
    if (!inst.current) return;
    seeds.forEach((sd, i) => {
      const k = (t * 0.35 + sd.ph) % 1;
      dummy.position.copy(sd.dir).multiplyScalar(1.1 - k * 0.6);
      dummy.scale.setScalar(1 - k * 0.7);
      dummy.updateMatrix();
      inst.current!.setMatrixAt(i, dummy.matrix);
    });
    inst.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <HoloProjector color={CYAN} />
      <group position={[0, 1.6, 0]}>
        <group ref={group}>
          <mesh material={membrane}>
            <sphereGeometry args={[0.55, 40, 30]} />
          </mesh>
          <mesh material={nucleus} position={[0.08, 0.02, 0]}>
            <sphereGeometry args={[0.2, 32, 24]} />
          </mesh>
          {[
            [0.3, 0.2, 0.1],
            [-0.25, -0.15, 0.2],
            [-0.1, 0.3, -0.25],
            [0.2, -0.3, -0.15],
            [-0.32, 0.05, -0.1],
          ].map((p, i) => (
            <mesh key={i} position={p as [number, number, number]} material={organelle} scale={[1.6, 0.7, 0.7]}>
              <sphereGeometry args={[0.05, 16, 12]} />
            </mesh>
          ))}
        </group>
        <instancedMesh ref={inst} args={[undefined, undefined, seeds.length]} material={nucleus}>
          <sphereGeometry args={[0.018, 8, 8]} />
        </instancedMesh>
      </group>
    </group>
  );
}

export function MoonColony2042() {
  const moon = useHolo("#cbd5e1", 0.8);
  const dome = useHolo(CYAN);
  const tube = useHolo(GOLD);
  const domes: [number, number, number][] = [
    [0, 0.25],
    [0.38, 0.16],
    [-0.35, 0.18],
    [0.1, 0.14],
  ].map(([a, r], i) => [Math.cos(a + i * 1.6) * 0.45, r, Math.sin(a + i * 1.6) * 0.45]);
  return (
    <group>
      <HoloProjector color={CYAN} />
      <Spin speed={0.15} position={[0, 0.8, 0]}>
        <mesh material={moon} position={[0, -1.15, 0]}>
          <sphereGeometry args={[1.6, 48, 24, 0, Math.PI * 2, 0, 0.62]} />
        </mesh>
        <group position={[0, 0.42, 0]}>
          {domes.map(([x, r, z], i) => (
            <mesh key={i} position={[x, 0, z]} material={dome}>
              <sphereGeometry args={[r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          ))}
          {domes.slice(1).map(([x, , z], i) => {
            const a = new THREE.Vector3(domes[0][0], 0.04, domes[0][2]);
            const b = new THREE.Vector3(x, 0.04, z);
            const mid = a.clone().add(b).multiplyScalar(0.5);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
            return (
              <mesh key={i} position={mid} quaternion={q} material={tube}>
                <cylinderGeometry args={[0.025, 0.025, a.distanceTo(b), 8]} />
              </mesh>
            );
          })}
        </group>
      </Spin>
    </group>
  );
}

export function DeExtinction2043() {
  const body = useHolo(GOLD, 0.9);
  const flora = useHolo(GREEN, 0.9);
  const { trunk, tusks } = useMemo(() => {
    const trunkCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.55, 0.95, 0), new THREE.Vector3(0.72, 0.7, 0), new THREE.Vector3(0.74, 0.4, 0), new THREE.Vector3(0.82, 0.25, 0)]);
    const tusk = (s: number) => new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, 0.82, 0.08 * s), new THREE.Vector3(0.8, 0.62, 0.16 * s), new THREE.Vector3(0.98, 0.72, 0.12 * s), new THREE.Vector3(0.95, 0.9, 0.02 * s)]);
    return {
      trunk: new THREE.TubeGeometry(trunkCurve, 24, 0.05, 10, false),
      tusks: [new THREE.TubeGeometry(tusk(1), 24, 0.02, 8, false), new THREE.TubeGeometry(tusk(-1), 24, 0.02, 8, false)],
    };
  }, []);
  const plants = useMemo(() => {
    const rand = seeded(3);
    return Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return { x: Math.cos(a) * 0.85, z: Math.sin(a) * 0.85, h: 0.2 + rand() * 0.35 };
    });
  }, []);
  return (
    <group>
      <HoloProjector color={GREEN} />
      <group position={[0, 0.3, 0]}>
        <Spin speed={0.18}>
          <group scale={0.85} position={[-0.1, 0, 0]}>
            <mesh material={body} position={[0, 0.85, 0]} scale={[1.15, 0.85, 0.72]}>
              <sphereGeometry args={[0.45, 32, 24]} />
            </mesh>
            <mesh material={body} position={[-0.05, 1.15, 0]} scale={[0.8, 0.6, 0.6]}>
              <sphereGeometry args={[0.35, 24, 16]} />
            </mesh>
            <mesh material={body} position={[0.5, 0.98, 0]}>
              <sphereGeometry args={[0.24, 24, 16]} />
            </mesh>
            <mesh material={body} geometry={trunk} />
            {tusks.map((g, i) => (
              <mesh key={i} geometry={g} material={flora} />
            ))}
            {[
              [0.28, 0.18],
              [0.28, -0.18],
              [-0.3, 0.18],
              [-0.3, -0.18],
            ].map(([x, z], i) => (
              <mesh key={i} position={[x, 0.3, z]} material={body}>
                <cylinderGeometry args={[0.09, 0.08, 0.6, 12]} />
              </mesh>
            ))}
          </group>
        </Spin>
        {plants.map((p, i) => (
          <group key={i} position={[p.x, 0, p.z]}>
            <mesh material={flora} position={[0, p.h / 2, 0]}>
              <coneGeometry args={[0.08, p.h, 8]} />
            </mesh>
            <mesh material={flora} position={[0.05, 0.05, 0.03]}>
              <sphereGeometry args={[0.05, 8, 8]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function BodyCustom2044() {
  const skin = useHolo(CYAN, 0.8);
  const bone = useHolo(GOLD);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (armL.current) armL.current.scale.y = 1 + Math.max(0, Math.sin(t * 0.8)) * 0.45;
    if (armR.current) armR.current.scale.set(1 + Math.max(0, Math.sin(t * 0.8 + 2)) * 0.6, 1, 1 + Math.max(0, Math.sin(t * 0.8 + 2)) * 0.6);
    if (shell.current) shell.current.visible = Math.sin(t * 0.6) > -0.6;
  });
  const limb = (args: [number, number], pos: [number, number, number], mat: THREE.Material, rot: [number, number, number] = [0, 0, 0]) => (
    <mesh position={pos} rotation={rot} material={mat}>
      <capsuleGeometry args={[args[0], args[1], 8, 16]} />
    </mesh>
  );
  return (
    <group>
      <HoloProjector color={CYAN} />
      <Spin speed={0.3} position={[0, 0.3, 0]}>
        {/* Squelette doré */}
        {limb([0.02, 0.6], [0, 1.3, 0], bone)}
        <mesh position={[0, 1.82, 0]} material={bone}>
          <sphereGeometry args={[0.09, 16, 16]} />
        </mesh>
        {limb([0.018, 0.65], [-0.09, 0.5, 0], bone)}
        {limb([0.018, 0.65], [0.09, 0.5, 0], bone)}
        {/* Enveloppe modulable */}
        <group ref={shell}>
          {limb([0.17, 0.45], [0, 1.3, 0], skin)}
          <mesh position={[0, 1.82, 0]} material={skin}>
            <sphereGeometry args={[0.14, 24, 24]} />
          </mesh>
          {limb([0.07, 0.65], [-0.1, 0.5, 0], skin)}
          {limb([0.07, 0.65], [0.1, 0.5, 0], skin)}
        </group>
        <group ref={armL} position={[-0.27, 1.55, 0]}>
          {limb([0.055, 0.5], [0, -0.3, 0], skin, [0, 0, -0.1])}
        </group>
        <group ref={armR} position={[0.27, 1.55, 0]}>
          {limb([0.055, 0.5], [0, -0.3, 0], skin, [0, 0, 0.1])}
        </group>
      </Spin>
    </group>
  );
}

export function Ageless2046() {
  const glass = useHolo(CYAN, 0.8);
  const sand = useHolo(GOLD);
  const helixGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      pts.push(new THREE.Vector3(Math.cos(t * Math.PI * 10) * 0.75, t * 1.8 - 0.9, Math.sin(t * Math.PI * 10) * 0.75));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.012, 6, false);
  }, []);
  const inst = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const grains = useMemo(() => Array.from({ length: 80 }, (_, i) => ({ ph: (i * 0.618) % 1, a: i * 2.4 })), []);
  useFrame((s) => {
    if (!inst.current) return;
    const t = s.clock.elapsedTime;
    grains.forEach((g, i) => {
      const k = (t * 0.25 + g.ph) % 1; // monte du bas vers le haut : le temps s'inverse
      const y = -0.55 + k * 1.1;
      const r = Math.abs(y) * 0.5 * Math.min(1, Math.abs(y) * 4) + 0.01;
      dummy.position.set(Math.cos(g.a + t) * r, y, Math.sin(g.a + t) * r);
      dummy.updateMatrix();
      inst.current!.setMatrixAt(i, dummy.matrix);
    });
    inst.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <HoloProjector color={GOLD} />
      <group position={[0, 1.55, 0]}>
        <group rotation={[0, 0, Math.PI]}>
          <mesh material={glass} position={[0, 0.3, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.32, 0.6, 32, 1, true]} />
          </mesh>
          <mesh material={glass} position={[0, -0.3, 0]}>
            <coneGeometry args={[0.32, 0.6, 32, 1, true]} />
          </mesh>
        </group>
        <instancedMesh ref={inst} args={[undefined, undefined, grains.length]} material={sand}>
          <sphereGeometry args={[0.014, 6, 6]} />
        </instancedMesh>
        <Spin speed={0.6}>
          <mesh geometry={helixGeo} material={glass} />
          <mesh geometry={helixGeo} material={sand} rotation={[0, Math.PI, 0]} />
        </Spin>
      </group>
    </group>
  );
}
