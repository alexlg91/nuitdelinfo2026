"use client";
/** Rappel des commandes et des règles de visite. */
import { Modal } from "../Modal";

const ROWS: [string[], string][] = [
  [["Z", "Q", "S", "D"], "Se déplacer (AZERTY) — W A S D en QWERTY"],
  [["↑", "↓"], "Avancer / reculer"],
  [["←", "→"], "Tourner la tête (jouable sans souris)"],
  [["Souris"], "Regarder autour de soi (cliquer sur la vue pour verrouiller)"],
  [["Maj"], "Courir"],
  [["Espace"], "Sauter"],
  [["E", "Clic"], "Interagir : pancarte, casino, jeu de l'étage…"],
  [["C"], "Poser une question à Chrono, votre guide"],
  [["M"], "Couper / remettre le son"],
  [["Échap"], "Menu pause : infos de visite, réglages, crédits, RESET"],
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
        <li>L&apos;ascenseur ne fait que monter, d&apos;un étage à chaque trajet. Montez jusqu&apos;au bout pour qu&apos;il devienne libre.</li>
        <li>Chaque pancarte lue pour la première fois rapporte 2 Jetons de Chronos.</li>
        <li>Misez vos jetons à la Machine à Proba Chronologique (une par étage) pour débloquer des anecdotes rares.</li>
        <li>Chaque galerie cache un appareil de jeu : lancez-le et aidez Pingu à attraper le poisson doré pour obtenir la clé de l&apos;étage (+5 jetons).</li>
        <li>Le bouton RESET du menu Échap remet la visite à zéro.</li>
      </ul>
    </Modal>
  );
}
