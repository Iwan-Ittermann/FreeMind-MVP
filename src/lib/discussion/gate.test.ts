import { describe, expect, it } from 'vitest';
import { resolveGateVariant, type GateInput } from './gate';

const base: GateInput = { ownOpinionKnown: true, hasTopic: true, readOnly: false, isSim: false, isPlayground: false, sandboxGateClosed: false, gated: false, phase: 'discussion', isVerified: true, hasOwnOpinion: false, mode: 'real', passphraseLoginEnabled: true };

describe('resolveGateVariant', () => {
  it('shows the countdown before launch on a gated event', () => {
    expect(resolveGateVariant({ ...base, gated: true, phase: 'prelaunch' })).toBe('countdown');
  });
  it('lets unverified visitors browse a gated event without a gate', () => {
    expect(resolveGateVariant({ ...base, gated: true, isVerified: false })).toBeNull();
  });
  it('keeps the lock screen before start even for participants with an opinion', () => {
    expect(resolveGateVariant({ ...base, gated: true, phase: 'prelaunch', hasOwnOpinion: true })).toBe('countdown');
  });
  it('opens the discussion for participants once it has started', () => {
    expect(resolveGateVariant({ ...base, gated: true, phase: 'discussion', hasOwnOpinion: true })).toBeNull();
  });
  it('lets swipe-event participants look around without an opinion, but not before launch', () => {
    expect(resolveGateVariant(base)).toBe('submit');
    expect(resolveGateVariant({ ...base, browseFirst: true })).toBeNull();
    expect(resolveGateVariant({ ...base, browseFirst: true, gated: true })).toBeNull();
    expect(resolveGateVariant({ ...base, browseFirst: true, gated: true, phase: 'prelaunch' })).toBe('countdown');
  });
  it('never gates the simulation or read-only archive', () => {
    expect(resolveGateVariant({ ...base, isSim: true })).toBeNull();
    expect(resolveGateVariant({ ...base, readOnly: true })).toBeNull();
  });
  it('lets playground visitors close the opinion gate', () => {
    expect(resolveGateVariant({ ...base, isPlayground: true, isVerified: false })).toBe('submit');
    expect(resolveGateVariant({ ...base, isPlayground: true, sandboxGateClosed: true })).toBeNull();
  });
});
