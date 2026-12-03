"use client";
/**
 * Chrono, un sablier ailé façon Navi/Clippy, dessiné en SVG.
 * Il vieillit à chaque étage : 0 esquisse · 1 enfant · 2 jeune adulte · 3 cyborg · 4 sage holographique.
 */
import { useId } from "react";

type Stage = 0 | 1 | 2 | 3 | 4;

const PALETTE: Record<Stage, { frame: string; glass: string; sand: string; stroke: string; wing: string; eye: string }> = {
  0: { frame: "none", glass: "none", sand: "none", stroke: "#cfcac0", wing: "none", eye: "#cfcac0" },
  1: { frame: "#c8913a", glass: "#fff5dd", sand: "#f2c26b", stroke: "#7a5320", wing: "#ffe9b0", eye: "#3b2a12" },
  2: { frame: "#2f7de1", glass: "#e8f2ff", sand: "#7fb3ff", stroke: "#173c73", wing: "#b9dcff", eye: "#0c1f3d" },
  3: { frame: "#5b5f6b", glass: "#ece6ff", sand: "#a78bfa", stroke: "#2a2633", wing: "#c4b5fd", eye: "#1e1a2b" },
  4: { frame: "#22d3ee", glass: "rgba(34,211,238,0.12)", sand: "rgba(165,243,252,0.65)", stroke: "#67e8f9", wing: "rgba(103,232,249,0.35)", eye: "#ecfeff" },
};

