import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiApproveProviderCustomerTopup, apiProviderWalletTopups, apiRejectProviderCustomerTopup, getApiErrorMessage } from '@/lib/api-client';

export default function ProviderTopupApprovalsScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const { data: topups = [], isLoading, refetch } = useQuery({ queryKey: ['provider-wallet-topups', 'pending'], queryFn: () => apiProviderWalletTopups('pending') });
  const action = async (id: number, approve: boolean) => {
    try {
      if (approve) await apiApproveProviderCustomerTopup(id);
      else await apiRejectProviderCustomerTopup(id, 'Rejected by provider operator');
      await queryClient.invalidateQueries({ queryKey: ['provider-wallet-topups'] });
      Alert.alert(approve ? 'Approved' : 'Rejected', approve ? 'Customer wallet has been credited.' : 'Customer top-up was rejected.');
    } catch (error: unknown) {
      Alert.alert('Action failed', getApiErrorMessage(error, 'Unable to update this top-up.'));
    }
  };
  return <ScreenContainer><ScrollView refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => { void refetch(); }} />} contentContainerStyle={styles.content}><Text style={[styles.title, { color: colors.foreground }]}>Customer Top-ups</Text><Text style={[styles.muted, { color: colors.muted }]}>Approve or reject pending customer wallet deposits for this provider only.</Text>{topups.length === 0 && <Text style={[styles.empty, { color: colors.muted }]}>No pending customer top-ups.</Text>}{topups.map((topup) => <View key={topup.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.name, { color: colors.foreground }]}>{topup.customer_id?.name || 'Customer'}</Text><Text style={[styles.amount, { color: colors.primary }]}>{topup.amount.toLocaleString()} {topup.currency || 'MMK'}</Text><Text style={[styles.muted, { color: colors.muted }]}>Reference: {topup.transfer_reference || '-'}</Text>{topup.submitted_at && <Text style={[styles.muted, { color: colors.muted }]}>Submitted: {topup.submitted_at}</Text>}<View style={styles.actions}><TouchableOpacity style={[styles.button, { backgroundColor: colors.success }]} onPress={() => action(topup.id, true)}><Text style={styles.buttonText}>Approve</Text></TouchableOpacity><TouchableOpacity style={[styles.button, { backgroundColor: colors.error }]} onPress={() => action(topup.id, false)}><Text style={styles.buttonText}>Reject</Text></TouchableOpacity></View></View>)}</ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 36 }, title: { fontSize: 25, fontWeight: '800' }, muted: { fontSize: 13, lineHeight: 19 }, empty: { textAlign: 'center', paddingVertical: 24 }, card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 }, name: { fontSize: 17, fontWeight: '800' }, amount: { fontSize: 23, fontWeight: '900' }, actions: { flexDirection: 'row', gap: 10, marginTop: 4 }, button: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#fff', fontWeight: '800' } });

export const unstable_settings = { title: 'Customer Top-ups' };
