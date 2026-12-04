"use client";
/**
 * Contrôleur à la première personne :
 *  - PointerLock + souris (ou « glisser pour regarder » si le verrouillage est indisponible)
 *  - ZQSD / WASD (touches physiques, donc AZERTY et QWERTY), flèches (avancer / tourner), Maj pour courir
 *  - Espace pour sauter (gravité, pas de double saut ; les collisions restent celles du plan XZ)
 *  - collisions strictes cercle/boîtes, portes d'ascenseur fermées pendant les trajets
 *  - visée (raycast) des objets interactifs, touche E / clic
 *  - déclenchement de l'ascenseur et détection de la salle secrète
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { FloorId } from "@/lib/floors";
import { ELEVATOR } from "@/lib/layout";
import { useMuseum, type Hover } from "@/store/museum";
import { interact, isRiding, openModal, rideElevator } from "@/lib/client/actions";
import { isPointerLocked, lockPointer, pointerLockSupported } from "@/lib/client/pointer";
import { interactables } from "./common";
import { buildColliders, DOOR_BOX, inBox, resolveCollisions } from "./world";
import { EYE_HEIGHT, PLAYER_RADIUS, player, virtualInput } from "./player-state";

const WALK = 3.4;
const RUN = 5.8;
const TURN_SPEED = 1.9;
const MOUSE_SENS = 0.0022;
const DRAG_SENS = 0.0045;
const PITCH_LIMIT = 1.35;
const REACH = 4.6;
const ELEVATOR_DWELL = 0.45;
const SECRET_ROOM_Z = -26.2;
/** Saut : impulsion verticale et gravité (≈ 0,6 m de hauteur, 0,6 s en l'air) */
const JUMP_SPEED = 4.2;
const GRAVITY = 14;

const MOVE_CODES = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"]);

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

function findInteract(obj: THREE.Object3D | null): Hover | null {
  let o: THREE.Object3D | null = obj;
  while (o) {
    if (o.userData.interact) return o.userData.interact as Hover;
    o = o.parent;
  }
  return null;
}

