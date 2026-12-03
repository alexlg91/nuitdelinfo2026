"use client";
/** Crédits du projet (également affichés sur le panneau 3D du hall). */
import { useState } from "react";
import { CREDITS } from "@/lib/credits";
import { Modal } from "../Modal";

function Logo({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <div className="grid h-20 place-items-center rounded-xl border border-white/15 bg-white/5 px-3 text-center text-xs font-semibold text-white/75" role="img" aria-label={alt}>
        {alt}
      </div>
    );
  return (
    <div className="grid h-20 place-items-center rounded-xl bg-white p-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- logos statiques avec repli texte */}
      <img src={src} alt={alt} className="max-h-full max-w-full object-contain" onError={() => setFailed(true)} />
    </div>
  );
}

export function CreditsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal size="lg" kicker={CREDITS.event} title={CREDITS.project} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CREDITS.logos.map((l) => (
          <Logo key={l.src} {...l} />
        ))}
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <section>
          <h3 className="accent-text text-xs font-bold tracking-[0.2em] uppercase">Équipe {CREDITS.team}</h3>
          <ul className="mt-2 space-y-1 text-lg font-semibold">
            {CREDITS.members.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="accent-text text-xs font-bold tracking-[0.2em] uppercase">Établissement</h3>
          <p className="mt-2 font-semibold">{CREDITS.university}</p>
          <p className="text-white/75">{CREDITS.faculty}</p>
          <p className="text-white/75">{CREDITS.school}</p>
        </section>
        <section className="sm:col-span-2">
          <h3 className="accent-text text-xs font-bold tracking-[0.2em] uppercase">Défis relevés</h3>
          <ul className="mt-2 grid gap-1 text-sm text-white/80 sm:grid-cols-2">
            {CREDITS.challenges.map((c, i) => (
              <li key={c}>
                <span className="text-white/45">Défi {i + 1} ·</span> {c}
              </li>
            ))}
          </ul>
        </section>
        <section className="text-sm text-white/60 sm:col-span-2">
          Réalisé avec Next.js, React Three Fiber, Prisma/SQLite, Web Audio et le Model Context Protocol. Tous les objets 3D, textures,
          musiques et la mascotte sont générés par le code — aucun asset externe hormis les logos des organisateurs.
        </section>
      </div>
    </Modal>
  );
}
