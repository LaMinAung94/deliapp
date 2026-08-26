import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Image, ActivityIndicator, StyleSheet, Alert, useWindowDimensions } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiCreateWalletTopup, apiGetMmQr, apiGetWallet, apiListProviders, apiListWalletTopups } from '@/lib/api-client';
import { useAuthContext } from '@/lib/auth-context';

export default function WalletScreen() {
  const colors = useColors();
  const { user } = useAuthContext();
  const { width } = useWindowDimensions();
  const queryClient = useQueryClient();
  const { companyId } = useLocalSearchParams<{ companyId?: string }>();
  const providers = useQuery({ queryKey: ['providers'], queryFn: apiListProviders });
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(companyId ? Number(companyId) : undefined);
  const [showQr, setShowQr] = useState(false);
  const [showTopupForm, setShowTopupForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [amount, setAmount] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [receiptBase64, setReceiptBase64] = useState<string>();
  const [receiptFilename, setReceiptFilename] = useState<string>();
  const registeredProviderId = user?.registered_logistics_company?.id;

  const selected = registeredProviderId ?? selectedCompanyId ?? providers.data?.[0]?.id;
  const qrUri = (value?: string, filename?: string) => {
    if (!value) return undefined;
    const normalized = value.trim();
    if (normalized.startsWith('data:') || normalized.startsWith('http://') || normalized.startsWith('https://')) return normalized;
    const extension = (filename?.split('.').pop() || 'png').toLowerCase();
    const mime = extension === 'jpg' || extension === 'jpeg' ? 'jpeg' : extension === 'webp' ? 'webp' : 'png';
    return `data:image/${mime};base64,${normalized.replace(/\s/g, '')}`;
  };
  const selectedProvider = providers.data?.find((provider) => provider.id === selected);
  const wallet = useQuery({ queryKey: ['wallet', selected], queryFn: () => apiGetWallet(selected!), enabled: !!selected });
  const qr = useQuery({ queryKey: ['mm-qr', selected], queryFn: () => apiGetMmQr(selected!), enabled: !!selected && showQr });
  const topups = useQuery({ queryKey: ['wallet-topups'], queryFn: apiListWalletTopups, enabled: showHistory });

  const pickReceipt = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
    if (!result.canceled && result.assets[0]) {
      setReceiptBase64(result.assets[0].base64 ?? undefined);
      setReceiptFilename(result.assets[0].fileName ?? 'payment-receipt.jpg');
    }
  };

  const mutation = useMutation({
    mutationFn: () => apiCreateWalletTopup({
      company_id: selected!,
      amount: Number(amount),
      transfer_reference: transferReference.trim(),
      receipt_base64: receiptBase64!,
      receipt_filename: receiptFilename,
    }),
    onSuccess: () => {
      setAmount('');
      setTransferReference('');
      setReceiptBase64(undefined);
      setReceiptFilename(undefined);
      setShowTopupForm(false);
      setShowHistory(true);
      queryClient.invalidateQueries({ queryKey: ['wallet-topups'] });
      Alert.alert('Submitted', 'Your payment receipt was sent for backoffice approval.');
    },
    onError: (error: any) => Alert.alert('Top-up failed', error?.response?.data?.error?.message ?? error?.message ?? 'Unable to submit top-up.'),
  });

  if (user && !user.is_customer) return <Redirect href="/(tabs)" />;

  const submit = () => {
    if (!selected) return Alert.alert('Provider required', 'Select a logistics company.');
    if (!Number(amount) || Number(amount) <= 0 || !transferReference.trim() || !receiptBase64) {
      return Alert.alert('Missing information', 'Enter the amount, transfer reference, and attach the payment receipt.');
    }
    mutation.mutate();
  };

  if (providers.isLoading) {
    return <ScreenContainer><View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View></ScreenContainer>;
  }

  if (!selectedProvider) {
    return <ScreenContainer><View style={styles.center}><Text style={[styles.emptyTitle, { color: colors.foreground }]}>No logistics company available</Text><Text style={[styles.emptyText, { color: colors.muted }]}>A pickup-enabled provider is required before you can use a prepaid wallet.</Text></View></ScreenContainer>;
  }

  const history = (topups.data ?? []).filter((item) => item.company_id.id === selected);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={[styles.content, { maxWidth: width >= 700 ? 760 : undefined, alignSelf: width >= 700 ? 'center' : undefined }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: colors.foreground }]}>Prepaid Wallet</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>Choose a provider, check your balance, and add funds when needed.</Text>

        <Text style={[styles.sectionLabel, { color: colors.muted }]}>REGISTERED LOGISTICS COMPANY</Text>
        <View style={[styles.lockedProvider, { borderColor: colors.primary, backgroundColor: colors.surface }]}>
          <Text style={[styles.lockedProviderName, { color: colors.foreground }]}>{selectedProvider.name}</Text>
          <Text style={[styles.lockedProviderHint, { color: colors.muted }]}>Your wallet and payment QR are restricted to your registered provider.</Text>
        </View>

        <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.balanceLabel}>{selectedProvider.name} wallet balance</Text>
          <Text style={styles.balance}>{(wallet.data?.balance ?? 0).toLocaleString()} {wallet.data?.currency ?? 'MMK'}</Text>
          <Text style={styles.balanceHint}>Use this prepaid balance for eligible service charges.</Text>
        </View>

        <View style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.actionTextBlock}><Text style={[styles.actionTitle, { color: colors.foreground }]}>Add money</Text><Text style={[styles.actionHint, { color: colors.muted }]}>Pay with the provider’s MM QR and submit your receipt.</Text></View>
          <TouchableOpacity style={[styles.outlineButton, { borderColor: colors.primary }]} onPress={() => setShowQr((value) => !value)}><Text style={{ color: colors.primary, fontWeight: '700' }}>{showQr ? 'Hide QR' : 'View QR'}</Text></TouchableOpacity>
        </View>

        {showQr && <View style={[styles.qrCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {qr.isLoading ? <ActivityIndicator color={colors.primary} /> : qr.isError ? <View style={styles.center}><Text style={[styles.emptyText, { color: '#DC2626' }]}>Unable to load the provider QR.</Text><TouchableOpacity style={[styles.outlineButton, { borderColor: colors.primary }]} onPress={() => qr.refetch()}><Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text></TouchableOpacity></View> : qr.data ? <><Text style={[styles.cardTitle, { color: colors.foreground }]}>{qr.data.name}</Text>{qrUri(qr.data.qr_image, qr.data.qr_filename) ? <Image source={{ uri: qrUri(qr.data.qr_image, qr.data.qr_filename) }} style={styles.qr} resizeMode="contain" /> : <Text style={[styles.emptyText, { color: colors.muted }]}>QR image is not available. Please contact the provider.</Text>}<Text style={[styles.account, { color: colors.foreground }]}>{qr.data.bank_name}</Text><Text style={[styles.account, { color: colors.foreground }]}>{qr.data.account_name} · {qr.data.account_number}</Text>{qr.data.instructions && <Text style={[styles.instructions, { color: colors.muted }]}>{qr.data.instructions}</Text>}<TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={() => setShowTopupForm(true)}><Text style={styles.primaryButtonText}>I Have Paid</Text></TouchableOpacity></> : <Text style={[styles.emptyText, { color: colors.muted }]}>MM QR is not configured for this provider.</Text>}
        </View>}

        <View style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.actionTextBlock}><Text style={[styles.actionTitle, { color: colors.foreground }]}>Payment receipt</Text><Text style={[styles.actionHint, { color: colors.muted }]}>{showTopupForm ? 'Enter transfer details for backoffice approval.' : 'Submit a receipt after you complete the transfer.'}</Text></View>
          <TouchableOpacity style={[styles.outlineButton, { borderColor: colors.primary }]} onPress={() => setShowTopupForm((value) => !value)}><Text style={{ color: colors.primary, fontWeight: '700' }}>{showTopupForm ? 'Close' : 'Submit'}</Text></TouchableOpacity>
        </View>

        {showTopupForm && <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TextInput value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="Amount (MMK)" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
          <TextInput value={transferReference} onChangeText={setTransferReference} placeholder="Transfer reference" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
          <TouchableOpacity style={[styles.attach, { borderColor: colors.primary }]} onPress={pickReceipt}><Text style={{ color: colors.primary }}>{receiptFilename ? `Attached: ${receiptFilename}` : 'Attach payment receipt'}</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} disabled={mutation.isPending} onPress={submit}>{mutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Submit for Approval</Text>}</TouchableOpacity>
        </View>}

        <TouchableOpacity style={styles.historyToggle} onPress={() => setShowHistory((value) => !value)}><Text style={[styles.sectionLabel, { color: colors.muted }]}>{showHistory ? 'HIDE TOP-UP HISTORY' : 'VIEW TOP-UP HISTORY'}</Text><Text style={{ color: colors.primary }}>{showHistory ? 'Hide' : 'Show'}</Text></TouchableOpacity>
        {showHistory && <View style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{topups.isLoading ? <ActivityIndicator color={colors.primary} /> : history.length === 0 ? <Text style={[styles.emptyText, { color: colors.muted }]}>No top-up submissions for this provider.</Text> : history.map((item) => <View key={item.id} style={[styles.historyRow, { borderBottomColor: colors.border }]}><View style={styles.historyMain}><Text style={[styles.historyName, { color: colors.foreground }]}>{item.name}</Text><Text style={[styles.historyText, { color: colors.muted }]}>{item.amount.toLocaleString()} {item.currency ?? 'MMK'} · {item.transfer_reference}</Text></View><Text style={[styles.status, { color: item.state === 'approved' ? '#16A34A' : item.state === 'rejected' ? '#DC2626' : '#D97706' }]}>{item.state}</Text></View>)}</View>}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', padding: 16, paddingBottom: 56 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  title: { fontSize: 25, fontWeight: '800' },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 5 },
  sectionLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginTop: 20, marginBottom: 10 },
  chips: { gap: 8, paddingBottom: 2 },
  chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  lockedProvider: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 16 },
  lockedProviderName: { fontSize: 15, fontWeight: '800' },
  lockedProviderHint: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  chipText: { fontSize: 13, fontWeight: '600' },
  balanceCard: { borderRadius: 16, padding: 20, marginTop: 18 },
  balanceLabel: { color: 'rgba(255,255,255,0.82)', fontSize: 12 },
  balance: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 6 },
  balanceHint: { color: 'rgba(255,255,255,0.78)', fontSize: 11, marginTop: 8 },
  actionCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionTextBlock: { flex: 1 },
  actionTitle: { fontSize: 15, fontWeight: '800' },
  actionHint: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  outlineButton: { borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9 },
  qrCard: { borderWidth: 1, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  qr: { width: 210, height: 210, marginVertical: 12 },
  account: { fontSize: 14, fontWeight: '600', marginTop: 3, textAlign: 'center' },
  instructions: { textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 8 },
  primaryButton: { minHeight: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, marginTop: 14, width: '100%' },
  primaryButtonText: { color: '#fff', fontWeight: '800' },
  formCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 10, gap: 10 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, fontSize: 14 },
  attach: { minHeight: 46, borderWidth: 1, borderStyle: 'dashed', borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  historyToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 },
  historyCard: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, marginTop: 4 },
  historyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  historyMain: { flex: 1, minWidth: 0 },
  historyName: { fontWeight: '800' },
  historyText: { fontSize: 12, marginTop: 3 },
  status: { fontWeight: '800', textTransform: 'capitalize' },
  emptyTitle: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptyText: { fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 },
});
