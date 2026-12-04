"use client";
/**
 * Crédits du projet (menu Échap et panneau du toit, nulle part ailleurs).
 *
 * Correctif des logos : l'ancienne liste pointait vers /logos/uclille.png, fichier jamais
 * fourni (404 → case de repli texte) ; et chaque <img> était un élément de grille dont la
 * hauteur de ligne est « auto » : son `max-height: 100%` ne se résolvait donc pas et le
 * logo carré de la Nuit de l'Info débordait de sa case sur le texte. Les logos ont désormais
 * une hauteur fixe dans un conteneur flex, avec object-fit: contain.
 */
import { useState } from "react";
import { ASSET_CREDITS, CREDITS } from "@/lib/credits";
import { Modal } from "../Modal";

function Logo({ src, alt, bg }: { src: string; alt: string; bg: string }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <div className="flex h-20 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 text-center text-xs font-semibold text-white/75" role="img" aria-label={alt}>
        {alt}
      </div>
    );
  return (
    <div className="flex h-20 items-center justify-center overflow-hidden rounded-xl p-1.5" style={{ background: bg }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- logos statiques avec repli texte */}
      <img src={src} alt={alt} className="block h-full w-full object-contain" onError={() => setFailed(true)} />
    </div>
  );
}

export function CreditsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal size="lg" kicker={CREDITS.event} title={CREDITS.project} onClose={onClose}>
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src={CREDITS.logo.onDark} alt={CREDITS.name} className="h-32 w-auto shrink-0 object-contain" />
        <div className="grid w-full grid-cols-3 gap-3">
          {CREDITS.logos.map((l) => (
            <Logo key={l.src} {...l} />
          ))}
        </div>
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
          <h3 className="accent-text text-xs font-bold tracking-[0.2em] uppercase">Technique et ressources</h3>
          <p className="mt-2">
            Réalisé avec Next.js, React Three Fiber, Prisma/SQLite, Web Audio et le Model Context Protocol. Les objets 3D, la musique et la mascotte
            sont générés par le code.
          </p>
          {ASSET_CREDITS.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-white/55">
              {ASSET_CREDITS.map((a) => (
                <li key={a.name}>
                  <span className="text-white/75">{a.name}</span> — {a.author}, {a.source} · licence {a.license}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}
