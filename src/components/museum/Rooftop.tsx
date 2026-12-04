"use client";
/**
 * Le Rooftop : fin du parcours, à ciel ouvert sous un dôme reproduisant
 * l'atmosphère de « La Nuit étoilée » de Van Gogh (shader procédural animé :
 * tourbillons, étoiles à halos concentriques, croissant de lune, coups de pinceau).
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CREDITS } from "@/lib/credits";
import { useMuseum } from "@/store/museum";
import { Bench } from "./Furniture";
import { Interactive } from "./common";
import { player } from "./player-state";
import { enterTelescope, exitTelescope, telescopeAnchor, TELESCOPE_AIM, TELESCOPE_FOV, TELESCOPE_POS, useTelescope } from "./telescope-state";
import { canvasTexture, loadTextureWithFallback, panelTexture } from "./textures";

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
      col += vec3(0.95, 0.85, 0.45) * ring * 0.35 + vec3(1.0, 0.97, 0.8) * core * 1.6;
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
    // Couleurs pensées en sRGB : passage en linéaire pour la chaîne de rendu (post-traitement
    // compris), puis conversion de sortie par Three. Le cœur des étoiles dépasse 1 : Bloom.
    gl_FragColor = vec4(pow(max(col, vec3(0.0)), vec3(2.2)), 1.0);
    #include <colorspace_fragment>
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

// ───────────── Télescope ─────────────

const UP = new THREE.Vector3(0, 1, 0);
/** Où se tenir pour regarder dans l'oculaire (côté ouest du pied) */
const VIEW_SPOT = { x: TELESCOPE_POS.x - 1.0, z: TELESCOPE_POS.z };

/** Base orthonormée autour de l'axe visé, pour placer les objets du ciel profond */
function aimBasis() {
  const u = new THREE.Vector3().crossVectors(TELESCOPE_AIM, UP).normalize();
  const v = new THREE.Vector3().crossVectors(u, TELESCOPE_AIM).normalize();
  return { u, v };
}

function skyDir(a: number, b: number) {
  const { u, v } = aimBasis();
  return TELESCOPE_AIM.clone().addScaledVector(u, a).addScaledVector(v, b).normalize();
}

/**
 * Ce que seule la lunette révèle : une poussière d'étoiles fines, une planète à anneaux
 * et une galaxie spirale. Opacité nulle à l'œil nu (le ciel de Van Gogh reste intact),
 * qui monte avec le zoom. Le groupe suit la caméra, comme le dôme du ciel.
 */
