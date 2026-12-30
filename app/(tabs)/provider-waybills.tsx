import { useQuery } from '@tanstack/react-query';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiProviderWaybills } from '@/lib/api-client';

export default function ProviderWaybillsScreen() {
  const colors = useColors();
  const { data: waybills = [], isLoading, refetch } = useQuery({ queryKey: ['provider-waybills'], queryFn: apiProviderWaybills });
  return <ScreenContainer><ScrollView refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => { void refetch(); }} />} contentContainerStyle={styles.content}><Text style={[styles.title, { color: colors.foreground }]}>Waybills</Text><Text style={[styles.muted, { color: colors.muted }]}>Provider waybills with shipment and charge details.</Text>{waybills.length === 0 && <Text style={[styles.empty, { color: colors.muted }]}>No waybills found.</Text>}{waybills.map((waybill) => <View key={waybill.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.row}><Text style={[styles.name, { color: colors.foreground }]}>{waybill.name}</Text><Text style={[styles.state, { color: colors.primary }]}>{waybill.state || '-'}</Text></View><Text style={[styles.detail, { color: colors.foreground }]}>From: {waybill.from_city || '-'}</Text><Text style={[styles.detail, { color: colors.foreground }]}>To: {waybill.to_city || '-'}</Text><Text style={[styles.detail, { color: colors.foreground }]}>Sender: {waybill.sender || '-'}</Text><Text style={[styles.detail, { color: colors.foreground }]}>Weight: {waybill.weight ?? '-'} kg</Text><Text style={[styles.price, { color: colors.success }]}>Price: {(waybill.price || 0).toLocaleString()} {waybill.currency || 'MMK'}</Text></View>)}</ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 36 }, title: { fontSize: 25, fontWeight: '800' }, muted: { fontSize: 13, lineHeight: 19 }, empty: { textAlign: 'center', paddingVertical: 24 }, card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, name: { fontSize: 17, fontWeight: '800' }, state: { fontWeight: '700' }, detail: { fontSize: 14 }, price: { fontSize: 18, fontWeight: '900', marginTop: 4 } });

export const unstable_settings = { title: 'Waybills' };
