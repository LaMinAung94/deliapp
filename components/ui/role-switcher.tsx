import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { userHasRole } from '@/lib/app-role';
import { useAuthContext } from '@/lib/auth-context';

const actions = {
  public_buyer: [
    { title: 'Browse shops', subtitle: 'Compare vendors and customer pricing', icon: 'bag.fill' as const, href: '/(tabs)/marketplace' },
    { title: 'My orders', subtitle: 'Track, edit, or cancel pending orders', icon: 'shippingbox.fill' as const, href: '/(tabs)/marketplace' },
  ],
  customer: [
    { title: 'Shop orders', subtitle: 'Accept buyer orders and notify them', icon: 'bell.fill' as const, href: '/(tabs)/marketplace' },
    { title: 'Request pickup', subtitle: 'Send accepted orders to a provider', icon: 'shippingbox.fill' as const, href: '/(tabs)/marketplace' },
  ],
  courier: [
    { title: 'Assigned deliveries', subtitle: 'View and update your route', icon: 'map.fill' as const, href: '/(tabs)/deliveries' },
    { title: 'Scan waybill', subtitle: 'Assign or verify a logistics barcode', icon: 'qrcode.viewfinder' as const, href: '/(tabs)/scanner' },
  ],
  provider: [
    { title: 'Provider customers', subtitle: 'Review customer accounts and prices', icon: 'person.2.fill' as const, href: '/(tabs)/provider-customers' },
    { title: 'Provider wallet', subtitle: 'Top up and review payment receipts', icon: 'creditcard.fill' as const, href: '/(tabs)/provider-topup' },
  ],
  admin: [
    { title: 'Provider controls', subtitle: 'Enable, disable, and configure providers', icon: 'gear' as const, href: '/(tabs)/admin' },
    { title: 'Product inventory', subtitle: 'Create, update, and archive products', icon: 'cube.box.fill' as const, href: '/(tabs)/admin' },
  ],
} as const;

export function RoleSwitcher() {
  const { user } = useAuthContext();
  const colors = useColors();
  const router = useRouter();
  const role = userHasRole(user, 'admin') ? 'admin' : userHasRole(user, 'provider') ? 'provider' : userHasRole(user, 'courier') ? 'courier' : user?.role === 'public_buyer' ? 'public_buyer' : 'customer';
  const roleLabel = role === 'public_buyer' ? 'Public buyer workspace' : role === 'customer' ? 'Customer workspace' : role === 'courier' ? 'Courier workspace' : role === 'provider' ? 'Provider workspace' : 'Admin workspace';

  return <View style={styles.container}>
    <View style={[styles.heading, { borderBottomColor: colors.border }]}><View><Text style={[styles.kicker, { color: colors.primary }]}>ACTIVE ROLE</Text><Text style={[styles.role, { color: colors.foreground }]}>{roleLabel}</Text></View><View style={[styles.dot, { backgroundColor: colors.success }]} /></View>
    <View style={styles.grid}>{actions[role].map((action) => <Pressable key={action.title} onPress={() => router.push(action.href as never)} style={({ pressed }) => [styles.action, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && styles.pressed]}><View style={[styles.icon, { backgroundColor: `${colors.primary}16` }]}><IconSymbol name={action.icon} size={22} color={colors.primary} /></View><Text style={[styles.actionTitle, { color: colors.foreground }]}>{action.title}</Text><Text style={[styles.actionSubtitle, { color: colors.muted }]}>{action.subtitle}</Text><Text style={[styles.open, { color: colors.primary }]}>Open →</Text></Pressable>)}</View>
  </View>;
}

const styles = StyleSheet.create({ container: { marginTop: 18, gap: 11 }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, paddingBottom: 10 }, kicker: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2 }, role: { fontSize: 18, fontWeight: '900', marginTop: 2 }, dot: { width: 10, height: 10, borderRadius: 5 }, grid: { flexDirection: 'row', gap: 10 }, action: { flex: 1, minHeight: 146, borderWidth: 1, borderRadius: 14, padding: 12, gap: 5 }, pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] }, icon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 3 }, actionTitle: { fontSize: 14, fontWeight: '900' }, actionSubtitle: { fontSize: 11, lineHeight: 16, flex: 1 }, open: { fontSize: 12, fontWeight: '900' } });