function DeepSky({ zoom }: { zoom: RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const stars = useMemo(() => {
    const n = 520;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const tint = [new THREE.Color("#ffffff"), new THREE.Color("#cfe0ff"), new THREE.Color("#ffe7b0")];
    for (let i = 0; i < n; i++) {
      // Répartition plus dense au centre du champ (somme de deux uniformes)
      const a = (Math.random() + Math.random() - 1) * 0.3;
      const b = (Math.random() + Math.random() - 1) * 0.22;
      const d = skyDir(a, b).multiplyScalar(260);
      pos.set([d.x, d.y, d.z], i * 3);
      const c = tint[i % 3];
      const k = 0.55 + Math.random() * 0.45;
      col.set([c.r * k, c.g * k, c.b * k], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const starMat = useMemo(
    () => new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    [],
  );
  const planetTex = useMemo(
    () =>
      canvasTexture(512, 256, (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;
        const ring = (front: boolean) => {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, front ? cy : 0, w, h / 2);
          ctx.clip();
          for (let i = 0; i < 3; i++) {
            ctx.strokeStyle = `rgba(232, 214, 170, ${0.55 - i * 0.12})`;
            ctx.lineWidth = 7 - i * 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 200 - i * 22, 38 - i * 5, -0.12, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        };
        ring(false);
        const g = ctx.createRadialGradient(cx - 26, cy - 30, 8, cx, cy, 82);
        g.addColorStop(0, "#f8e7bf");
        g.addColorStop(0.6, "#d7b578");
        g.addColorStop(1, "#7c5d2f");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 80, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = "#8a6a3a";
        for (const y of [-34, -8, 18, 40]) ctx.fillRect(cx - 80, cy + y, 160, 7);
        ctx.globalAlpha = 1;
        ring(true);
      }),
    [],
  );
  const galaxyTex = useMemo(
    () =>
      canvasTexture(256, 256, (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;
        const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
        core.addColorStop(0, "rgba(255,244,214,1)");
        core.addColorStop(1, "rgba(255,244,214,0)");
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, w, h);
        for (let arm = 0; arm < 2; arm++) {
          for (let i = 0; i < 260; i++) {
            const t = i / 260;
            const ang = arm * Math.PI + t * Math.PI * 2.6;
            const r = 8 + t * 105;
            const x = cx + Math.cos(ang) * r + (Math.random() - 0.5) * 10;
            const y = cy + Math.sin(ang) * r + (Math.random() - 0.5) * 10;
            ctx.fillStyle = `rgba(${190 + Math.random() * 60}, ${200 + Math.random() * 40}, 255, ${0.35 * (1 - t)})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.5 + Math.random() * 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }),
    [],
  );
  const planetMat = useMemo(() => new THREE.MeshBasicMaterial({ map: planetTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), [planetTex]);
  const galaxyMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: galaxyTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
    [galaxyTex],
  );
  useEffect(
    () => () => {
      stars.dispose();
      starMat.dispose();
      planetTex.dispose();
      galaxyTex.dispose();
      planetMat.dispose();
      galaxyMat.dispose();
    },
    [stars, starMat, planetTex, galaxyTex, planetMat, galaxyMat],
  );
  // Objets placés dans le champ de la lunette, tournés vers l'observateur
  const planet = useMemo(() => ({ p: skyDir(0.07, 0.035).multiplyScalar(240), q: new THREE.Quaternion() }), []);
  const galaxy = useMemo(() => ({ p: skyDir(-0.11, -0.05).multiplyScalar(250), q: new THREE.Quaternion() }), []);
  useMemo(() => {
    const m = new THREE.Matrix4();
    // lookAt(eye = observateur, cible = objet) : la face avant (+z) regarde l'observateur
    for (const o of [planet, galaxy]) o.q.setFromRotationMatrix(m.lookAt(new THREE.Vector3(0, 0, 0), o.p, UP));
    galaxy.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0, 0.5)));
  }, [planet, galaxy]);

  useFrame(() => {
    const k = zoom.current ?? 0;
    if (group.current) {
      group.current.position.copy(camera.position);
      group.current.visible = k > 0.01;
    }
    starMat.opacity = k;
    planetMat.opacity = k;
    galaxyMat.opacity = k * 0.8;
  });

  return (
    <group ref={group} visible={false}>
      <points geometry={stars} material={starMat} frustumCulled={false} />
      <mesh position={planet.p} quaternion={planet.q} material={planetMat}>
        <planeGeometry args={[14, 7]} />
      </mesh>
      <mesh position={galaxy.p} quaternion={galaxy.q} material={galaxyMat}>
        <planeGeometry args={[14, 14]} />
      </mesh>
    </group>
  );
}

/**
 * Télescope utilisable : devant l'oculaire, E colle l'œil à la lunette (zoom ×4 sur le
 * ciel, sensibilité de la souris réduite d'autant) ; E, Échap ou un pas de côté en sortent.
 * L'état vit dans telescope-state.ts : ni le store du jeu ni les collisions ne changent.
 */
function Telescope() {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const baseFov = useRef(cam.fov);
  const zoom = useRef(0);
  const reduced = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const tubeQuat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(UP, TELESCOPE_AIM), []);
  const legs = useMemo(
    () =>
      [0, 1, 2].map((i) => {
        const a = Math.PI + i * ((Math.PI * 2) / 3);
        const foot = new THREE.Vector3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
        const top = new THREE.Vector3(Math.cos(a) * 0.06, 1.3, Math.sin(a) * 0.06);
        const dir = top.clone().sub(foot);
        return {
          p: foot.clone().add(top).multiplyScalar(0.5),
          q: new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()),
          len: dir.length(),
        };
      }),
    [],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const st = useMuseum.getState();
      const t = useTelescope.getState();
      if (!st.started || st.modal || st.pingu || st.paused || st.chatOpen) return;
      if (t.active) {
        e.preventDefault();
        exitTelescope();
      } else if (t.near && !st.hover) {
        e.preventDefault();
        enterTelescope();
      }
    };
    // Échap libère la souris : on quitte la lunette (le menu pause s'ouvre comme partout)
    const onLock = () => {
      if (!document.pointerLockElement) exitTelescope();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerlockchange", onLock);
    const fov0 = baseFov.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerlockchange", onLock);
      useTelescope.setState({ active: false, near: false });
      cam.fov = fov0;
      cam.updateProjectionMatrix();
      player.lookScale = 1;
    };
  }, [cam]);

  useFrame((_, dt) => {
    const st = useMuseum.getState();
    const t = useTelescope.getState();
    // Devant l'oculaire et tourné vers le télescope ?
    const dist = Math.hypot(player.x - VIEW_SPOT.x, player.z - VIEW_SPOT.z);
    const tx = TELESCOPE_POS.x - player.x;
    const tz = TELESCOPE_POS.z - player.z;
    const facing = (-Math.sin(player.yaw) * tx - Math.cos(player.yaw) * tz) / (Math.hypot(tx, tz) || 1);
    t.setNear(st.started && dist < 1.4 && (facing > 0.3 || t.active));
    if (t.active && (st.modal || st.pingu || Math.hypot(player.x - telescopeAnchor.x, player.z - telescopeAnchor.z) > 0.45)) exitTelescope();

    const want = useTelescope.getState().active ? 1 : 0;
    zoom.current = reduced ? want : THREE.MathUtils.damp(zoom.current, want, 7, dt);
    if (Math.abs(zoom.current - want) < 0.002) zoom.current = want;
    const fov = THREE.MathUtils.lerp(baseFov.current, TELESCOPE_FOV, zoom.current);
    if (Math.abs(cam.fov - fov) > 1e-4) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    player.lookScale = fov / baseFov.current;
  });

  return (
    <>
      <group position={[TELESCOPE_POS.x, 0, TELESCOPE_POS.z]}>
        {legs.map((l, i) => (
          <mesh key={i} position={l.p} quaternion={l.q}>
            <cylinderGeometry args={[0.022, 0.03, l.len, 8]} />
            <meshStandardMaterial color="#2c2c30" metalness={0.4} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 1.38, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.16, 16]} />
          <meshStandardMaterial color="#232326" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Tube optique, orienté vers la zone visée ; objectif en haut, oculaire en bas */}
        <group position={[0, 1.5, 0]} quaternion={tubeQuat}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.125, 0.09, 1.3, 32]} />
            <meshStandardMaterial color="#b8893a" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.84, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.14, 32, 1, true]} />
            <meshStandardMaterial color="#1b1b1f" metalness={0.3} roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.01, 32]} />
            <meshStandardMaterial color="#1d3a66" metalness={0.9} roughness={0.05} />
          </mesh>
          <mesh position={[0.15, 0.2, 0]}>
            <cylinderGeometry args={[0.025, 0.02, 0.38, 12]} />
            <meshStandardMaterial color="#2c2c30" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.16, 16]} />
            <meshStandardMaterial color="#232326" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.7, 0]}>
            <cylinderGeometry args={[0.03, 0.026, 0.1, 16]} />
            <meshStandardMaterial color="#0f0f12" roughness={0.6} />
          </mesh>
        </group>
      </group>
      <DeepSky zoom={zoom} />
    </>
  );
}

function useImage(url: string, label: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    loadTextureWithFallback(url, label, (t) => alive && setTex(t));
    return () => {
      alive = false;
    };
  }, [url, label]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex;
}

/** Panneau des crédits : le seul endroit du musée (avec le menu Échap) où ils apparaissent */
function CreditsBoard() {
  const text = useMemo(
    () =>
      panelTexture({
        w: 1024,
        h: 1100,
        bg: "#14110d",
        fg: "#f3ece0",
        accent: "#f5c542",
        title: "Crédits",
        subtitle: `${CREDITS.name} · ${CREDITS.event}`,
        lines: [
          `## Équipe ${CREDITS.team}`,
          CREDITS.members.join(" · "),
          "",
          "## Établissement",
          CREDITS.university,
          `${CREDITS.faculty}`,
          CREDITS.school,
          "",
          "## Défis relevés",
          ...CREDITS.challenges.map((c) => `· ${c}`),
          "",
          "E — fiche complète des crédits",
        ],
        titleSize: 80,
        lineSize: 32,
      }),
    [],
  );
  useEffect(() => () => text.dispose(), [text]);
  const logo = useImage(CREDITS.logo.onDark, CREDITS.name);
  const logos = [useImage(CREDITS.logos[0].src, CREDITS.logos[0].alt), useImage(CREDITS.logos[1].src, CREDITS.logos[1].alt), useImage(CREDITS.logos[2].src, CREDITS.logos[2].alt)];
  const data = useMemo(() => ({ kind: "credits" as const, label: "Lire les crédits" }), []);
  return (
    <group position={[-8.5, 0, -10.5]} rotation={[0, 0.55, 0]}>
      <Interactive data={data}>
        {/* Pieds */}
        {[-1.55, 1.55].map((x) => (
          <mesh key={x} position={[x, 1.2, -0.05]}>
            <boxGeometry args={[0.1, 2.4, 0.1]} />
            <meshStandardMaterial color="#2a211a" roughness={0.8} />
          </mesh>
        ))}
        {/* Panneau */}
        <mesh position={[0, 2.05, -0.09]}>
          <boxGeometry args={[3.4, 3.1, 0.06]} />
          <meshStandardMaterial color="#2a211a" roughness={0.8} />
        </mesh>
        <mesh position={[-0.55, 2.2, -0.055]}>
          <planeGeometry args={[2.2, 2.36]} />
          <meshStandardMaterial map={text} emissive="#ffffff" emissiveMap={text} emissiveIntensity={0.55} roughness={0.9} />
        </mesh>
        {logo && (
          <mesh position={[1.12, 2.65, -0.054]}>
            <planeGeometry args={[1.0, 1.18]} />
            <meshBasicMaterial map={logo} transparent toneMapped={false} />
          </mesh>
        )}
        {logos.map((t, i) =>
          t ? (
            <mesh key={i} position={[1.12, 1.82 - i * 0.36, -0.054]}>
              <planeGeometry args={([[0.95, 0.31], [0.6, 0.34], [0.32, 0.32]] as const)[i]} />
              <meshBasicMaterial map={t} toneMapped={false} />
            </mesh>
          ) : null,
        )}
      </Interactive>
      <pointLight position={[0, 3.4, 1.2]} intensity={4} distance={6} color="#ffd98a" />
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
      <CreditsBoard />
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
