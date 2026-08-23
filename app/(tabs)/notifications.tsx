import { useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, StyleSheet, RefreshControl } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { apiListNotifications, apiMarkNotificationRead } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import type { NotificationItem } from '@/shared/types';

export default function NotificationsScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const { data = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiListNotifications(false),
  });
  const readMutation = useMutation({
    mutationFn: (id: number) => apiMarkNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const refresh = useCallback(() => { refetch(); }, [refetch]);

  const renderItem = ({ item }: { item: NotificationItem }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, !item.is_read && { borderLeftColor: colors.primary, borderLeftWidth: 4 }]}
      onPress={() => !item.is_read && readMutation.mutate(item.id)}
    >
      <View style={styles.cardHeader}>
        <Text style={[styles.title, { color: colors.foreground }]}>{item.title}</Text>
        <Text style={[styles.date, { color: colors.muted }]}>{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</Text>
      </View>
      <Text style={[styles.message, { color: colors.muted }]}>{item.message}</Text>
      {!item.is_read && <Text style={[styles.unread, { color: colors.primary }]}>Tap to mark as read</Text>}
    </TouchableOpacity>
  );

  return (
    <ScreenContainer>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Notifications</Text>
        <Text style={[styles.count, { color: colors.muted }]}>{data.length} recent</Text>
      </View>
      {isLoading ? <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View> : (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refresh} tintColor={colors.primary} />}
          ListEmptyComponent={<View style={styles.center}><Text style={{ color: colors.muted }}>No notifications</Text></View>}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  count: { fontSize: 13 },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  card: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 8 },
  cardHeader: { gap: 4 },
  title: { fontSize: 15, fontWeight: '700' },
  date: { fontSize: 11 },
  message: { fontSize: 14, lineHeight: 20 },
  unread: { fontSize: 12, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
