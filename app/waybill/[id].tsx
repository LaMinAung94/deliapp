import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { StateBadge } from '@/components/ui/state-badge';
import { apiGetWaybill } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WaybillBluetoothPrint } from '@/components/waybill-bluetooth-print';

interface DetailRowProps {
  label: string;
  value?: string | number | null;
  colors: ReturnType<typeof useColors>;
  last?: boolean;
  valueColor?: string;
}

function DetailRow({ label, value, colors, last, valueColor }: DetailRowProps) {
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.detailRow, width < 360 && styles.detailRowCompact, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <Text style={[styles.detailLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.detailValue, width < 360 && styles.detailValueCompact, { color: valueColor ?? colors.foreground }]}>
        {value != null && value !== '' ? String(value) : '—'}
      </Text>
    </View>
  );
}

export default function WaybillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const { data: waybill, isLoading, error } = useQuery({
    queryKey: ['waybill', id],
    queryFn: () => apiGetWaybill(Number(id)),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (error || !waybill) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <Text style={[styles.errorText, { color: colors.error }]}>Failed to load waybill</Text>
          <TouchableOpacity onPress={() => router.back()} style={[styles.backButton, { borderColor: colors.border }]}>
            <Text style={{ color: colors.primary }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.screenBody}>
      <View style={[styles.navBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={[styles.backBtnText, { color: colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]} numberOfLines={1} ellipsizeMode="middle">{waybill.name}</Text>
        <View style={styles.navRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 96 }]}
      >
        <View style={[styles.contentColumn, width >= 700 && styles.contentColumnTablet]}>
        <View style={[styles.statusHeader, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.waybillNo, { color: colors.primary }]}>{waybill.name}</Text>
          <StateBadge state={waybill.state} />
          {waybill.company_id && <Text style={[styles.dateText, { color: colors.muted }]}>Logistics: {waybill.company_id.name}</Text>}
          {waybill.pickup_request_id && <Text style={[styles.dateText, { color: colors.muted }]}>Pickup: {waybill.pickup_request_id.name}</Text>}
          {waybill.waybill_date && (
            <Text style={[styles.dateText, { color: colors.muted }]}>Date: {waybill.waybill_date}</Text>
          )}
          <WaybillBluetoothPrint waybill={waybill} />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>ROUTE</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <DetailRow label="From City" value={waybill.sender_city_id?.name} colors={colors} />
            <DetailRow label="To City" value={waybill.receiver_city_id?.name} colors={colors} last />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>PARTIES</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <DetailRow label="Sender" value={waybill.sender_id?.name} colors={colors} />
            <DetailRow label="Receiver" value={waybill.receiver_id?.name} colors={colors} last />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>SHIPMENT DETAILS</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <DetailRow label="Weight" value={waybill.weight != null ? `${waybill.weight} kg` : null} colors={colors} />
            <DetailRow label="Service Type" value={waybill.service_type_id?.name} colors={colors} />
            <DetailRow label="Priority" value={waybill.priority} colors={colors} />
            <DetailRow label="Operating Unit" value={waybill.operating_unit_id?.name} colors={colors} last />
          </View>
        </View>

        {waybill.deliveries && waybill.deliveries.length > 0 && <View style={styles.section}><Text style={[styles.sectionTitle, { color: colors.muted }]}>DELIVERY PROGRESS</Text><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{waybill.deliveries.map((delivery) => <DetailRow key={delivery.id} label={delivery.name} value={delivery.state} colors={colors} last={false} valueColor={delivery.state === 'completed' ? '#16A34A' : colors.primary} />)}</View></View>}

        {waybill.tracking && waybill.tracking.length > 0 && <View style={styles.section}><Text style={[styles.sectionTitle, { color: colors.muted }]}>TRACKING TIMELINE</Text><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{waybill.tracking.map((event, index) => <View key={`${event.tracking_time}-${index}`} style={[styles.timelineRow, { borderBottomColor: colors.border }]}><Text style={[styles.timelineState, { color: colors.primary }]}>{event.state}</Text><Text style={[styles.timelineMessage, { color: colors.foreground }]}>{event.message}</Text><Text style={[styles.dateText, { color: colors.muted }]}>{event.tracking_time}</Text></View>)}</View></View>}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>FINANCIALS</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <DetailRow label="Payment By" value={waybill.payment_by_id?.name} colors={colors} />
            <DetailRow label="Payment Type" value={waybill.payment_type_id?.name} colors={colors} />
            <DetailRow label="Service Charges" value={waybill.service_charges?.toLocaleString()} colors={colors} />
            <DetailRow
              label="COD Amount"
              value={waybill.cod?.toLocaleString()}
              colors={colors}
              valueColor={waybill.cod ? '#F97316' : undefined}
            />
            <DetailRow label="Net Service Charges" value={waybill.net_service_charges?.toLocaleString()} colors={colors} last />
          </View>
        </View>
        </View>
      </ScrollView>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorText: { fontSize: 16, marginBottom: 16 },
  backButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, borderWidth: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { paddingRight: 12 },
  backBtnText: { fontSize: 15, fontWeight: '600' },
  navTitle: { flex: 1, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  navRight: { width: 60 },
  screenBody: { flex: 1, minHeight: 0 },
  scrollView: { flex: 1, minHeight: 0 },
  scrollContent: { flexGrow: 1, paddingTop: 4, paddingHorizontal: 4 },
  contentColumn: { width: '100%' },
  contentColumnTablet: { maxWidth: 980, alignSelf: 'center' },
  statusHeader: { margin: 16, borderRadius: 12, borderWidth: 1, padding: 16, alignItems: 'flex-start', gap: 8 },
  waybillNo: { fontSize: 20, fontWeight: '800' },
  dateText: { fontSize: 13 },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: 8 },
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  detailLabel: { fontSize: 14, flex: 1, flexShrink: 1 },
  detailValue: { fontSize: 14, fontWeight: '500', flex: 1.5, flexShrink: 1, minWidth: 0, textAlign: 'right' },
  detailRowCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 4 },
  detailValueCompact: { textAlign: 'left' },
  timelineRow: { padding: 13, borderBottomWidth: 1, gap: 3 },
  timelineState: { fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  timelineMessage: { fontSize: 13 },
});
