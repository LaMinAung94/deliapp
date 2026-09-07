import Constants from 'expo-constants';
import type { UserProfile } from '@/shared/types';

export type AppRole = 'public_buyer' | 'customer' | 'courier' | 'provider';

const configuredRole = Constants.expoConfig?.extra?.appRole;
export const APP_ROLE: AppRole = configuredRole === 'public_buyer' || configuredRole === 'customer' || configuredRole === 'provider' ? configuredRole : 'courier';

export const APP_ROLE_LABEL: Record<AppRole, string> = {
  public_buyer: 'Public Buyer',
  customer: 'AOK Customer',
  courier: 'AOK Courier',
  provider: 'AOK Provider',
};

export function userCanUseBuild(user: UserProfile | null | undefined): boolean {
  if (!user) return false;
  if (APP_ROLE === 'public_buyer') return user.is_customer === true || user.role === 'public_buyer';
  if (APP_ROLE === 'customer') return user.is_customer === true;
  if (APP_ROLE === 'provider') return user.is_provider_admin === true;
  return user.is_customer !== true && user.is_provider_admin !== true;
}

export function isRoleBuild(role: AppRole): boolean {
  return APP_ROLE === role;
}
