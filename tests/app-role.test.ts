import { describe, expect, it } from 'vitest';
import { userHasRole } from '../lib/role-utils';

const baseUser = { id: 1, name: 'Test User', email: 'test@example.com' };

describe('single-app role access', () => {
  it('recognizes customer, provider, courier, and admin flags', () => {
    expect(userHasRole({ ...baseUser, is_customer: true }, 'customer')).toBe(true);
    expect(userHasRole({ ...baseUser, is_provider_admin: true }, 'provider')).toBe(true);
    expect(userHasRole({ ...baseUser, is_courier: true }, 'courier')).toBe(true);
    expect(userHasRole({ ...baseUser, is_courier: true }, 'independent_rider')).toBe(true);
    expect(userHasRole({ ...baseUser, is_courier: true }, 'vehicle_driver')).toBe(true);
    expect(userHasRole({ ...baseUser, is_operator: true }, 'admin')).toBe(true);
  });

  it('allows a public buyer to use customer marketplace features without separate approval', () => {
    const buyer = { ...baseUser, role: 'public_buyer', is_customer: true };
    expect(userHasRole(buyer, 'public_buyer')).toBe(true);
    expect(userHasRole(buyer, 'customer')).toBe(true);
  });

  it('does not grant provider access to an ordinary buyer', () => {
    expect(userHasRole({ ...baseUser, is_customer: true }, 'provider')).toBe(false);
    expect(userHasRole({ ...baseUser, is_customer: true }, 'admin')).toBe(false);
  });
});
