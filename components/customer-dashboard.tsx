import { useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { WaybillCard } from '@/components/ui/waybill-card';
import { KingOfExpressBrand } from '@/components/ui/king-of-express-brand';
import { RoleSwitcher } from '@/components/ui/role-switcher';
import { useColors } from '@/hooks/use-colors';
import { apiGetCustomerDashboard, apiListPickupRequests, apiListWalletTopups, apiListWaybills } from '@/lib/api-client';
import type { ProviderSummary, Waybill } from '@/shared/types';

const formatMoney = (value: unknown) => {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount.toLocaleString() : '0';
};

export function CustomerDashboard() {
  const colors = useColors();
  const router = useRouter();
  const dashboard = useQuery({ queryKey: ['customer-dashboard'], queryFn: apiGetCustomerDashboard });
  const waybills = useQuery({ queryKey: ['customer-waybills'], queryFn: () => apiListWaybills({ limit: 5 }) });
  const pickups = useQuery({ queryKey: ['customer-pickups'], queryFn: () => apiListPickupRequests({ limit: 5 }) });
  const topups = useQuery({ queryKey: ['customer-topups'], queryFn: apiListWalletTopups });
  const refresh = useCallback(async () => { await Promise.all([dashboard.refetch(), waybills.refetch(), pickups.refetch(), topups.refetch()]); }, [dashboard, waybills, pickups, topups]);
  const loading = dashboard.isLoading || waybills.isLoading;
  const recentWaybills: Waybill[] = waybills.data?.data ?? [];
  const providers: ProviderSummary[] = dashboard.data?.providers ?? [];
  const counts = providers.reduce<Record<string, number>>((result, provider) => {
    Object.entries(provider.state_counts ?? {}).forEach(([state, count]) => { result[state] = (result[state] ?? 0) + Number(count ?? 0); });
    return result;
  }, {});
  const total = providers.reduce((sum, provider) => sum + provider.waybill_count, 0);
  const active = (counts.in_transit ?? 0) + (counts.arrived ?? 0) + (counts.approved ?? 0);

  if (loading) return <ScreenContainer><View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View></ScreenContainer>;

  return (
    <ScreenContainer>
      <ScrollView refreshControl={<RefreshControl refreshing={dashboard.isFetching || waybills.isFetching} onRefresh={refresh} tintColor={colors.primary} />} contentContainerStyle={styles.content}>
        <View style={[styles.brandPanel, { backgroundColor: colors.surface, borderColor: colors.border }]}><KingOfExpressBrand width={220} compact /></View>
        <View style={[styles.hero, { backgroundColor: colors.primary }]}><Text style={styles.heroEyebrow}>AOK LOGISTICS</Text><Text style={styles.heroTitle}>Your logistics, in one place</Text><Text style={styles.heroText}>Choose a logistics company, request pickup, and track every waybill.</Text></View>
        <View style={{ marginHorizontal: 16 }}><RoleSwitcher /></View>

        <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: colors.foreground }]}>YOUR WAYBILL STATUS</Text><TouchableOpacity onPress={() => router.push('/(tabs)/waybills' as never)}><Text style={{ color: colors.primary, fontWeight: '700' }}>View all</Text></TouchableOpacity></View>
        <View style={styles.statusGrid}>
          {[
            ['All', total, colors.primary],
            ['Active', active, '#D97706'],
            ['Completed', counts.completed ?? 0, '#16A34A'],
            ['Cancelled', counts.cancelled ?? 0, '#6B7280'],
          ].map(([label, value, color]) => <TouchableOpacity key={String(label)} style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => router.push('/(tabs)/waybills' as never)}><Text style={[styles.statusValue, { color: String(color) }]}>{String(value)}</Text><Text style={[styles.statusLabel, { color: colors.muted }]}>{String(label)}</Text></TouchableOpacity>)}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>LOGISTICS COMPANIES</Text>
        {providers.length === 0 ? <Text style={{ color: colors.muted, marginHorizontal: 16 }}>No pickup-enabled logistics companies are available.</Text> : providers.map((provider) => <TouchableOpacity key={provider.id} onPress={() => router.push({ pathname: '/(tabs)/pickup' as never, params: { companyId: String(provider.id) } })} style={[styles.providerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.row}><View><Text style={[styles.providerName, { color: colors.foreground }]}>{provider.name}</Text><Text style={[styles.providerCode, { color: colors.muted }]}>{provider.provider_code ?? 'Provider'}</Text></View><Text style={[styles.pickupLink, { color: colors.primary }]}>Request Pickup</Text></View><View style={styles.providerStats}><View><Text style={[styles.statLabel, { color: colors.muted }]}>Prepaid Balance</Text><Text style={[styles.statValue, { color: colors.foreground }]}>{formatMoney(provider.wallet_balance)} {provider.currency ?? 'MMK'}</Text></View><View><Text style={[styles.statLabel, { color: colors.muted }]}>Waybills</Text><Text style={[styles.statValue, { color: colors.foreground }]}>{provider.waybill_count}</Text></View><View><Text style={[styles.statLabel, { color: colors.muted }]}>Pickup Fee</Text><Text style={[styles.statValue, { color: provider.pickup_charge > 0 ? colors.foreground : '#16A34A' }]}>{provider.pickup_charge > 0 ? `${formatMoney(provider.pickup_charge)} ${provider.currency ?? 'MMK'}` : 'Free'}</Text></View></View><Text style={[styles.threshold, { color: colors.muted }]}>{provider.state_counts?.completed ?? 0} completed · {provider.state_counts?.in_transit ?? 0} in transit · 10 or more waybills: free pickup charge.</Text></TouchableOpacity>)}
        <View style={styles.actionRow}><TouchableOpacity style={[styles.action, { backgroundColor: colors.primary }]} onPress={() => router.push('/(tabs)/pickup' as never)}><Text style={styles.actionText}>New Pickup</Text></TouchableOpacity><TouchableOpacity style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]} onPress={() => router.push('/(tabs)/wallet' as never)}><Text style={[styles.actionText, { color: colors.foreground }]}>Wallet</Text></TouchableOpacity><TouchableOpacity style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]} onPress={() => router.push('/(tabs)/notifications' as never)}><Text style={[styles.actionText, { color: colors.foreground }]}>Alerts</Text></TouchableOpacity></View>
        {topups.data && topups.data.length > 0 && <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.cardTitle, { color: colors.foreground }]}>Latest wallet top-up</Text><Text style={[styles.cardText, { color: colors.muted }]}>{topups.data[0].name} · {formatMoney(topups.data[0].amount)} {topups.data[0].currency ?? 'MMK'} · {topups.data[0].state}</Text></View>}
        <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: colors.foreground }]}>RECENT WAYBILLS</Text><TouchableOpacity onPress={() => router.push('/(tabs)/waybills' as never)}><Text style={{ color: colors.primary, fontWeight: '600' }}>See all</Text></TouchableOpacity></View>
        {recentWaybills.length === 0 ? <Text style={{ color: colors.muted, marginHorizontal: 16 }}>No waybills yet.</Text> : recentWaybills.map((waybill) => <WaybillCard key={waybill.id} waybill={waybill} onPress={() => router.push(`/waybill/${waybill.id}` as never)} />)}
        {(pickups.data?.data.length ?? 0) > 0 && <View><Text style={[styles.sectionTitle, { color: colors.foreground }]}>LATEST PICKUP</Text><Text style={[styles.cardText, { color: colors.muted, marginHorizontal: 16 }]}>{pickups.data?.data[0].name} · {pickups.data?.data[0].waybill_count ?? 0} waybills · {pickups.data?.data[0].state}</Text></View>}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 }, brandPanel: { paddingTop: 16, paddingBottom: 10, alignItems: 'center' }, hero: { padding: 22, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }, heroEyebrow: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '700', letterSpacing: 1 }, heroTitle: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 6 }, heroText: { color: 'rgba(255,255,255,0.82)', fontSize: 13, lineHeight: 19, marginTop: 6 }, sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.7, marginHorizontal: 16, marginTop: 20, marginBottom: 10 }, sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginTop: 12, marginBottom: 2 }, statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 16 }, statusCard: { width: '48%', minHeight: 78, borderWidth: 1, borderRadius: 12, padding: 12 }, statusValue: { fontSize: 22, fontWeight: '800' }, statusLabel: { fontSize: 12, marginTop: 4 }, providerCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginHorizontal: 16, marginBottom: 10, gap: 12 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, providerName: { fontSize: 16, fontWeight: '700' }, providerCode: { fontSize: 12, marginTop: 2 }, pickupLink: { fontSize: 12, fontWeight: '700' }, providerStats: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, statLabel: { fontSize: 10 }, statValue: { fontSize: 13, fontWeight: '700', marginTop: 3 }, threshold: { fontSize: 11, lineHeight: 16 }, actionRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 6 }, action: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10 }, actionText: { color: '#fff', fontWeight: '700' }, infoCard: { marginHorizontal: 16, marginTop: 16, borderWidth: 1, borderRadius: 12, padding: 14 }, cardTitle: { fontWeight: '700', marginBottom: 4 }, cardText: { fontSize: 13, lineHeight: 19 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
