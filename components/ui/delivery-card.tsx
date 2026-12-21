import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StateBadge } from './state-badge';
import { useColors } from '@/hooks/use-colors';
import type { Delivery } from '@/shared/types';

interface DeliveryCardProps {
  delivery: Delivery;
  onPress?: () => void;
}

const PRIORITY_COLOR: Record<string, string> = {
  high: '#DC2626',
  medium: '#D97706',
  low: '#64748B',
};

export function DeliveryCard({ delivery, onPress }: DeliveryCardProps) {
  const colors = useColors();
  const priorityColor = PRIORITY_COLOR[delivery.priority ?? 'low'] ?? colors.muted;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.deliveryNo, { color: colors.primary }]}>{delivery.name}</Text>
          {delivery.company_id && <Text style={[styles.waybillRef, { color: colors.muted }]}>Company: {delivery.company_id.name}</Text>}
          {delivery.waybill_id && (
            <Text style={[styles.waybillRef, { color: colors.muted }]}>
              WB: {delivery.waybill_id.name}
            </Text>
          )}
        </View>
        <View style={styles.headerRight}>
          <StateBadge state={delivery.state} size="sm" />
          {delivery.priority && delivery.priority !== 'low' && (
            <Text style={[styles.priority, { color: priorityColor }]}>
              {delivery.priority.toUpperCase()}
            </Text>
          )}
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: colors.muted }]}>Receiver</Text>
          <Text style={[styles.footerValue, { color: colors.foreground }]} numberOfLines={1}>
            {delivery.receiver_id?.name ?? '—'}
          </Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: colors.muted }]}>Destination</Text>
          <Text style={[styles.footerValue, { color: colors.foreground }]} numberOfLines={1}>
            {delivery.receiver_city_id?.name ?? '—'}
          </Text>
        </View>
        {delivery.to_collected_amount > 0 && (
          <View style={styles.footerItem}>
            <Text style={[styles.footerLabel, { color: colors.muted }]}>Collect</Text>
            <Text style={[styles.footerValue, { color: '#F97316' }]}>
              {delivery.to_collected_amount.toLocaleString()}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  headerLeft: { flex: 1, marginRight: 8 },
  headerRight: { alignItems: 'flex-end', gap: 4 },
  deliveryNo: { fontSize: 15, fontWeight: '700' },
  waybillRef: { fontSize: 12, marginTop: 2 },
  priority: { fontSize: 10, fontWeight: '700', marginTop: 2 },
  divider: { height: 1, marginBottom: 10 },
  footer: { flexDirection: 'row', gap: 12 },
  footerItem: { flex: 1 },
  footerLabel: { fontSize: 11, marginBottom: 2 },
  footerValue: { fontSize: 13, fontWeight: '500' },
});
