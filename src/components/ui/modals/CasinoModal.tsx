"use client";
/**
 * Défi 1 — « Machine à Proba Chronologique » : un croupier (IA si configurée) propose
 * trois défis personnalisés (quiz, prédiction, roulette pondérée). Les réponses restent
 * côté serveur ; les gains débloquent anecdotes rares et indices vers l'easter egg.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { BetResult, CasinoOffer, Challenge } from "@/lib/server/croupier";
import { FLOORS } from "@/lib/floors";
import { ApiError, apiPost } from "@/lib/client/api";
import { ambient } from "@/lib/client/audio";
import { useMuseum } from "@/store/museum";
import { Modal } from "../Modal";

const MAX_STAKE = 25;
const KIND_LABEL: Record<Challenge["kind"], string> = { quiz: "Quiz", prediction: "Prédiction", roulette: "Roulette" };
const KIND_ICON: Record<Challenge["kind"], string> = { quiz: "🧠", prediction: "🔮", roulette: "🎡" };

function ChallengeCard({ c, onResult }: { c: Challenge; onResult: (r: BetResult) => void }) {
  const visitorId = useMuseum((s) => s.visitorId);
  const tokens = useMuseum((s) => s.tokens);
  const [choice, setChoice] = useState<number | null>(null);
  const [stake, setStake] = useState(Math.min(3, Math.max(1, tokens)));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BetResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const maxStake = Math.max(1, Math.min(MAX_STAKE, tokens));

  const bet = async () => {
    if (choice === null) return;
    setBusy(true);
    setError(null);
    ambient.click();
    const started = performance.now();
    try {
      const r = await apiPost<BetResult>("/api/casino", { action: "bet", id: visitorId, betId: c.id, choice, stake: Math.min(stake, maxStake) });
      // Laisser la roulette tourner un peu pour le suspense
      const wait = c.kind === "roulette" ? Math.max(0, 1800 - (performance.now() - started)) : 300;
      await new Promise((res) => setTimeout(res, wait));
      setResult(r);
      onResult(r);
      if (r.won) ambient.win();
      else ambient.lose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Le croupier ne répond pas.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="flex flex-col rounded-xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase">
          {KIND_ICON[c.kind]} {KIND_LABEL[c.kind]}
        </span>
        <span className="text-xs text-white/60">Chances estimées : {Math.round(c.estimatedChance * 100)} %</span>
      </div>
      <h3 className="mt-2 font-bold">{c.title}</h3>
      <p className="mt-1 text-sm text-white/80">{c.question}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
        <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.round(c.estimatedChance * 100)}%` }} />
      </div>

      {c.kind === "roulette" && (
        <div className="mt-3 flex justify-center" aria-hidden>
          <div className={`roulette h-20 w-20 rounded-full border-4 border-[#d4a63c] shadow-lg ${busy ? "animate-spin" : ""}`} style={{ animationDuration: "0.5s" }}>
            <div className="m-auto mt-[26px] h-5 w-5 rounded-full bg-[#d4a63c]" />
          </div>
        </div>
      )}

      <fieldset className="mt-3 grid gap-1.5" disabled={busy || result !== null}>
        <legend className="sr-only">Votre choix</legend>
        {c.options.map((o, i) => {
          const isOutcome = result && result.outcomeIndex === i;
          const isChoice = choice === i;
          return (
            <label
              key={i}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                isOutcome ? "border-emerald-400/70 bg-emerald-500/15" : isChoice ? "border-[var(--accent)] bg-white/10" : "border-white/10 hover:bg-white/5"
              }`}
            >
              <input type="radio" name={`c-${c.id}`} className="accent-[var(--accent)]" checked={isChoice} onChange={() => setChoice(i)} />
              <span className="flex-1">{o.label}</span>
              <span className="font-mono text-xs text-white/70">×{o.odds}</span>
            </label>
          );
        })}
      </fieldset>
      <p className="mt-2 text-xs text-white/55 italic">{c.note}</p>

      {!result ? (
        <div className="mt-auto pt-3">
          <label className="flex items-center gap-2 text-sm">
            Mise
            <input
              type="range"
              min={1}
              max={maxStake}
              value={Math.min(stake, maxStake)}
              onChange={(e) => setStake(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
              aria-valuetext={`${stake} jetons`}
              disabled={tokens < 1 || busy}
            />
            <span className="w-8 text-right font-mono">{Math.min(stake, maxStake)}</span>
          </label>
          <button className="btn btn-accent mt-2 w-full" disabled={choice === null || busy || tokens < 1} onClick={bet}>
            {busy ? (c.kind === "roulette" ? "La bille tourne…" : "Le croupier vérifie…") : `Miser ${Math.min(stake, maxStake)} jeton${stake > 1 ? "s" : ""}`}
          </button>
          {error && (
            <p className="mt-2 text-xs text-red-300" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className={`animate-fade-in mt-3 rounded-lg p-3 text-sm ${result.won ? "bg-emerald-500/15 text-emerald-100" : "bg-red-500/10 text-red-100"}`} role="status">
          <p className="font-bold">{result.won ? `Gagné ! +${result.payout} jetons` : `Perdu… −${result.stake} jetons`}</p>
          <p className="mt-1 text-white/80">{result.explanation}</p>
        </div>
      )}
    </article>
  );
}

export function CasinoModal({ onClose }: { onClose: () => void }) {
  const visitorId = useMuseum((s) => s.visitorId);
  const floor = useMuseum((s) => s.floor);
  const tokens = useMuseum((s) => s.tokens);
  const [offer, setOffer] = useState<CasinoOffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [rewards, setRewards] = useState<NonNullable<BetResult["reward"]>[]>([]);
  const requested = useRef(false);

  const deal = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const o = await apiPost<CasinoOffer>("/api/casino", { action: "offer", id: visitorId, floor });
      setOffer(o);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Le croupier est injoignable (serveur hors ligne ?).");
    } finally {
      setLoading(false);
    }
  }, [visitorId, floor]);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    void deal();
  }, [deal]);

  const onResult = (r: BetResult) => {
    const st = useMuseum.getState();
    st.applyServer(r.state);
    if (r.reward) {
      setRewards((prev) => [r.reward!, ...prev]);
      if (r.reward.type === "hint") st.say(`Le croupier m'a soufflé un indice… ${r.reward.text}`, "event", true);
      else st.toast(`Anecdote rare débloquée : ${r.reward.title}`, "success");
    }
  };

  return (
    <Modal
      size="xl"
      kicker={`Machine à Proba Chronologique · ${FLOORS[floor].name}`}
      title="Le Croupier Chronologique"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-sm text-white/70">
            Solde : <strong className="text-[var(--color-chronos)]">{tokens}</strong> Jetons de Chronos · jetons fictifs, aucune valeur réelle
          </span>
          <button className="btn" onClick={deal} disabled={loading}>
            🔄 Nouvelle donne
          </button>
          <button className="btn btn-accent" onClick={onClose}>
            Quitter la table
          </button>
        </>
      }
    >
      <section className="flex gap-3 rounded-xl border border-white/10 bg-gradient-to-r from-white/[0.06] to-transparent p-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 text-2xl" aria-hidden>
          🤖
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold tracking-wider uppercase">Le croupier</span>
            {offer && (
              <span className={`rounded-full px-2 py-0.5 font-semibold ${offer.aiPowered ? "bg-violet-500/25 text-violet-100" : "bg-white/10 text-white/70"}`}>
                {offer.aiPowered ? "IA Claude" : "Moteur local"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-white/90" aria-live="polite">
            {loading && !offer ? "Le croupier mélange les époques…" : error ? error : offer?.commentary}
          </p>
          {offer && (
            <p className="mt-2 text-xs text-white/60">
              Profil : {offer.profile.viewed}/{offer.profile.total} œuvres lues
              {offer.profile.favoriteFloor !== null ? ` · étage préféré : ${offer.profile.favoriteFloor}` : ""} · cotes ajustées à votre parcours
            </p>
          )}
        </div>
      </section>

      {tokens < 1 && (
        <p className="mt-3 rounded-lg bg-amber-500/15 p-3 text-sm text-amber-100">
          Plus de jetons ! Lisez des pancartes (+2 chacune) ou récupérez le poisson doré à la borne Pingu (+5).
        </p>
      )}

      {offer && (
        <div className={`mt-4 grid gap-3 md:grid-cols-3 ${loading ? "opacity-50" : ""}`}>
          {offer.challenges.map((c) => (
            <ChallengeCard key={c.id} c={c} onResult={onResult} />
          ))}
        </div>
      )}

      {rewards.length > 0 && (
        <section className="mt-4 grid gap-2" aria-label="Récompenses">
          {rewards.map((r, i) =>
            r.type === "anecdote" ? (
              <div key={i} className="animate-fade-in rounded-xl border border-amber-300/30 bg-amber-400/10 p-3 text-sm">
                <p className="font-bold">✨ Anecdote rare — {r.title}</p>
                <p className="mt-1 text-white/85">{r.text}</p>
              </div>
            ) : (
              <div key={i} className="animate-fade-in rounded-xl border border-violet-300/30 bg-violet-500/10 p-3 text-sm">
                <p className="font-bold">🗝️ Indice n°{r.level} vers l&apos;easter egg</p>
                <p className="mt-1 text-white/85">{r.text}</p>
              </div>
            ),
          )}
        </section>
      )}
    </Modal>
  );
}
