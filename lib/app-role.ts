import Constants from 'expo-constants';
import type { UserProfile } from '@/shared/types';
import { userHasRole as checkUserHasRole } from '@/lib/role-utils';

export type AppRole = 'public_buyer' | 'customer' | 'courier' | 'independent_rider' | 'vehicle_driver' | 'provider' | 'admin';
export type BuildRole = AppRole | 'all';

const configuredRole = Constants.expoConfig?.extra?.appRole as BuildRole | undefined;
export const APP_ROLE: BuildRole = configuredRole === 'public_buyer' || configuredRole === 'customer' || configuredRole === 'courier' || configuredRole === 'independent_rider' || configuredRole === 'vehicle_driver' || configuredRole === 'provider' || configuredRole === 'admin' ? configuredRole : 'all';

export const APP_ROLE_LABEL: Record<AppRole, string> = {
  public_buyer: 'Public Buyer',
  customer: 'Customer',
  courier: 'Courier',
  independent_rider: 'Independent Rider',
  vehicle_driver: 'Taxi / Large-Vehicle Driver',
  provider: 'Provider',
  admin: 'Platform Admin',
};

export function userHasRole(user: UserProfile | null | undefined, role: AppRole): boolean {
  return checkUserHasRole(user, role);
}

export function userCanUseBuild(user: UserProfile | null | undefined): boolean {
  if (APP_ROLE === 'all') return true;
  if (!user) return false;
  if (APP_ROLE === 'customer') return userHasRole(user, 'customer') || userHasRole(user, 'public_buyer');
  return userHasRole(user, APP_ROLE);
}

export function isRoleBuild(role: AppRole): boolean {
  return APP_ROLE === 'all' || APP_ROLE === role || (APP_ROLE === 'customer' && role === 'public_buyer');
}
