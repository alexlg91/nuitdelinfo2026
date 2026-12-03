"use client";
/** Pancarte en plein écran : texte complet de l'œuvre, +2 Jetons de Chronos à la première lecture. */
import { useEffect, useRef, useState } from "react";
import { getExhibit, exhibitsOnFloor } from "@/lib/exhibits";
import { FLOORS } from "@/lib/floors";
import { apiPost } from "@/lib/client/api";
import { ambient } from "@/lib/client/audio";
import { useMuseum, type ServerVisitorState } from "@/store/museum";
import { Modal } from "../Modal";

export function PlaqueModal({ id, onClose }: { id: string; onClose: () => void }) {
  const ex = getExhibit(id);
  const visitorId = useMuseum((s) => s.visitorId);
  const unlocked = useMuseum((s) => s.unlocked.includes(id));
  const [granted, setGranted] = useState<number | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    // Garde : le mode strict de React rejoue les effets en développement
    if (!ex || sent.current) return;
    sent.current = true;
    const st = useMuseum.getState();
    const firstTime = !st.viewed.includes(ex.id);
    st.addViewed(ex.id);
    apiPost<{ state: ServerVisitorState; granted: number }>("/api/visitor/view", { id: visitorId, exhibitId: ex.id })
      .then(({ state, granted }) => {
        useMuseum.getState().applyServer(state);
        setGranted(granted);
        if (granted > 0) {
          ambient.coin();
          useMuseum.getState().toast(`+${granted} Jetons de Chronos pour la lecture de « ${ex.title} »`, "success");
        }
      })
      .catch(() => {
        if (firstTime) useMuseum.getState().toast("Hors ligne : les jetons seront crédités au retour du serveur.", "warn");
      });
  }, [ex, visitorId]);

  if (!ex) return null;
  const list = exhibitsOnFloor(ex.floor);
  const idx = list.findIndex((e) => e.id === ex.id);
  const floor = FLOORS[ex.floor];

  return (
    <Modal
      size="lg"
      kicker={`${floor.name} · ${floor.era} · Œuvre ${idx + 1}/${list.length}`}
      title={
        <span>
          <span className="accent-text font-serif">{ex.year}</span> — {ex.title}
        </span>
      }
      onClose={onClose}
      footer={
        <>
          {granted !== null && (
            <span className="mr-auto text-sm text-white/70">{granted > 0 ? `+${granted} Jetons de Chronos gagnés` : "Déjà lue : pas de nouveaux jetons"}</span>
          )}
          <button className="btn btn-accent" onClick={onClose} data-autofocus>
            Retour à la visite
          </button>
        </>
      }
    >
      <article className="font-serif text-[1.05rem] leading-relaxed text-white/90">
        <p className="text-lg font-semibold text-white not-italic">{ex.short}</p>
        {ex.speculative && (
          <p className="mt-3 inline-block rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 font-sans text-xs font-bold tracking-wider text-violet-200 uppercase">
            Anticipation — scénario imaginé par le musée
          </p>
        )}
        {ex.description.map((p, i) => (
          <p key={i} className="mt-4">
            {p}
          </p>
        ))}
        <p className="mt-5 border-l-2 border-[var(--accent)] pl-3 font-sans text-sm text-white/65">
          <strong className="text-white/85">Scénographie :</strong> {ex.support}
        </p>
        <section className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4 font-sans">
          <h3 className="text-sm font-bold tracking-wider uppercase">{unlocked ? "✨ Anecdote rare débloquée" : "🔒 Anecdote rare"}</h3>
          <p className="mt-2 text-sm text-white/80">
            {unlocked ? ex.anecdote : "Gagnez un pari à la Machine à Proba Chronologique pour débloquer les anecdotes cachées du musée."}
          </p>
        </section>
      </article>
    </Modal>
  );
}