export function MascotAvatar({ stage, talking = false, size = 96, mood = "happy" }: { stage: Stage; talking?: boolean; size?: number; mood?: "happy" | "worried" }) {
  const p = PALETTE[stage];
  const uid = useId().replace(/:/g, "");
  const sketch = stage === 0;
  const holo = stage === 4;
  const dash = sketch ? "5 3" : undefined;
  const sw = sketch ? 2.2 : 2.6;
  // Taille du corps selon l'âge
  const scale = [0.82, 0.86, 0.96, 1, 1][stage];

  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 120 138" role="img" aria-label={`Chrono, stade ${["esquisse", "enfant", "jeune adulte", "cyborg", "sage holographique"][stage]}`}>
      <defs>
        <radialGradient id={`aura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={holo ? "#67e8f9" : "#fff3c4"} stopOpacity={sketch ? 0 : 0.55} />
          <stop offset="100%" stopColor={holo ? "#22d3ee" : "#f5c542"} stopOpacity={0} />
        </radialGradient>
        <pattern id={`scan-${uid}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1.2" fill="rgba(165,243,252,0.35)" />
        </pattern>
      </defs>

      <circle cx="60" cy="70" r="58" fill={`url(#aura-${uid})`} className="chrono-aura" />

      <g transform={`translate(60 72) scale(${scale}) translate(-60 -72)`} className="chrono-body">
        {/* Ailes */}
        <g className="chrono-wings" opacity={sketch ? 0.9 : 0.85}>
          <path d="M34 52 C10 30, 4 60, 22 70 C10 78, 18 94, 34 80" fill={p.wing} stroke={p.stroke} strokeWidth={sw * 0.7} strokeDasharray={dash} />
          <path d="M86 52 C110 30, 116 60, 98 70 C110 78, 102 94, 86 80" fill={p.wing} stroke={p.stroke} strokeWidth={sw * 0.7} strokeDasharray={dash} />
        </g>

        {/* Verre du sablier */}
        <path
          d="M38 28 C38 56 56 62 60 70 C64 62 82 56 82 28 Z M38 114 C38 86 56 78 60 70 C64 78 82 86 82 114 Z"
          fill={p.glass}
          stroke={p.stroke}
          strokeWidth={sw}
          strokeDasharray={dash}
          strokeLinejoin="round"
        />
        {holo && <path d="M38 28 C38 56 56 62 60 70 C64 62 82 56 82 28 Z M38 114 C38 86 56 78 60 70 C64 78 82 86 82 114 Z" fill={`url(#scan-${uid})`} />}

        {/* Sable */}
        {!sketch && (
          <>
            <path d="M46 44 C48 56 57 61 60 66 C63 61 72 56 74 44 Z" fill={p.sand} opacity={0.9} />
            <path d="M44 112 C46 100 54 96 60 94 C66 96 74 100 76 112 Z" fill={p.sand} />
            <line x1="60" y1="68" x2="60" y2="94" stroke={p.sand} strokeWidth="1.4" className="chrono-sand" />
          </>
        )}

        {/* Montures */}
        <rect x="31" y="20" width="58" height="9" rx="3.5" fill={p.frame} stroke={p.stroke} strokeWidth={sw * 0.8} strokeDasharray={dash} />
        <rect x="31" y="113" width="58" height="9" rx="3.5" fill={p.frame} stroke={p.stroke} strokeWidth={sw * 0.8} strokeDasharray={dash} />

        {/* Visage (dans le bulbe supérieur) */}
        <g className="chrono-eyes">
          {stage === 3 ? (
            <>
              <circle cx="51" cy="40" r="5.2" fill="#fff" stroke={p.stroke} strokeWidth="1" />
              <circle cx="52" cy="41" r="2.6" fill={p.eye} />
              {/* Visière cybernétique */}
              <rect x="62" y="35.5" width="13" height="8" rx="2" fill="#1f2937" stroke="#9ca3af" strokeWidth="1" />
              <rect x="64" y="38" width="9" height="3" rx="1.5" fill="#ef4444" className="chrono-visor" />
            </>
          ) : (
            <>
              <circle cx="51" cy="40" r={stage === 1 ? 6.2 : 5.2} fill={sketch ? "none" : holo ? "rgba(236,254,255,0.2)" : "#fff"} stroke={p.stroke} strokeWidth={sketch ? 1.6 : 1} strokeDasharray={dash} />
              <circle cx="69" cy="40" r={stage === 1 ? 6.2 : 5.2} fill={sketch ? "none" : holo ? "rgba(236,254,255,0.2)" : "#fff"} stroke={p.stroke} strokeWidth={sketch ? 1.6 : 1} strokeDasharray={dash} />
              <circle cx="52" cy="41" r={stage === 1 ? 3.2 : 2.6} fill={p.eye} />
              <circle cx="70" cy="41" r={stage === 1 ? 3.2 : 2.6} fill={p.eye} />
              {!sketch && <circle cx="53.2" cy="39.6" r="0.9" fill="#fff" />}
              {!sketch && <circle cx="71.2" cy="39.6" r="0.9" fill="#fff" />}
            </>
          )}
        </g>
        {/* Bouche */}
        {talking ? (
          <ellipse cx="60" cy="51" rx="3.6" ry="2.6" fill={sketch ? "none" : p.eye} stroke={p.stroke} strokeWidth={sketch ? 1.4 : 0.6} className="chrono-mouth" />
        ) : (
          <path d={mood === "worried" ? "M55 53 Q60 49 65 53" : "M54 50 Q60 55 66 50"} fill="none" stroke={sketch ? p.stroke : p.eye} strokeWidth="1.8" strokeLinecap="round" />
        )}
        {/* Joues (enfant) */}
        {stage === 1 && (
          <>
            <circle cx="45" cy="48" r="2.6" fill="#f59e9e" opacity="0.6" />
            <circle cx="75" cy="48" r="2.6" fill="#f59e9e" opacity="0.6" />
          </>
        )}

        {/* Accessoires par stade */}
        {sketch && (
          <g stroke={p.stroke} strokeWidth="1.4" fill="none" opacity="0.8">
            {/* Crayon qui dessine Chrono */}
            <path d="M92 108 l14 -14 l4 4 l-14 14 z" />
            <path d="M92 108 l-3 7 l7 -3" />
          </g>
        )}
        {stage === 2 && (
          <g>
            {/* Casque audio */}
            <path d="M40 30 C40 10 80 10 80 30" fill="none" stroke="#173c73" strokeWidth="3" />
            <rect x="35" y="27" width="7" height="12" rx="3" fill="#2f7de1" />
            <rect x="78" y="27" width="7" height="12" rx="3" fill="#2f7de1" />
          </g>
        )}
        {stage === 3 && (
          <g>
            {/* Antenne et rivets */}
            <line x1="60" y1="20" x2="60" y2="8" stroke="#9ca3af" strokeWidth="2" />
            <circle cx="60" cy="7" r="3" fill="#a78bfa" className="chrono-visor" />
            {[36, 48, 72, 84].map((x) => (
              <circle key={x} cx={x} cy="24.5" r="1.4" fill="#d1d5db" />
            ))}
          </g>
        )}
        {holo && (
          <g>
            {/* Auréole et barbe de lumière du sage */}
            <ellipse cx="60" cy="12" rx="18" ry="4" fill="none" stroke="#a5f3fc" strokeWidth="2" className="chrono-halo" />
            <path d="M50 54 C52 66 56 70 60 76 C64 70 68 66 70 54" fill="rgba(236,254,255,0.35)" stroke="#a5f3fc" strokeWidth="1" />
          </g>
        )}
      </g>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .chrono-wings { transform-origin: 60px 66px; animation: chrono-flap 0.9s ease-in-out infinite; }
          .chrono-eyes { transform-origin: 60px 40px; animation: chrono-blink 5s infinite; }
          .chrono-mouth { transform-origin: 60px 51px; animation: chrono-talk 0.22s ease-in-out infinite alternate; }
          .chrono-visor { animation: chrono-pulse 1.4s ease-in-out infinite; }
          .chrono-halo { animation: chrono-pulse 2.4s ease-in-out infinite; }
          .chrono-sand { stroke-dasharray: 3 3; animation: chrono-sand 0.6s linear infinite; }
        }
        @keyframes chrono-flap { 0%,100% { transform: scaleX(1); } 50% { transform: scaleX(0.86); } }
        @keyframes chrono-blink { 0%, 94%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
        @keyframes chrono-talk { from { transform: scaleY(0.4); } to { transform: scaleY(1.15); } }
        @keyframes chrono-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }
        @keyframes chrono-sand { to { stroke-dashoffset: -6; } }
      `}</style>
    </svg>
  );
}
