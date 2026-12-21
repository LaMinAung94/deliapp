import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { StatCard } from '@/components/ui/stat-card';
import { WaybillCard } from '@/components/ui/waybill-card';
import { DeliveryCard } from '@/components/ui/delivery-card';
import { CustomerDashboard } from '@/components/customer-dashboard';
import { ProviderDashboard } from '@/components/provider-dashboard';
import { KingOfExpressBrand } from '@/components/ui/king-of-express-brand';
import { RoleSwitcher } from '@/components/ui/role-switcher';
import { useAuthContext } from '@/lib/auth-context';
import { apiGetCourierMonthlySummary, apiListWaybills, apiListDeliveries } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import type { Waybill, Delivery } from '@/shared/types';

export default function HomeScreen() {
  const { user } = useAuthContext();
  const colors = useColors();
  const router = useRouter();
  const isCustomer = user?.is_customer === true;
  const isProviderAdmin = user?.is_provider_admin === true;
  const canLoadCourierHome = !!user && !isCustomer && !isProviderAdmin;

  const {
    data: waybillsData,
    isLoading: wLoading,
    refetch: refetchWaybills,
  } = useQuery({
    queryKey: ['waybills', 'recent'],
    queryFn: () => apiListWaybills({ limit: 5 }),
    enabled: canLoadCourierHome,
  });


  const {
    data: courierSummaries = [],
    isLoading: mLoading,
    refetch: refetchCourierSummary,
  } = useQuery({
    queryKey: ['courier-monthly-summary'],
    queryFn: apiGetCourierMonthlySummary,
    enabled: canLoadCourierHome,
  });


  const {
    data: deliveriesData,
    isLoading: dLoading,
    refetch: refetchDeliveries,
  } = useQuery({
    queryKey: ['deliveries', 'recent'],
    queryFn: () => apiListDeliveries({ limit: 5 }),
    enabled: canLoadCourierHome,
  });


  const isRefreshing = wLoading || dLoading || mLoading;

  const onRefresh = useCallback(async () => {
    await Promise.all([refetchWaybills(), refetchDeliveries(), refetchCourierSummary()]);
  }, [refetchWaybills, refetchDeliveries, refetchCourierSummary]);

  if (isCustomer) return <CustomerDashboard />;
  if (isProviderAdmin) return <ProviderDashboard />;
  if (!user) return null;

  const waybills: Waybill[] = waybillsData?.data ?? [];
  const deliveries: Delivery[] = deliveriesData?.data ?? [];

  const totalWaybills = waybillsData?.pagination?.total ?? 0;
  const totalDeliveries = deliveriesData?.pagination?.total ?? 0;
  const pendingDeliveries = deliveries.filter((d) =>
    ['assigned', 'accepted', 'ongoing', 'arrived'].includes(d.state)
  ).length;
  const completedToday = deliveries.filter((d) => d.state === 'completed').length;
  const monthly = courierSummaries.reduce((result, summary) => ({
    pickup_waybill_count: result.pickup_waybill_count + summary.pickup_waybill_count,
    pickup_total_distance: result.pickup_total_distance + summary.pickup_total_distance,
    completed_waybill_count: result.completed_waybill_count + summary.completed_waybill_count,
    completed_total_distance: result.completed_total_distance + summary.completed_total_distance,
    rejected_waybill_count: result.rejected_waybill_count + summary.rejected_waybill_count,
    rejected_total_distance: result.rejected_total_distance + summary.rejected_total_distance,
    cancelled_waybill_count: result.cancelled_waybill_count + summary.cancelled_waybill_count,
    cancelled_total_distance: result.cancelled_total_distance + summary.cancelled_total_distance,
  }), { pickup_waybill_count: 0, pickup_total_distance: 0, completed_waybill_count: 0, completed_total_distance: 0, rejected_waybill_count: 0, rejected_total_distance: 0, cancelled_waybill_count: 0, cancelled_total_distance: 0 });

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={[styles.headerSection, { backgroundColor: colors.primary }]}>
          <View style={styles.brandBadge}><KingOfExpressBrand width={150} compact /></View>
          <Text style={styles.greeting}>{greeting()},</Text>
          <Text style={styles.userName}>{user?.name ?? 'Driver'}</Text>
          <Text style={styles.headerSub}>AOK Logistics</Text>
        </View>

        <View style={styles.body}>
          <RoleSwitcher />
          {/* Stats Row */}
          <View style={styles.statsRow}>
            <StatCard label="Total Waybills" value={totalWaybills} color={colors.primary} />
            <StatCard label="Total Deliveries" value={totalDeliveries} color="#7C3AED" />
          </View>
          <View style={styles.statsRow}>
            <StatCard label="Active Jobs" value={pendingDeliveries} color="#D97706" />
            <StatCard label="Completed" value={completedToday} color="#16A34A" />
          </View>

          <Text style={[styles.monthlyTitle, { color: colors.foreground }]}>CURRENT MONTH PERFORMANCE</Text>
          <View style={styles.statsRow}><StatCard label="Pickup Waybills" value={monthly.pickup_waybill_count} color={colors.primary} /><StatCard label="Pickup km" value={monthly.pickup_total_distance.toFixed(1)} color="#0891B2" /></View>
          <View style={styles.statsRow}><StatCard label="Completed / km" value={`${monthly.completed_waybill_count} / ${monthly.completed_total_distance.toFixed(1)}`} color="#16A34A" /><StatCard label="Rejected / km" value={`${monthly.rejected_waybill_count} / ${monthly.rejected_total_distance.toFixed(1)}`} color="#DC2626" /></View>
          <View style={styles.statsRow}><StatCard label="Cancelled / km" value={`${monthly.cancelled_waybill_count} / ${monthly.cancelled_total_distance.toFixed(1)}`} color="#6B7280" /><View style={{ flex: 1 }} /></View>

          {/* Recent Waybills */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Waybills</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/waybills' as never)}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>See All</Text>
              </TouchableOpacity>
            </View>
            {wLoading ? (
              <ActivityIndicator color={colors.primary} style={styles.loader} />
            ) : waybills.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.muted }]}>No waybills found</Text>
            ) : (
              waybills.map((w) => (
                <WaybillCard
                  key={w.id}
                  waybill={w}
                  onPress={() => router.push(`/waybill/${w.id}` as never)}
                />
              ))
            )}
          </View>

          {/* Recent Deliveries */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Deliveries</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/deliveries' as never)}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>See All</Text>
              </TouchableOpacity>
            </View>
            {dLoading ? (
              <ActivityIndicator color={colors.primary} style={styles.loader} />
            ) : deliveries.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.muted }]}>No deliveries found</Text>
            ) : (
              deliveries.map((d) => (
                <DeliveryCard
                  key={d.id}
                  delivery={d}
                  onPress={() => router.push(`/delivery/${d.id}` as never)}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1 },
  brandBadge: { alignSelf: 'flex-start', marginBottom: 14 },
  headerSection: {
    paddingTop: 20,
    paddingBottom: 28,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  greeting: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
  userName: { fontSize: 24, color: '#fff', fontWeight: '800', marginTop: 2 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  body: { padding: 16, gap: 4 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  section: { marginTop: 8 },
  monthlyTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.7, marginTop: 12, marginBottom: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  seeAll: { fontSize: 14, fontWeight: '600' },
  loader: { marginVertical: 20 },
  emptyText: { textAlign: 'center', fontSize: 14, marginVertical: 20 },
});
