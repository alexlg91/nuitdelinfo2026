"use client";
/**
 * Synchronisation client ⇄ serveur et effets d'étage :
 *  - reprise de la visite (GET /api/visitor) et sauvegarde de l'étage (POST /api/visitor)
 *  - file de commandes MCP (GET /api/visitor/commands, toutes les 2 s)
 *  - ambiance sonore, salutations de la mascotte, remerciements du Rooftop
 */
import { useEffect } from "react";
import { FLOORS, isFloorId, type FloorId } from "@/lib/floors";
import { getExhibit } from "@/lib/exhibits";
import { greetingFor, ROOFTOP_THANKS, SECRET_UNLOCKED } from "@/lib/mascot-brain";
import { apiGet, apiPost } from "@/lib/client/api";
import { ambient } from "@/lib/client/audio";
import { useMuseum, type ServerVisitorState } from "@/store/museum";

type Command =
  | { id: number; type: "teleport"; floor: number; exhibitId?: string; reason?: string }
  | { id: number; type: "mascot"; message: string; mood?: string };

const MOOD_EMOJI: Record<string, string> = { joyeux: "😄", taquin: "😏", sage: "🦉", alerte: "🚨" };

function handleCommand(c: Command) {
  const st = useMuseum.getState();
  if (c.type === "mascot") {
    st.say(`${MOOD_EMOJI[c.mood ?? "joyeux"] ?? "📡"} ${c.message}`, "mcp", true);
    st.toast("Message transmis à Chrono par un agent IA (MCP)", "ai");
    return;
  }
  if (c.type === "teleport" && isFloorId(c.floor)) {
    st.setPendingTeleport({ floor: c.floor, exhibitId: c.exhibitId, reason: c.reason, at: Date.now() });
    const ex = c.exhibitId ? getExhibit(c.exhibitId) : undefined;
    st.say(`Un agent IA propose de t'emmener ${ex ? `devant « ${ex.title} »` : `au niveau « ${FLOORS[c.floor].name} »`}. À toi de valider !`, "mcp", true);
  }
}

export function useMuseumSync() {
  // ── Reprise de la visite + sauvegarde des changements d'étage ──
  useEffect(() => {
    const id = useMuseum.getState().visitorId;
    let cancelled = false;

    apiGet<ServerVisitorState>(`/api/visitor?id=${encodeURIComponent(id)}`)
      .then((s) => {
        if (cancelled) return;
        const st = useMuseum.getState();
        st.hydrate(s);
        st.setServerOnline(true);
        const floor = (isFloorId(s.currentFloor) ? s.currentFloor : 0) as FloorId;
        if (floor !== 0) st.arriveAt(floor);
      })
      .catch(() => {
        if (cancelled) return;
        useMuseum.getState().setServerOnline(false);
        useMuseum.getState().toast("Serveur injoignable : la visite continue en mode hors ligne.", "warn");
      });

    const unsub = useMuseum.subscribe((s, prev) => {
      if (s.floor === prev.floor && s.secretFound === prev.secretFound && s.rooftopReached === prev.rooftopReached) return;
      apiPost<ServerVisitorState>("/api/visitor", {
        id,
        currentFloor: s.floor,
        rooftopReached: s.rooftopReached,
        secretFound: s.secretFound,
      })
        .then((state) => {
          useMuseum.getState().applyServer(state);
          useMuseum.getState().setServerOnline(true);
        })
        .catch(() => useMuseum.getState().setServerOnline(false));
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  // ── Commandes MCP (polling léger, suspendu quand l'onglet est caché) ──
  useEffect(() => {
    const id = useMuseum.getState().visitorId;
    let timer = 0;
    let stopped = false;
    let failures = 0;
    const poll = async () => {
      if (stopped) return;
      if (document.visibilityState === "visible") {
        try {
          const { commands } = await apiGet<{ commands: Command[] }>(`/api/visitor/commands?id=${encodeURIComponent(id)}`);
          commands.forEach(handleCommand);
          if (failures > 0) useMuseum.getState().setServerOnline(true);
          failures = 0;
        } catch {
          failures++;
          if (failures === 2) useMuseum.getState().setServerOnline(false);
        }
      }
      timer = window.setTimeout(poll, Math.min(15000, 2000 * (1 + failures)));
    };
    timer = window.setTimeout(poll, 1500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  // ── Effets d'étage : ambiance, mascotte, Rooftop, salle secrète ──
  useEffect(() => {
    return useMuseum.subscribe((s, prev) => {
      if (s.started && !prev.started) {
        ambient.setMood(String(s.floor));
        s.say(greetingFor(s.floor, s), "info", true);
        return;
      }
      if (!s.started) {
        if (s.floor !== prev.floor) ambient.setMood(String(s.floor));
        return;
      }
      if (s.floor !== prev.floor) {
        // Les répliques spontanées de l'étage précédent n'ont plus de sens ici
        useMuseum.setState((st) => ({ mascotQueue: st.mascotQueue.filter((m) => m.force) }));
        ambient.setMood(String(s.floor));
        const info = FLOORS[s.floor];
        s.toast(`${info.name} — ${info.era}`, "info");
        // Progression *avant* l'arrivée : distingue la découverte du toit d'un simple retour
        s.say(greetingFor(s.floor, { rooftopReached: prev.rooftopReached, secretFound: s.secretFound }), "info", true);
        if (s.floor === 5 && !prev.rooftopReached) {
          // Fin de la visite : remerciements puis annonce de la salle déverrouillée (étage 3)
          window.setTimeout(() => {
            const st = useMuseum.getState();
            st.say(ROOFTOP_THANKS, "event", true);
            ambient.win();
            if (!st.secretFound) {
              st.say(SECRET_UNLOCKED, "event", true);
              st.toast("🔓 Une salle s'est déverrouillée à l'étage 3", "success");
            }
          }, 6500);
        }
      }
      if (s.inSecretRoom !== prev.inSecretRoom) {
        ambient.setMood(s.inSecretRoom ? "secret" : String(s.floor));
        if (s.inSecretRoom) s.say("Chut… La Salle des Dérives. Les Unes que le musée préfère oublier. Toute réussite a son revers.", "event", true);
      }
      if (s.secretFound && !prev.secretFound && s.inSecretRoom) {
        s.toast("Easter egg découvert : la Salle des Dérives !", "success");
        ambient.win();
      }
    });
  }, []);
}
