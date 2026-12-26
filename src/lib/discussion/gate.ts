export type GateVariant = 'countdown' | 'submit' | 'login' | null;

export interface GateInput {
  ownOpinionKnown: boolean;
  hasTopic: boolean;
  readOnly: boolean;
  isSim: boolean;
  isPlayground: boolean;
  sandboxGateClosed: boolean;
  gated: boolean;
  phase: string;
  isVerified: boolean;
  hasOwnOpinion: boolean;
  mode: string;
  passphraseLoginEnabled: boolean;
  /** Swipe events ask for the own opinion inside the card, so everyone may look around first. */
  browseFirst?: boolean;
}

/** Which blocking gate (if any) applies right now. Pure so the rules stay testable. */
export function resolveGateVariant(i: GateInput): GateVariant {
  if (!i.ownOpinionKnown || !i.hasTopic) return null;
  if (i.readOnly) return null;
  // /sim provides its own activity, so no opinion-first gate.
  if (i.isSim) return null;
  // Playground: ask for the opinion first, closable with a small cross.
  if (i.isPlayground) return !i.hasOwnOpinion && !i.sandboxGateClosed ? 'submit' : null;
  if (i.gated) {
    // Lock screen before start, for guests and participants alike.
    if (i.phase === 'prelaunch') return 'countdown';
    if (!i.isVerified) return null; // unverified users may browse read-only
    if (!i.hasOwnOpinion && !i.browseFirst) return 'submit';
    return null;
  }
  if (!i.isVerified) return null;
  if (!i.hasOwnOpinion && !i.browseFirst) return 'submit';
  return null;
}
