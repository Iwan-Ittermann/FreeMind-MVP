// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  rememberDevicePassphrase,
  getDevicePassphrase,
  hasDevicePassphrase,
  forgetDevicePassphrase,
} from './device-passphrase';

describe('the passphrase this device remembers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('is empty on a fresh device', () => {
    expect(hasDevicePassphrase()).toBe(false);
    expect(getDevicePassphrase()).toBeNull();
  });

  it('stores the passphrase normalized', () => {
    rememberDevicePassphrase('  Brave-Ocean-Dance-42 ');
    expect(getDevicePassphrase()).toBe('brave-ocean-dance-42');
    expect(hasDevicePassphrase()).toBe(true);
  });

  it('forgets it when the person logs out everywhere', () => {
    rememberDevicePassphrase('brave-ocean-dance-42');
    forgetDevicePassphrase();
    expect(getDevicePassphrase()).toBeNull();
    expect(hasDevicePassphrase()).toBe(false);
  });

  it('keeps the remembered passphrase when an empty one is submitted', () => {
    rememberDevicePassphrase('brave-ocean-dance-42');
    rememberDevicePassphrase('   ');
    expect(getDevicePassphrase()).toBe('brave-ocean-dance-42');
  });
});
