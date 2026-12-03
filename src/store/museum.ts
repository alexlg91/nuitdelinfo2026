"use client";
/**
 * État global du musée (zustand). Source de vérité côté client ;
 * synchronisé avec /api/visitor par useServerSync.
 */
import { create } from "zustand";
import type { FloorId } from "@/lib/floors";
import { ELEVATOR } from "@/lib/layout";

export type ModalState =
  | { kind: "plaque"; id: string }
  | { kind: "casino" }
  | { kind: "elevator" }
  | { kind: "credits" }
  | { kind: "controls" }
  | null;

export type InteractKind = "plaque" | "casino" | "arcade" | "secret" | "credits" | "controls";

export interface Hover {
  kind: InteractKind;
  id?: string;
  label: string;
}

export type ElevatorPhase = "idle" | "closing" | "moving" | "opening";

export type MascotTone = "info" | "joke" | "idle" | "event" | "mcp" | "answer";

export interface MascotMessage {
  id: number;
  text: string;
  tone: MascotTone;
  /** Message prioritaire : affiché même si la fréquence est à 0 */
  force?: boolean;
}

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "success" | "warn" | "ai";
}

export interface ServerVisitorState {
  id: string;
  currentFloor: number;
  maxFloor: number;
  tokens: number;
  viewed: string[];
  unlocked: string[];
  hintLevel: number;
  rewards: string[];
  rooftopReached: boolean;
  secretFound: boolean;
}

export interface TeleportRequest {
  x: number;
  z: number;
  yaw: number;
  nonce: number;
}

/** Téléportation demandée par un agent IA (MCP), en attente de l'accord du visiteur */
export interface PendingTeleport {
  floor: FloorId;
  exhibitId?: string;
  reason?: string;
  at: number;
}

interface MuseumState {
  visitorId: string;
  started: boolean;
  serverOnline: boolean;
  floor: FloorId;
  maxFloor: number;
  tokens: number;
  viewed: string[];
  unlocked: string[];
  hintLevel: number;
  rewards: string[];
  rooftopReached: boolean;
  secretFound: boolean;
  secretOpen: boolean;
  inSecretRoom: boolean;
  modal: ModalState;
  pingu: boolean;
  locked: boolean;
  /** Menu pause affiché (perte du verrouillage du pointeur via Échap) */
  paused: boolean;
  /** Panneau de discussion avec Chrono ouvert (souris libérée sans menu pause) */
  chatOpen: boolean;
  hover: Hover | null;
  elevator: { phase: ElevatorPhase; target: FloorId; since: number };
  /** L'ascenseur ne se déclenche qu'après que le joueur soit sorti de la cabine */
  elevatorArmed: boolean;
  teleport: TeleportRequest | null;
  pendingTeleport: PendingTeleport | null;
  /** Compteur de transitions (fondu au noir) */
  transition: number;
  mascotQueue: MascotMessage[];
  toasts: Toast[];
  lastActivity: number;

