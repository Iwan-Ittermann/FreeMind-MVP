import { describe, expect, it } from 'vitest';
import { resendRequest, signupAccessId } from './user-management';

describe('event user management identity and actions', () => {
  it('uses the native UUID for membership, deliveries and deletion in dashboard events', () => {
    expect(signupAccessId({ id: 'native-id', legacy_id: 'different-legacy-id', legacy_table: 'native' })).toBe('native-id');
  });

  it('keeps historic IDs for old membership, campaign and resend APIs', () => {
    expect(signupAccessId({ id: 'new-unified-id', legacy_id: 'historic-id', legacy_table: 'wedium_signups' })).toBe('historic-id');
  });

  it('routes transactional resends directly and campaign resends with their template key', () => {
    expect(resendRequest('resend_signup')).toEqual({ action: 'resend_signup' });
    expect(resendRequest('campaign-wedium-access')).toEqual({ action: 'resend_campaign', extra: { key: 'campaign-wedium-access' } });
  });
});
