"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, apiPost } from "@/lib/client/api";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiPost("/api/admin/login", { username, password });
      router.replace("/admin/logs");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Connexion impossible");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="glass w-full max-w-sm rounded-2xl p-6 shadow-2xl" aria-labelledby="login-title">
      <p className="text-xs font-bold tracking-[0.25em] text-[#d4a63c] uppercase">Le Panthéon du Progrès · Défi 5</p>
      <h1 id="login-title" className="mt-1 text-2xl font-bold">
        Journal des erreurs
      </h1>
      <p className="mt-1 text-sm text-white/60">Accès réservé à l&apos;équipe technique.</p>
      <label className="mt-5 block text-sm font-semibold" htmlFor="u">
        Identifiant
      </label>
      <input
        id="u"
        autoComplete="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        className="mt-1 w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 outline-none focus:border-[#d4a63c]"
        required
        autoFocus
      />
      <label className="mt-3 block text-sm font-semibold" htmlFor="p">
        Mot de passe
      </label>
      <input
        id="p"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-1 w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 outline-none focus:border-[#d4a63c]"
        required
      />
      {error && (
        <p className="mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-accent mt-5 w-full py-2.5" disabled={busy}>
        {busy ? "Connexion…" : "Se connecter"}
      </button>
      <a href="/" className="mt-4 block text-center text-xs text-white/50 underline hover:text-white">
        ← Retour au musée
      </a>
    </form>
  );
}
