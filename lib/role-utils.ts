export type RoleUser = {
  role?: string;
  is_customer?: boolean;
  is_provider_admin?: boolean;
  is_courier?: boolean;
  is_operator?: boolean;
} | null | undefined;

export type OperationalRole = 'public_buyer' | 'customer' | 'courier' | 'independent_rider' | 'vehicle_driver' | 'provider' | 'admin';

export function userHasRole(user: RoleUser, role: OperationalRole): boolean {
  if (!user) return false;
  if (role === 'admin') return user.is_operator === true || user.role === 'admin';
  if (role === 'provider') return user.is_provider_admin === true;
  if (role === 'courier' || role === 'independent_rider' || role === 'vehicle_driver') return user.is_courier === true || user.role === 'courier';
  if (role === 'customer') return user.is_customer === true;
  return user.role === 'public_buyer' || (user.is_customer === true && !user.is_provider_admin && !user.is_courier && !user.is_operator);
}
