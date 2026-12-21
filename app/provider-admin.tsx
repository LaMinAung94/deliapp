import { useQuery } from '@tanstack/react-query';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiListNotifications, apiProviderAccount, apiProviderCustomers } from '@/lib/api-client';

export default function ProviderAdminScreen() {
  const colors = useColors();
  const { data: account, isLoading: accountLoading, refetch: refetchAccount } = useQuery({ queryKey: ['provider-account'], queryFn: apiProviderAccount });
  const { data: customers = [], isLoading: customerLoading, refetch: refetchCustomers } = useQuery({ queryKey: ['provider-customers'], queryFn: apiProviderCustomers });
  const { data: notifications = [], isLoading: notificationLoading, refetch: refetchNotifications } = useQuery({ queryKey: ['provider-notifications'], queryFn: () => apiListNotifications(false) });
  const refresh = async () => { await Promise.all([refetchAccount(), refetchCustomers(), refetchNotifications()]); };
  return <ScreenContainer><ScrollView refreshControl={<RefreshControl refreshing={accountLoading || customerLoading || notificationLoading} onRefresh={refresh} />} contentContainerStyle={styles.content}><Text style={[styles.title, { color: colors.foreground }]}>Provider Operations</Text><Text style={[styles.muted, { color: colors.muted }]}>Read-only company operations. Configuration is managed in Odoo Backoffice.</Text><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.cardTitle, { color: colors.foreground }]}>Provider Balance</Text><Text style={[styles.balance, { color: (account?.balance || 0) < 0 ? colors.error : colors.success }]}>{(account?.balance || 0).toLocaleString()} {account?.currency || 'MMK'}</Text><Text style={[styles.muted, { color: colors.muted }]}>Credit limit: {(account?.credit_limit || 0).toLocaleString()} {account?.currency || 'MMK'}</Text></View><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.cardTitle, { color: colors.foreground }]}>Customers</Text><Text style={[styles.metric, { color: colors.foreground }]}>{customers.length}</Text><Text style={[styles.muted, { color: colors.muted }]}>Use the Customers tab to view provider-scoped wallet balances.</Text></View><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.cardTitle, { color: colors.foreground }]}>Alerts</Text><Text style={[styles.metric, { color: colors.foreground }]}>{notifications.length}</Text><Text style={[styles.muted, { color: colors.muted }]}>Customer top-up and low-balance alerts appear in the Alerts tab.</Text></View></ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 36 }, title: { fontSize: 25, fontWeight: '800' }, muted: { fontSize: 13, lineHeight: 19 }, card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 }, cardTitle: { fontSize: 17, fontWeight: '800' }, balance: { fontSize: 28, fontWeight: '900' }, metric: { fontSize: 26, fontWeight: '900' } });
