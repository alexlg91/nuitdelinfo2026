"use client";
/**
 * Défi 5 — Tableau de bord des erreurs : filtres (période, composant, niveau, texte),
 * statistiques, stack traces et contexte dépliables, rafraîchissement auto,
 * et simulation de 3 vraies erreurs (Code, SQL, API).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LOG_COMPONENTS, LOG_LEVELS, type LogComponent, type LogLevel } from "@/lib/logging";
import { ApiError, apiGet, apiPost } from "@/lib/client/api";

interface LogRow {
  id: number;
  createdAt: string;
  level: LogLevel;
  component: LogComponent;
  message: string;
  stack: string | null;
  diagnostic: string | null;
  source: string | null;
  statusCode: number | null;
  context: string | null;
}

interface LogsResponse {
  since: string;
  total: number;
  stats: { byComponent: Record<string, number>; byLevel: Record<string, number> };
  logs: LogRow[];
}

const LEVEL_STYLE: Record<LogLevel, string> = {
  debug: "bg-slate-500/25 text-slate-200",
  info: "bg-sky-500/20 text-sky-200",
  warn: "bg-amber-500/25 text-amber-100",
  error: "bg-red-500/25 text-red-100",
  fatal: "bg-fuchsia-600/40 text-fuchsia-50",
};
const COMPONENT_STYLE: Record<LogComponent, string> = {
  Frontend: "border-cyan-400/50 text-cyan-200",
  "Database/SQL": "border-orange-400/50 text-orange-200",
  "API/Server": "border-violet-400/50 text-violet-200",
  MCP: "border-emerald-400/50 text-emerald-200",
};
const COMPONENT_ICON: Record<LogComponent, string> = { Frontend: "🖥️", "Database/SQL": "🗄️", "API/Server": "⚙️", MCP: "🤖" };

const fmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "medium" });

function prettyContext(ctx: string | null) {
  if (!ctx) return null;
  try {
    return JSON.stringify(JSON.parse(ctx), null, 2);
  } catch {
    return ctx;
  }
}

function LogItem({ log }: { log: LogRow }) {
  const [open, setOpen] = useState(false);
  const ctx = useMemo(() => prettyContext(log.context), [log.context]);
  return (
    <li className="rounded-xl border border-white/10 bg-white/[0.03]">
      <button className="flex w-full flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3 text-left hover:bg-white/[0.04]" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="w-36 shrink-0 font-mono text-xs text-white/60">{fmt.format(new Date(log.createdAt))}</span>
        <span className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${LEVEL_STYLE[log.level] ?? ""}`}>{log.level}</span>
        <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${COMPONENT_STYLE[log.component] ?? ""}`}>
          {COMPONENT_ICON[log.component]} {log.component}
        </span>
        {log.statusCode !== null && <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px]">HTTP {log.statusCode}</span>}
        <span className="min-w-0 flex-1 basis-full text-sm break-words sm:basis-0">{log.message}</span>
        <span className="text-xs text-white/40">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-white/10 px-4 py-3 text-sm">
          {log.diagnostic && (
            <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-emerald-100">
              <strong>Diagnostic :</strong> {log.diagnostic}
            </p>
          )}
          <dl className="grid gap-1 text-xs text-white/70 sm:grid-cols-[8rem_1fr]">
            <dt className="font-semibold text-white/50">Identifiant</dt>
            <dd className="font-mono">#{log.id}</dd>
            <dt className="font-semibold text-white/50">Horodatage</dt>
            <dd className="font-mono">{log.createdAt}</dd>
            {log.source && (
              <>
                <dt className="font-semibold text-white/50">Source</dt>
                <dd className="font-mono break-all">{log.source}</dd>
              </>
            )}
          </dl>
          {log.stack && (
            <details open>
              <summary className="cursor-pointer text-xs font-semibold text-white/60">Stack trace</summary>
              <pre className="scroll-thin mt-1 max-h-72 overflow-auto rounded-lg bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-red-100/90">{log.stack}</pre>
            </details>
          )}
          {ctx && (
            <details>
              <summary className="cursor-pointer text-xs font-semibold text-white/60">Contexte</summary>
              <pre className="scroll-thin mt-1 max-h-60 overflow-auto rounded-lg bg-black/50 p-3 font-mono text-[11px] text-white/80">{ctx}</pre>
            </details>
          )}
        </div>
      )}
    </li>
  );
}

export function LogsDashboard({ user }: { user: string }) {
  const router = useRouter();
  const [days, setDays] = useState(7);
  const [component, setComponent] = useState<LogComponent | "">("");
  const [level, setLevel] = useState<LogLevel | "">("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<LogsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);
  const [simMsg, setSimMsg] = useState<string | null>(null);
  const [simBusy, setSimBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ days: String(days), limit: "300" });
    if (component) params.set("component", component);
    if (level) params.set("level", level);
    if (query) params.set("q", query);
    try {
      setData(await apiGet<LogsResponse>(`/api/admin/logs?${params}`));
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setError(e instanceof ApiError ? e.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, [days, component, level, query, router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => void load(), 10_000);
    return () => clearInterval(id);
  }, [auto, load]);

  // Recherche texte avec un léger délai
  useEffect(() => {
    const t = window.setTimeout(() => setQuery(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  /** Génère trois VRAIES erreurs, une par niveau de la pile */
  const simulate = async () => {
    setSimBusy(true);
    setSimMsg(null);
    // 1) Code (Frontend) : TypeError non interceptée → window.onerror → /api/logs
    window.setTimeout(() => {
      const vitrine = null as unknown as { ouvrir: () => void };
      vitrine.ouvrir();
    }, 0);
    // 2) SQL : requête brute sur une table inexistante → extension Prisma
    const sql = await apiPost("/api/admin/simulate", { type: "sql" }).then(
      () => "ok",
      (e) => (e instanceof ApiError ? `HTTP ${e.status}` : "échec"),
    );
    // 3) API : exception d'exécution dans une route → withApi → HTTP 500
    const api = await apiPost("/api/admin/simulate", { type: "api" }).then(
      () => "inattendu : pas d'erreur",
      (e) => (e instanceof ApiError ? `HTTP ${e.status}` : "échec"),
    );
    setSimMsg(`3 erreurs générées — Code : TypeError navigateur · SQL : table inexistante (${sql}) · API : ${api}`);
    setSimBusy(false);
    window.setTimeout(() => void load(), 900);
  };

  const purge = async () => {
    if (!window.confirm("Supprimer définitivement les logs de plus de 30 jours ?")) return;
    try {
      const res = await fetch("/api/admin/logs?olderThanDays=30", { method: "DELETE" });
      const body = (await res.json()) as { deleted?: number };
      setSimMsg(`${body.deleted ?? 0} log(s) de plus de 30 jours supprimé(s).`);
      void load();
    } catch {
      setError("Purge impossible");
    }
  };

  const logout = async () => {
    await apiPost("/api/admin/logout", {}).catch(() => undefined);
    router.replace("/admin/login");
    router.refresh();
  };

  const stats = data?.stats;
  const totalPeriod = stats ? Object.values(stats.byComponent).reduce((a, b) => a + b, 0) : 0;

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.25em] text-[#d4a63c] uppercase">Défi 5 · Un café, deux sucres, trois erreurs</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Journal des erreurs</h1>
          <p className="text-sm text-white/60">
            Connecté en tant que <strong>{user}</strong> · {data ? `${data.total} résultat(s) depuis le ${fmt.format(new Date(data.since))}` : "…"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn" href="/">
            ← Musée
          </a>
          <button className="btn" onClick={logout}>
            Déconnexion
          </button>
        </div>
      </header>

      {/* Statistiques */}
      <section className="mt-5 grid gap-2 sm:grid-cols-5" aria-label="Statistiques de la période">
        <div className="glass rounded-xl p-3">
          <p className="text-xs text-white/55">Total période</p>
          <p className="text-2xl font-bold">{totalPeriod}</p>
        </div>
        {LOG_COMPONENTS.map((c) => (
          <button
            key={c}
            className={`glass rounded-xl p-3 text-left transition hover:bg-white/10 ${component === c ? "ring-2 ring-[#d4a63c]" : ""}`}
            onClick={() => setComponent(component === c ? "" : c)}
            aria-pressed={component === c}
          >
            <p className="text-xs text-white/55">
              {COMPONENT_ICON[c]} {c}
            </p>
            <p className="text-2xl font-bold">{stats?.byComponent[c] ?? 0}</p>
          </button>
        ))}
      </section>
      <p className="mt-2 flex flex-wrap gap-2 text-xs">
        {LOG_LEVELS.map((l) => (
          <span key={l} className={`rounded px-2 py-0.5 font-semibold ${LEVEL_STYLE[l]}`}>
            {l} : {stats?.byLevel[l] ?? 0}
          </span>
        ))}
      </p>

      {/* Filtres */}
      <section className="glass mt-4 flex flex-wrap items-end gap-3 rounded-xl p-3" aria-label="Filtres">
        <label className="text-xs font-semibold text-white/70">
          Période
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-1 block rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-sm">
            {[1, 7, 30, 90, 365].map((d) => (
              <option key={d} value={d}>
                {d === 1 ? "24 dernières heures" : `${d} derniers jours`}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-white/70">
          Composant
          <select value={component} onChange={(e) => setComponent(e.target.value as LogComponent | "")} className="mt-1 block rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-sm">
            <option value="">Tous</option>
            {LOG_COMPONENTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-white/70">
          Niveau
          <select value={level} onChange={(e) => setLevel(e.target.value as LogLevel | "")} className="mt-1 block rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-sm">
            <option value="">Tous</option>
            {LOG_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-48 flex-1 text-xs font-semibold text-white/70">
          Recherche
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="message, source, diagnostic…"
            className="mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-white/70">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="accent-[#d4a63c]" />
          Auto (10 s)
        </label>
        <button className="btn" onClick={() => void load()} disabled={loading}>
          {loading ? "…" : "↻ Actualiser"}
        </button>
      </section>

      {/* Actions */}
      <section className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn btn-accent" onClick={simulate} disabled={simBusy}>
          ☕ {simBusy ? "Simulation…" : "Simuler 3 erreurs (Code, SQL, API)"}
        </button>
        <button className="btn btn-danger" onClick={purge}>
          Purger &gt; 30 jours
        </button>
        {simMsg && (
          <span className="text-sm text-white/75" role="status">
            {simMsg}
          </span>
        )}
      </section>

      {error && (
        <p className="mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}

      <ul className="mt-4 grid gap-2" aria-label="Erreurs journalisées" aria-busy={loading}>
        {data?.logs.map((l) => (
          <LogItem key={l.id} log={l} />
        ))}
        {data && data.logs.length === 0 && <li className="rounded-xl border border-dashed border-white/15 p-8 text-center text-white/55">Aucune erreur sur cette période. Le café est encore chaud ☕</li>}
      </ul>
    </main>
  );
}
