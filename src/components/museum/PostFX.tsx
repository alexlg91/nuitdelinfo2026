"use client";
/**
 * Post-traitement (@react-three/postprocessing) : N8AO, Bloom sélectif sur les émissifs,
 * tone mapping AgX, léger vignettage et SMAA. En qualité « Bas », la chaîne est coupée :
 * le renderer applique alors lui-même l'AgX (voir MuseumCanvas) avec le MSAA natif.
 *
 * Bloom « sélectif » : seuil de luminance au-dessus de 1, que seuls atteignent les
 * matériaux volontairement surexposés (hologrammes de l'étage 4, néons du casino,
 * étoiles du toit) ; les surfaces simplement éclairées restent en dessous.
 */
import type { ReactElement } from "react";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import type { Gfx } from "./graphics";

export function PostFX({ gfx, dark }: { gfx: Gfx; dark: boolean }) {
  if (!gfx.post) return null;
  const effects: ReactElement[] = [];
  if (gfx.ao)
    effects.push(
      <N8AO key="ao" halfRes depthAwareUpsampling quality="performance" aoRadius={1.4} distanceFalloff={1.1} intensity={dark ? 1.6 : 2.2} />,
    );
  if (gfx.bloom) effects.push(<Bloom key="bloom" mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.2} intensity={0.9} radius={0.7} />);
  effects.push(<ToneMapping key="tm" mode={ToneMappingMode.AGX} />);
  effects.push(<Vignette key="vig" offset={0.3} darkness={0.45} />);
  effects.push(<SMAA key="smaa" />);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  );
}
