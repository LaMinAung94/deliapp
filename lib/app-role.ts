import Constants from 'expo-constants';
import type { UserProfile } from '@/shared/types';
import { userHasRole as checkUserHasRole } from '@/lib/role-utils';

export type AppRole = 'public_buyer' | 'customer' | 'courier' | 'provider' | 'admin';
export type BuildRole = AppRole | 'all';

const configuredRole = Constants.expoConfig?.extra?.appRole as BuildRole | undefined;
export const APP_ROLE: BuildRole = configuredRole === 'public_buyer' || configuredRole === 'customer' || configuredRole === 'courier' || configuredRole === 'provider' || configuredRole === 'admin' ? configuredRole : 'all';

export const APP_ROLE_LABEL: Record<AppRole, string> = {
  public_buyer: 'Public Buyer',
  customer: 'Customer',
  courier: 'Courier',
  provider: 'Provider',
  admin: 'Platform Admin',
};

export function userHasRole(user: UserProfile | null | undefined, role: AppRole): boolean {
  return checkUserHasRole(user, role);
}

export function userCanUseBuild(user: UserProfile | null | undefined): boolean {
  return APP_ROLE === 'all' || (!!user && userHasRole(user, APP_ROLE));
}

export function isRoleBuild(role: AppRole): boolean {
  return APP_ROLE === 'all' || APP_ROLE === role;
}