  hydrate: (s: ServerVisitorState) => void;
  setStarted: (v: boolean) => void;
  setServerOnline: (v: boolean) => void;
  setModal: (m: ModalState) => void;
  setPingu: (v: boolean) => void;
  setLocked: (v: boolean) => void;
  setPaused: (v: boolean) => void;
  setChatOpen: (v: boolean) => void;
  setHover: (h: Hover | null) => void;
  setTokens: (n: number) => void;
  setElevator: (phase: ElevatorPhase, target?: FloorId) => void;
  setElevatorArmed: (v: boolean) => void;
  /** Change d'étage immédiatement (téléportation / reset / ascenseur) */
  arriveAt: (floor: FloorId, spawn?: { x: number; z: number; yaw: number }) => void;
  requestTeleport: (x: number, z: number, yaw: number) => void;
  setPendingTeleport: (p: PendingTeleport | null) => void;
  setSecretOpen: (v: boolean) => void;
  setInSecretRoom: (v: boolean) => void;
  markSecretFound: () => void;
  addViewed: (id: string) => void;
  applyServer: (s: Partial<ServerVisitorState>) => void;
  say: (text: string, tone?: MascotTone, force?: boolean) => void;
  shiftMascot: () => void;
  toast: (text: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
  touch: () => void;
  resetLocal: () => void;
}

let seq = 1;

function initVisitorId(): string {
  if (typeof window === "undefined") return "ssr-placeholder";
  const key = "musee-visitor-id";
  let id = window.localStorage.getItem(key);
  if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
    id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

export const LOBBY_SPAWN = { x: 0, z: 16, yaw: 0 };

export const useMuseum = create<MuseumState>((set, get) => ({
  visitorId: initVisitorId(),
  started: false,
  serverOnline: true,
  floor: 0,
  maxFloor: 0,
  tokens: 5,
  viewed: [],
  unlocked: [],
  hintLevel: 0,
  rewards: [],
  rooftopReached: false,
  secretFound: false,
  secretOpen: false,
  inSecretRoom: false,
  modal: null,
  pingu: false,
  locked: false,
  paused: false,
  chatOpen: false,
  hover: null,
  elevator: { phase: "idle", target: 0, since: 0 },
  elevatorArmed: true,
  teleport: null,
  pendingTeleport: null,
  transition: 0,
  mascotQueue: [],
  toasts: [],
  lastActivity: Date.now(),

  hydrate: (s) =>
    set({
      floor: (Math.min(5, Math.max(0, s.currentFloor)) as FloorId) ?? 0,
      maxFloor: s.maxFloor,
      tokens: s.tokens,
      viewed: s.viewed,
      unlocked: s.unlocked,
      hintLevel: s.hintLevel,
      rewards: s.rewards,
      rooftopReached: s.rooftopReached,
      secretFound: s.secretFound,
    }),
  setStarted: (v) => set({ started: v }),
  setServerOnline: (v) => set({ serverOnline: v }),
  setModal: (m) => set({ modal: m, hover: m ? null : get().hover }),
  setPingu: (v) => set({ pingu: v }),
  setLocked: (v) => set({ locked: v }),
  setPaused: (v) => set({ paused: v }),
  setChatOpen: (v) => set({ chatOpen: v }),
  setHover: (h) => {
    const cur = get().hover;
    if (cur?.kind === h?.kind && cur?.id === h?.id) return;
    set({ hover: h });
  },
  setTokens: (n) => set({ tokens: n }),
  setElevator: (phase, target) =>
    set((st) => ({ elevator: { phase, target: target ?? st.elevator.target, since: performance.now() } })),
  setElevatorArmed: (v) => set({ elevatorArmed: v }),
  arriveAt: (floor, spawn) => {
    const sp = spawn ?? (floor === 0 ? LOBBY_SPAWN : { x: ELEVATOR.spawn.x, z: ELEVATOR.spawn.z, yaw: ELEVATOR.spawn.yaw });
    set((st) => ({
      floor,
      maxFloor: Math.max(st.maxFloor, floor),
      rooftopReached: st.rooftopReached || floor === 5,
      secretOpen: false,
      inSecretRoom: false,
      hover: null,
      teleport: { ...sp, nonce: seq++ },
      transition: st.transition + 1,
      elevatorArmed: !spawn ? false : st.elevatorArmed,
    }));
  },
  requestTeleport: (x, z, yaw) => set({ teleport: { x, z, yaw, nonce: seq++ } }),
  setPendingTeleport: (p) => set({ pendingTeleport: p }),
  setSecretOpen: (v) => set({ secretOpen: v }),
  setInSecretRoom: (v) => set({ inSecretRoom: v }),
  markSecretFound: () => set({ secretFound: true }),
  addViewed: (id) => set((st) => (st.viewed.includes(id) ? st : { viewed: [...st.viewed, id] })),
  applyServer: (s) =>
    set((st) => ({
      tokens: s.tokens ?? st.tokens,
      viewed: s.viewed ?? st.viewed,
      unlocked: s.unlocked ?? st.unlocked,
      hintLevel: s.hintLevel ?? st.hintLevel,
      rewards: s.rewards ?? st.rewards,
    })),
  say: (text, tone = "info", force = false) =>
    set((st) => ({ mascotQueue: [...st.mascotQueue.slice(-4), { id: seq++, text, tone, force }] })),
  shiftMascot: () => set((st) => ({ mascotQueue: st.mascotQueue.slice(1) })),
  toast: (text, tone = "info") => {
    const id = seq++;
    set((st) => ({ toasts: [...st.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => get().dismissToast(id), 5200);
  },
  dismissToast: (id) => set((st) => ({ toasts: st.toasts.filter((t) => t.id !== id) })),
  touch: () => set({ lastActivity: Date.now() }),
  resetLocal: () =>
    set({
      floor: 0,
      maxFloor: 0,
      tokens: 5,
      viewed: [],
      unlocked: [],
      hintLevel: 0,
      rewards: [],
      rooftopReached: false,
      secretFound: false,
      secretOpen: false,
      inSecretRoom: false,
      modal: null,
      pingu: false,
      paused: false,
      hover: null,
      elevator: { phase: "idle", target: 0, since: 0 },
      elevatorArmed: true,
      teleport: { ...LOBBY_SPAWN, nonce: seq++ },
      pendingTeleport: null,
      transition: get().transition + 1,
      mascotQueue: [],
    }),
}));
