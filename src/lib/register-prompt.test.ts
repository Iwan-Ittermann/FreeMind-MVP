import { describe, expect, it } from 'vitest';
import { registerPromptState } from './register-prompt';
describe('event registration presentation', () => {
  it('offers registration only to a new guest', () => expect(registerPromptState({ signedIn: false, hasDevicePassphrase: false, isParticipant: false })).toBe('guest'));
  it('shows normal composer with a remembered passphrase', () => expect(registerPromptState({ signedIn: false, hasDevicePassphrase: true, isParticipant: false })).toBe('remembered'));
  it('does not offer login to a signed-in visitor', () => expect(registerPromptState({ signedIn: true, hasDevicePassphrase: true, isParticipant: false })).toBe('signed-in'));
  it('shows normal composer to a participant', () => expect(registerPromptState({ signedIn: true, hasDevicePassphrase: true, isParticipant: true })).toBe('participant'));
});