export function Player() {
  const { camera, gl, pointer } = useThree();
  const keys = useRef(new Set<string>());
  const vel = useRef({ x: 0, z: 0 });
  const bob = useRef(0);
  const dwell = useRef(0);
  const frame = useRef(0);
  const raycaster = useMemo(() => {
    const r = new THREE.Raycaster();
    r.far = REACH;
    return r;
  }, []);
  const reducedMotion = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  // Écran tactile : on vise toujours le centre de l'écran (réticule)
  const coarse = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches, []);
  const center = useMemo(() => new THREE.Vector2(0, 0), []);

  const floor = useMuseum((s) => s.floor);
  const secretOpen = useMuseum((s) => s.secretOpen);
  const colliders = useMemo(() => {
    const open = buildColliders(floor, secretOpen);
    return { open, closed: [...open, DOOR_BOX] };
  }, [floor, secretOpen]);

  // ── Téléportations (arrivée à un étage, MCP, reset) ──
  useEffect(() => {
    const apply = (t: { x: number; z: number; yaw: number } | null) => {
      if (!t) return;
      player.x = t.x;
      player.z = t.z;
      player.yaw = t.yaw;
      player.pitch = Math.max(-0.5, Math.min(0.5, player.pitch));
      player.y = 0;
      player.vy = 0;
      vel.current = { x: 0, z: 0 };
      dwell.current = 0;
    };
    apply(useMuseum.getState().teleport);
    return useMuseum.subscribe((s, prev) => {
      if (s.teleport && s.teleport !== prev.teleport) apply(s.teleport);
    });
  }, []);

  // ── Clavier ──
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const st = useMuseum.getState();
      const active = st.started && !st.modal && !st.pingu && !st.chatOpen;
      if (!active) return;
      if (MOVE_CODES.has(e.code)) {
        keys.current.add(e.code);
        if (e.code.startsWith("Arrow")) e.preventDefault();
        st.touch();
      } else if (e.code === "Space") {
        e.preventDefault();
        // Un bouton resté focalisé ne doit pas être « cliqué » par la barre d'espace
        const focused = document.activeElement as HTMLElement | null;
        if (focused && focused !== document.body && focused.tagName !== "CANVAS") focused.blur();
        if (!e.repeat && player.y <= 0.001 && player.vy <= 0) {
          player.vy = JUMP_SPEED;
          st.touch();
        }
      } else if (e.code === "KeyE" || e.code === "Enter") {
        if (st.hover && !e.repeat) {
          e.preventDefault();
          interact(st.hover);
        }
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  // Une modale ou le mode Pingu vident les touches enfoncées
  useEffect(
    () =>
      useMuseum.subscribe((s, prev) => {
        if ((s.modal && !prev.modal) || (s.pingu && !prev.pingu)) keys.current.clear();
      }),
    [],
  );

  // ── Souris : verrouillage, regard, clic ──
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.style.touchAction = "none";
    let downAt: { x: number; y: number; t: number } | null = null;
    let dragging = false;

    const onLockChange = () => {
      const locked = isPointerLocked(canvas);
      const st = useMuseum.getState();
      st.setLocked(locked);
      if (locked) st.setPaused(false);
      else if (st.started && !st.modal && !st.pingu && !st.chatOpen) st.setPaused(true);
    };
    const onMove = (e: MouseEvent) => {
      const st = useMuseum.getState();
      if (!st.started || st.modal || st.pingu) return;
      let sens = 0;
      if (isPointerLocked(canvas)) sens = MOUSE_SENS;
      else if (dragging && e.target === canvas) sens = DRAG_SENS;
      if (!sens) return;
      sens *= player.lookScale;
      player.yaw -= e.movementX * sens;
      player.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, player.pitch - e.movementY * sens));
      st.touch();
    };
    const onDown = (e: PointerEvent) => {
      downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
      dragging = !isPointerLocked(canvas);
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      const st = useMuseum.getState();
      if (!downAt || !st.started || st.modal || st.pingu) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      const quick = performance.now() - downAt.t < 450;
      downAt = null;
      if (moved > 6 || !quick) return;
      if (isPointerLocked(canvas)) {
        interact(st.hover);
      } else if (st.hover) {
        interact(st.hover);
      } else if (pointerLockSupported()) {
        lockPointer(canvas);
      } else {
        st.setPaused(false);
      }
    };
    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("mousemove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      document.removeEventListener("pointerlockchange", onLockChange);
      document.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [gl]);

  useEffect(() => {
    camera.rotation.order = "YXZ";
  }, [camera]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = useMuseum.getState();
    const active = st.started && !st.modal && !st.pingu && !st.paused && !st.chatOpen;
    const k = keys.current;

    // ── Déplacement ──
    let f = 0;
    let s = 0;
    let turn = 0;
    if (active) {
      if (k.has("KeyW") || k.has("ArrowUp")) f += 1;
      if (k.has("KeyS") || k.has("ArrowDown")) f -= 1;
      if (k.has("KeyA")) s -= 1;
      if (k.has("KeyD")) s += 1;
      if (k.has("ArrowLeft")) turn += 1;
      if (k.has("ArrowRight")) turn -= 1;
      f += virtualInput.forward;
      s += virtualInput.strafe;
      turn += virtualInput.turn;
    }
    player.yaw += turn * TURN_SPEED * dt;
    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    let vx = -sin * f + cos * s;
    let vz = -cos * f - sin * s;
    const len = Math.hypot(vx, vz);
    if (len > 1) {
      vx /= len;
      vz /= len;
    }
    const speed = k.has("ShiftLeft") || k.has("ShiftRight") ? RUN : WALK;
    const damp = 1 - Math.exp(-12 * dt);
    vel.current.x += (vx * speed - vel.current.x) * damp;
    vel.current.z += (vz * speed - vel.current.z) * damp;

    const pos = { x: player.x + vel.current.x * dt, z: player.z + vel.current.z * dt };
    const doorsShut = st.elevator.phase === "closing" || st.elevator.phase === "moving";
    resolveCollisions(pos, PLAYER_RADIUS, doorsShut ? colliders.closed : colliders.open);
    player.speed = Math.hypot(pos.x - player.x, pos.z - player.z) / Math.max(dt, 1e-4);
    player.x = pos.x;
    player.z = pos.z;

    // ── Saut (vertical uniquement) ──
    if (player.y > 0 || player.vy > 0) {
      player.vy -= GRAVITY * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
      }
    }
    const grounded = player.y === 0;

    // ── Caméra ──
    if (!reducedMotion && grounded) bob.current += dt * player.speed * 2.1;
    const bobY = reducedMotion || !grounded ? 0 : Math.sin(bob.current) * 0.035 * Math.min(1, player.speed / WALK);
    camera.position.set(player.x, EYE_HEIGHT + player.y + bobY, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");

    // ── Visée des objets interactifs (une image sur deux) ──
    frame.current++;
    if (frame.current % 2 === 0) {
      let h: Hover | null = null;
      if (st.started && !st.modal && !st.pingu) {
        raycaster.setFromCamera(st.locked || coarse ? center : pointer, camera);
        const hits = raycaster.intersectObjects([...interactables], true);
        h = hits.length ? findInteract(hits[0].object) : null;
      }
      st.setHover(h);
    }

    // ── Ascenseur ──
    const inside = inBox(player.x, player.z, ELEVATOR.inside);
    if (!inside) {
      dwell.current = 0;
      if (!st.elevatorArmed && st.elevator.phase === "idle") st.setElevatorArmed(true);
    } else if (active && st.elevatorArmed && st.elevator.phase === "idle" && !isRiding()) {
      // Temps réel (et non dt) : robuste même si le navigateur ralentit le rendu
      if (!dwell.current) dwell.current = performance.now();
      if (performance.now() - dwell.current >= ELEVATOR_DWELL * 1000) {
        dwell.current = 0;
        st.setElevatorArmed(false);
        if (st.rooftopReached) openModal({ kind: "elevator" });
        else if (st.floor < 5) rideElevator((st.floor + 1) as FloorId);
      }
    }

    // ── Salle des Dérives (étage 3) ──
    const inRoom = st.floor === 3 && player.z < SECRET_ROOM_Z;
    if (inRoom !== st.inSecretRoom) {
      st.setInSecretRoom(inRoom);
      if (inRoom && !st.secretFound) st.markSecretFound();
    }
  });

  return null;
}
