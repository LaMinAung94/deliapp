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
import { Redirect, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { DeliveryCard } from '@/components/ui/delivery-card';
import { apiListDeliveries } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import type { Delivery } from '@/shared/types';
import { useAuthContext } from '@/lib/auth-context';

const STATE_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Ongoing', value: 'ongoing' },
  { label: 'Arrived', value: 'arrived' },
  { label: 'Completed', value: 'completed' },
  { label: 'Damaged', value: 'damaged' },
  { label: 'Lost', value: 'lost' },
  { label: 'Rejected', value: 'rejected' },
];

export default function DeliveriesScreen() {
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

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['deliveries', debouncedSearch, stateFilter, page],
    queryFn: () =>
      apiListDeliveries({
        page,
        limit: 20,
        search: debouncedSearch || undefined,
        state: stateFilter || undefined,
      }),
  });

  const deliveries: Delivery[] = data?.data ?? [];
  const pagination = data?.pagination;
  const hasMore = pagination ? page < pagination.pages : false;

  const onRefresh = useCallback(async () => {
    setPage(1);
    await refetch();
  }, [refetch]);

  const loadMore = () => {
    if (hasMore && !isFetching) setPage((p) => p + 1);
  };

  if (user?.is_customer) return <Redirect href="/(tabs)" />;

  return (
    <ScreenContainer>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Deliveries</Text>
        {pagination && (
          <Text style={[styles.count, { color: colors.muted }]}>{pagination.total} total</Text>
        )}
      </View>

      <View style={[styles.searchContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
          placeholder="Search delivery, waybill..."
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
          data={deliveries}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isFetching && page === 1} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          renderItem={({ item }) => (
            <DeliveryCard
              delivery={item}
              onPress={() => router.push(`/delivery/${item.id}` as never)}
            />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>No deliveries found</Text>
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
  filterRow: { borderBottomWidth: 1 },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: '500' },
  listContent: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 15 },
  footerLoader: { marginVertical: 16 },
});
