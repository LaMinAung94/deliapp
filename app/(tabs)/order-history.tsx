import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiListMarketplaceOrders } from '@/lib/api-client';
import type { MarketplaceOrder } from '@/shared/types';

const steps: MarketplaceOrder['state'][] = ['pending', 'accepted', 'pickup_requested', 'completed'];
const labels: Record<string, string> = { pending: 'Placed', accepted: 'Accepted', pickup_requested: 'Pickup requested', completed: 'Completed', cancelled: 'Cancelled' };

function OrderProgress({ order, colors }: { order: MarketplaceOrder; colors: ReturnType<typeof useColors> }) {
  if (order.state === 'cancelled') return <View style={[styles.cancelled, { backgroundColor: '#FEF2F2' }]}><Text style={{ color: colors.error, fontWeight: '900' }}>Order cancelled</Text></View>;
  const active = steps.indexOf(order.state);
  return <View style={styles.progress}>{steps.map((step, index) => <View key={step} style={styles.step}><View style={[styles.dot, { backgroundColor: index <= active ? colors.primary : colors.border }]} /><Text style={[styles.stepLabel, { color: index <= active ? colors.foreground : colors.muted }]}>{labels[step]}</Text>{index < steps.length - 1 && <View style={[styles.line, { backgroundColor: index < active ? colors.primary : colors.border }]} />}</View>)}</View>;
}

export default function OrderHistoryScreen() {
  const colors = useColors();
  const router = useRouter();
  const orders = useQuery({ queryKey: ['marketplace-orders'], queryFn: () => apiListMarketplaceOrders(false), refetchInterval: 20000 });
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={orders.isFetching} onRefresh={() => { void orders.refetch(); }} tintColor={colors.primary} />}><Text style={[styles.title, { color: colors.foreground }]}>Order History</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Track your marketplace orders from the moment they are placed until pickup and completion.</Text>{orders.isLoading && <ActivityIndicator color={colors.primary} />}{!orders.isLoading && orders.data?.length === 0 && <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={{ color: colors.muted }}>No marketplace orders yet.</Text></View>}{orders.data?.map((order) => <TouchableOpacity key={order.id} onPress={() => router.push(`/marketplace-order/${order.id}` as never)} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.header}><View><Text style={[styles.orderName, { color: colors.foreground }]}>{order.name}</Text><Text style={{ color: colors.muted }}>{order.shop_name}</Text></View><Text style={[styles.state, { color: order.state === 'cancelled' ? colors.error : colors.primary }]}>{labels[order.state]}</Text></View><Text style={[styles.amount, { color: colors.foreground }]}>{order.total_amount.toLocaleString()} {order.currency}</Text><OrderProgress order={order} colors={colors} /><Text style={[styles.link, { color: colors.primary }]}>View order details →</Text></TouchableOpacity>)}</ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 48 }, title: { fontSize: 28, fontWeight: '900' }, subtitle: { fontSize: 14, lineHeight: 20 }, card: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 11 }, header: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, orderName: { fontSize: 17, fontWeight: '900' }, state: { fontSize: 12, fontWeight: '900' }, amount: { fontSize: 20, fontWeight: '900' }, progress: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }, step: { flex: 1, alignItems: 'center', position: 'relative', gap: 5 }, dot: { width: 12, height: 12, borderRadius: 6, zIndex: 2 }, line: { height: 2, position: 'absolute', top: 5, left: '50%', right: '-50%' }, stepLabel: { fontSize: 10, textAlign: 'center', lineHeight: 14 }, cancelled: { borderRadius: 9, padding: 10 }, link: { fontWeight: '900', fontSize: 12 }, empty: { borderWidth: 1, borderRadius: 14, padding: 18 } });
