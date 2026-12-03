"use client";
/** Rappel des commandes et des règles de visite. */
import { Modal } from "../Modal";

const ROWS: [string[], string][] = [
  [["Z", "Q", "S", "D"], "Se déplacer (AZERTY) — W A S D en QWERTY"],
  [["↑", "↓"], "Avancer / reculer"],
  [["←", "→"], "Tourner la tête (jouable sans souris)"],
  [["Souris"], "Regarder autour de soi (cliquer sur la vue pour verrouiller)"],
  [["Maj"], "Courir"],
  [["E", "Clic"], "Interagir : pancarte, casino, borne Pingu, crédits…"],
  [["C"], "Poser une question à Chrono, la mascotte"],
  [["P"], "Mode Pingu : le pingouin prend la page"],
  [["M"], "Couper / remettre le son"],
  [["Échap"], "Menu pause : commandes, crédits, RESET"],
];

export function ControlsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal kicker="Guide du visiteur" title="Commandes & règles" onClose={onClose}>
      <dl className="grid gap-2">
        {ROWS.map(([keys, label]) => (
          <div key={label} className="flex items-center gap-3">
            <dt className="flex w-36 shrink-0 flex-wrap gap-1">
              {keys.map((k) => (
                <kbd key={k} className="kbd">
                  {k}
                </kbd>
              ))}
            </dt>
            <dd className="text-sm text-white/85">{label}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-5 list-disc space-y-1 pl-5 text-sm text-white/75">
        <li>L&apos;ascenseur ne fait que monter : RDC → 1 → 2 → 3 → 4 → Rooftop. Une fois le toit atteint, il devient libre.</li>
        <li>Chaque pancarte lue pour la première fois rapporte 2 Jetons de Chronos.</li>
        <li>Misez vos jetons à la Machine à Proba Chronologique (une par étage) pour débloquer anecdotes rares et indices.</li>
        <li>Chaque étage a sa borne d&apos;arcade Pingu : récupérez le poisson doré pour obtenir la clé de l&apos;étage (+5 jetons).</li>
        <li>Le bouton RESET (menu Échap ou barre du haut) remet la visite à zéro.</li>
      </ul>
    </Modal>
  );
}
