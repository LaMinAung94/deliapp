import { useQuery } from '@tanstack/react-query';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiProviderCustomers } from '@/lib/api-client';

export default function ProviderCustomersScreen() {
  const colors = useColors();
  const { data: customers = [], isLoading, refetch } = useQuery({ queryKey: ['provider-customers'], queryFn: apiProviderCustomers });
  return <ScreenContainer><ScrollView refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => { void refetch(); }} />} contentContainerStyle={styles.content}><Text style={[styles.title, { color: colors.foreground }]}>Funded Customers</Text><Text style={[styles.muted, { color: colors.muted }]}>Customers registered with this provider and their provider-specific wallet balances.</Text>{customers.length === 0 && <Text style={[styles.empty, { color: colors.muted }]}>No customers found.</Text>}{customers.map((customer) => <View key={customer.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.name, { color: colors.foreground }]}>{customer.name}</Text><Text style={[styles.muted, { color: colors.muted }]}>{customer.phone || customer.email || 'No contact details'}</Text><Text style={[styles.balance, { color: (customer.wallet_balance || 0) < 0 ? colors.error : colors.success }]}>{(customer.wallet_balance || 0).toLocaleString()} {customer.wallet_currency || 'MMK'}</Text></View>)}</ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 36 }, title: { fontSize: 25, fontWeight: '800' }, muted: { fontSize: 13, lineHeight: 19 }, empty: { textAlign: 'center', paddingVertical: 24 }, card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 }, name: { fontSize: 17, fontWeight: '800' }, balance: { fontSize: 22, fontWeight: '900', marginTop: 4 } });

export const unstable_settings = { title: 'Funded Customers' };
