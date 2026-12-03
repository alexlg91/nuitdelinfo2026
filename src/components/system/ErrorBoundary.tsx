"use client";
/** Défi 5 — niveau Frontend : ErrorBoundary React qui journalise l'erreur et propose de recharger. */
import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportClientError } from "@/lib/client/report";

interface Props {
  scope: string;
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportClientError(error, "react-boundary", {
      context: { scope: this.props.scope, componentStack: info.componentStack?.slice(0, 3000) },
    });
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(error, this.reset);
    return (
      <div role="alert" className="flex h-full w-full items-center justify-center p-6">
        <div className="glass max-w-lg rounded-2xl p-6 text-center">
          <p className="text-3xl" aria-hidden>
            🏛️💥
          </p>
          <h2 className="mt-2 text-xl font-bold">Une vitrine s&apos;est brisée</h2>
          <p className="mt-2 text-sm text-white/70">
            Le musée a rencontré une erreur inattendue ({error.message}). Elle a été transmise automatiquement à l&apos;équipe
            technique (journal des erreurs).
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button className="btn btn-accent" onClick={this.reset}>
              Réessayer
            </button>
            <button className="btn" onClick={() => window.location.reload()}>
              Recharger la page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
