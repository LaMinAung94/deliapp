import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { StatCard } from '@/components/ui/stat-card';
import { KingOfExpressBrand } from '@/components/ui/king-of-express-brand';
import { RoleSwitcher } from '@/components/ui/role-switcher';
import { apiProviderDashboard } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';

export function ProviderDashboard() {
  const colors = useColors();
  const { data, isLoading, isRefetching, refetch } = useQuery({ queryKey: ['provider-dashboard'], queryFn: apiProviderDashboard });
  if (isLoading) return <ScreenContainer><ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} /></ScreenContainer>;
  if (!data) return <ScreenContainer className="p-4"><Text className="text-foreground">Provider dashboard is unavailable.</Text></ScreenContainer>;
  const { company, account, counts } = data;
  const currency = account.currency || 'MMK';
  return (
    <ScreenContainer>
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}>
        <View style={{ backgroundColor: colors.primary, padding: 20, paddingBottom: 26, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
          <KingOfExpressBrand width={150} compact />
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 12 }}>{company.name}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>{company.vendor_active ? 'Provider Active' : `Status: ${company.approval_state}`}</Text>
        </View>
        <View style={{ paddingHorizontal: 16 }}><RoleSwitcher /></View>
        <View style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Customers" value={counts.customers} color={colors.primary} /><StatCard label="Pickups" value={counts.pickups} color="#7C3AED" /></View>
          <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Waybills" value={counts.waybills} color="#0891B2" /><StatCard label="Balance" value={`${account.balance.toLocaleString()} ${currency}`} color={account.balance < 0 ? '#DC2626' : '#16A34A'} /></View>
          <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 }}>
            <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: '700' }}>Provider Account</Text>
            <Text style={{ color: colors.muted }}>Credit available: {account.credit_limit.toLocaleString()} {currency}</Text>
            <Text style={{ color: colors.muted }}>Monthly fee: {account.monthly_subscription_fee.toLocaleString()} {currency}</Text>
            <Text style={{ color: colors.muted }}>Per completed waybill: {account.completed_waybill_fee.toLocaleString()} {currency}</Text>
            <Text style={{ color: colors.muted }}>Registration deposit: {account.registration_deposit.toLocaleString()} {currency}</Text>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Prepaid top-ups are submitted with payment evidence and credited after platform approval. If prepaid funds reach zero, operations may use credit only up to the configured limit.</Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
