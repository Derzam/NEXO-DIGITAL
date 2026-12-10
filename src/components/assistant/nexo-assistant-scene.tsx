"use client";

import { CompanionRobot } from "@/components/shadcn/companion-robot";

/**
 * NEXO-ASSISTANT-V1 · Escena 3D, cargada bajo demanda (next/dynamic) para que three.js no
 * forme parte del JavaScript inicial. Paleta A aprobada: carcasa blanco cerámico, visor navy,
 * mecánica azul marino, ojos azul eléctrico y acentos cian. Sin naranja.
 */
export const ASSISTANT_PALETTE = {
  shell: "#F0F5FF",
  visor: "#070C17",
  mechanics: "#121F33",
  eyes: "#357DF4",
  accent: "#77CFFF",
} as const;

type Props = {
  /** Panel open: the visor lifts and the inner screen writes NEXO. */
  active: boolean;
  /** Pointer over the robot: the lights rise a little. */
  highlighted: boolean;
  /** Follow the cursor with the head (fine pointers only, decided by the component). */
  followPointer: boolean;
  onReady: () => void;
  onError: () => void;
};

export default function NexoAssistantScene({ active, highlighted, followPointer, onReady, onError }: Props) {
  return (
    <CompanionRobot
      aria-hidden="true"
      openOn="none"
      open={active}
      label="Nexo"
      screenTitle="NEXO"
      screenTagline="DIGITAL STUDIO"
      shellColor={ASSISTANT_PALETTE.shell}
      glassColor={ASSISTANT_PALETTE.visor}
      screenColor={ASSISTANT_PALETTE.visor}
      metalColor={ASSISTANT_PALETTE.mechanics}
      rubberColor={ASSISTANT_PALETTE.mechanics}
      ledColor={ASSISTANT_PALETTE.eyes}
      accentColor={ASSISTANT_PALETTE.accent}
      titleFont={{ fontWeight: 800 }}
      turn={-16}
      followPointer={followPointer}
      headFollow={16}
      waveEvery={16}
      blinkEvery={5.2}
      breathing={0.5}
      ledGlow={highlighted || active ? 125 : 100}
      onSceneReady={onReady}
      onSceneError={onError}
      // The screen title uses the site's display face (Manrope), read through `font-family`.
      style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
    />
  );
}
