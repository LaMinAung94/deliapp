import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { WaybillCard } from '@/components/ui/waybill-card';
import { apiGetCustomerDashboard, apiListWaybills } from '@/lib/api-client';
import { useAuthContext } from '@/lib/auth-context';
import { useColors } from '@/hooks/use-colors';
import type { Waybill } from '@/shared/types';

const STATE_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Draft', value: 'draft' },
  { label: 'Approved', value: 'approved' },
  { label: 'In Transit', value: 'in_transit' },
  { label: 'Arrived', value: 'arrived' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
];

export default function WaybillsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user } = useAuthContext();
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [page, setPage] = useState(1);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const handleSearchChange = (text: string) => {
    setSearch(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(text);
      setPage(1);
    }, 400);
  };

  const customerSummary = useQuery({ queryKey: ['customer-dashboard', 'waybill-status'], queryFn: apiGetCustomerDashboard, enabled: !!user?.is_customer });
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['waybills', debouncedSearch, stateFilter, page],
    queryFn: () =>
      apiListWaybills({
        page,
        limit: 20,
        search: debouncedSearch || undefined,
        state: stateFilter || undefined,
      }),
  });

  const waybills: Waybill[] = data?.data ?? [];
  const pagination = data?.pagination;
  const hasMore = pagination ? page < pagination.pages : false;

  const onRefresh = useCallback(async () => {
    setPage(1);
    await refetch();
  }, [refetch]);

  const loadMore = () => {
    if (hasMore && !isFetching) setPage((p) => p + 1);
  };

  return (
    <ScreenContainer>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Waybills</Text>
        {pagination && (
          <Text style={[styles.count, { color: colors.muted }]}>{pagination.total} total</Text>
        )}
      </View>

      {user?.is_customer && <View style={styles.statusStrip}>
        {[
          ['All', customerSummary.data?.providers.reduce((sum, provider) => sum + provider.waybill_count, 0) ?? 0, colors.primary],
          ['Active', customerSummary.data?.providers.reduce((sum, provider) => sum + (provider.state_counts?.approved ?? 0) + (provider.state_counts?.in_transit ?? 0) + (provider.state_counts?.arrived ?? 0), 0) ?? 0, '#D97706'],
          ['Completed', customerSummary.data?.providers.reduce((sum, provider) => sum + (provider.state_counts?.completed ?? 0), 0) ?? 0, '#16A34A'],
          ['Cancelled', customerSummary.data?.providers.reduce((sum, provider) => sum + (provider.state_counts?.cancelled ?? 0), 0) ?? 0, '#6B7280'],
        ].map(([label, value, color]) => <View key={String(label)} style={[styles.statusCard, { borderColor: colors.border, backgroundColor: colors.surface }]}><Text style={[styles.statusValue, { color: String(color) }]}>{String(value)}</Text><Text style={[styles.statusLabel, { color: colors.muted }]}>{String(label)}</Text></View>)}
      </View>}

      <View style={[styles.searchContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
          placeholder="Search waybill, sender, receiver..."
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={handleSearchChange}
          returnKeyType="search"
        />
      </View>

      <View style={[styles.filterRow, { borderBottomColor: colors.border }]}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATE_FILTERS}
          keyExtractor={(item) => item.value}
          contentContainerStyle={styles.filterContent}
          renderItem={({ item }) => {
            const isActive = stateFilter === item.value;
            return (
              <TouchableOpacity
                style={[
                  styles.chip,
                  { borderColor: isActive ? colors.primary : colors.border },
                  isActive && { backgroundColor: colors.primary },
                ]}
                onPress={() => { setStateFilter(item.value); setPage(1); }}
              >
                <Text style={[styles.chipText, { color: isActive ? '#fff' : colors.muted }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {isLoading && page === 1 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={waybills}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isFetching && page === 1} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          renderItem={({ item }) => (
            <WaybillCard
              waybill={item}
              onPress={() => router.push(`/waybill/${item.id}` as never)}
            />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>No waybills found</Text>
            </View>
          }
          ListFooterComponent={
            isFetching && page > 1 ? (
              <ActivityIndicator color={colors.primary} style={styles.footerLoader} />
            ) : undefined
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 20, fontWeight: '700' },
  count: { fontSize: 13 },
  searchContainer: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  searchInput: { height: 42, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  statusStrip: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: 'transparent' },
  statusCard: { flex: 1, minHeight: 58, borderWidth: 1, borderRadius: 10, padding: 8 },
  statusValue: { fontSize: 18, fontWeight: '800' },
  statusLabel: { fontSize: 10, marginTop: 2 },
  filterRow: { borderBottomWidth: 1 },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: '500' },
  listContent: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 15 },
  footerLoader: { marginVertical: 16 },
});
