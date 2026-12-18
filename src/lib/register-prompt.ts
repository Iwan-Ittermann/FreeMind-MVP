/** Authentication and participation are different: remembered visitors use the normal composer. */
export function registerPromptState(input: { signedIn: boolean; hasDevicePassphrase: boolean; isParticipant: boolean }): 'guest' | 'remembered' | 'signed-in' | 'participant' {
  if (input.isParticipant) return 'participant';
  if (input.signedIn) return 'signed-in';
  return input.hasDevicePassphrase ? 'remembered' : 'guest';
}
