import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StateBadge } from './state-badge';
import { useColors } from '@/hooks/use-colors';
import type { Waybill } from '@/shared/types';

interface WaybillCardProps {
  waybill: Waybill;
  onPress?: () => void;
}

export function WaybillCard({ waybill, onPress }: WaybillCardProps) {
  const colors = useColors();

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.header}>
        <Text style={[styles.waybillNo, { color: colors.primary }]}>{waybill.name}</Text>
        <StateBadge state={waybill.state} size="sm" />
      </View>

      <View style={styles.routeRow}>
        <View style={styles.routeItem}>
          <Text style={[styles.routeLabel, { color: colors.muted }]}>From</Text>
          <Text style={[styles.routeValue, { color: colors.foreground }]} numberOfLines={1}>
            {waybill.sender_city_id?.name ?? '—'}
          </Text>
        </View>
        <Text style={[styles.arrow, { color: colors.muted }]}>→</Text>
        <View style={[styles.routeItem, styles.routeItemRight]}>
          <Text style={[styles.routeLabel, { color: colors.muted }]}>To</Text>
          <Text style={[styles.routeValue, { color: colors.foreground }]} numberOfLines={1}>
            {waybill.receiver_city_id?.name ?? '—'}
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: colors.muted }]}>Sender</Text>
          <Text style={[styles.footerValue, { color: colors.foreground }]} numberOfLines={1}>
            {waybill.sender_id?.name ?? '—'}
          </Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: colors.muted }]}>Receiver</Text>
          <Text style={[styles.footerValue, { color: colors.foreground }]} numberOfLines={1}>
            {waybill.receiver_id?.name ?? '—'}
          </Text>
        </View>
        {waybill.cod != null && waybill.cod > 0 && (
          <View style={styles.footerItem}>
            <Text style={[styles.footerLabel, { color: colors.muted }]}>COD</Text>
            <Text style={[styles.footerValue, { color: '#F97316' }]}>
              {waybill.cod.toLocaleString()}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  waybillNo: { fontSize: 15, fontWeight: '700' },
  routeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  routeItem: { flex: 1 },
  routeItemRight: { alignItems: 'flex-end' },
  routeLabel: { fontSize: 11, marginBottom: 2 },
  routeValue: { fontSize: 14, fontWeight: '600' },
  arrow: { fontSize: 18, marginHorizontal: 8 },
  divider: { height: 1, marginBottom: 10 },
  footer: { flexDirection: 'row', gap: 12 },
  footerItem: { flex: 1 },
  footerLabel: { fontSize: 11, marginBottom: 2 },
  footerValue: { fontSize: 13, fontWeight: '500' },
});
