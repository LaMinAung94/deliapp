import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Image, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiCreateWalletTopup, apiGetMmQr, apiGetWallet, apiListProviders, apiListWalletTopups } from '@/lib/api-client';

export default function WalletScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const { companyId } = useLocalSearchParams<{ companyId?: string }>();
  const providers = useQuery({ queryKey: ['providers'], queryFn: apiListProviders });
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(companyId ? Number(companyId) : undefined);
  const selected = selectedCompanyId ?? providers.data?.[0]?.id;
  const wallet = useQuery({ queryKey: ['wallet', selected], queryFn: () => apiGetWallet(selected!), enabled: !!selected });
  const qr = useQuery({ queryKey: ['mm-qr', selected], queryFn: () => apiGetMmQr(selected!), enabled: !!selected });
  const topups = useQuery({ queryKey: ['wallet-topups'], queryFn: apiListWalletTopups });
  const [amount, setAmount] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [receiptBase64, setReceiptBase64] = useState<string>();
  const [receiptFilename, setReceiptFilename] = useState<string>();
  const pickReceipt = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
    if (!result.canceled && result.assets[0]) {
      setReceiptBase64(result.assets[0].base64 ?? undefined);
      setReceiptFilename(result.assets[0].fileName ?? 'payment-receipt.jpg');
    }
  };
  const mutation = useMutation({
    mutationFn: () => apiCreateWalletTopup({ company_id: selected!, amount: Number(amount), transfer_reference: transferReference.trim(), receipt_base64: receiptBase64!, receipt_filename: receiptFilename }),
    onSuccess: () => { setAmount(''); setTransferReference(''); setReceiptBase64(undefined); setReceiptFilename(undefined); queryClient.invalidateQueries({ queryKey: ['wallet-topups'] }); Alert.alert('Submitted', 'Your payment receipt was sent for backoffice approval.'); },
    onError: (error: any) => Alert.alert('Top-up failed', error?.response?.data?.error?.message ?? error?.message ?? 'Unable to submit top-up.'),
  });
  const submit = () => {
    if (!selected) return Alert.alert('Provider required', 'Select a logistics company.');
    if (!Number(amount) || Number(amount) <= 0 || !transferReference.trim() || !receiptBase64) return Alert.alert('Missing information', 'Enter the amount, transfer reference, and attach the payment receipt.');
    mutation.mutate();
  };
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}><Text style={[styles.title, { color: colors.foreground }]}>Prepaid Wallet</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Top up by MM QR and wait for backoffice approval before using the balance.</Text><Text style={[styles.sectionTitle, { color: colors.muted }]}>LOGISTICS COMPANY</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{(providers.data ?? []).map((provider) => <TouchableOpacity key={provider.id} style={[styles.chip, { borderColor: selected === provider.id ? colors.primary : colors.border }, selected === provider.id && { backgroundColor: colors.primary }]} onPress={() => setSelectedCompanyId(provider.id)}><Text style={{ color: selected === provider.id ? '#fff' : colors.muted }}>{provider.name}</Text></TouchableOpacity>)}</ScrollView>{selected && <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}><Text style={styles.balanceLabel}>{providers.data?.find((item) => item.id === selected)?.name ?? 'Selected provider'} balance</Text><Text style={styles.balance}>{(wallet.data?.balance ?? 0).toLocaleString()} {wallet.data?.currency ?? 'MMK'}</Text></View>}{qr.isLoading ? <ActivityIndicator color={colors.primary} /> : qr.data && <View style={[styles.qrCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.cardTitle, { color: colors.foreground }]}>{qr.data.name}</Text><Image source={{ uri: `data:image/png;base64,${qr.data.qr_image}` }} style={styles.qr} /><Text style={[styles.account, { color: colors.foreground }]}>{qr.data.bank_name}</Text><Text style={[styles.account, { color: colors.foreground }]}>{qr.data.account_name} · {qr.data.account_number}</Text>{qr.data.instructions && <Text style={[styles.instructions, { color: colors.muted }]}>{qr.data.instructions}</Text>}</View>}<View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.cardTitle, { color: colors.foreground }]}>Submit Payment Receipt</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="Amount (MMK)" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} /><TextInput value={transferReference} onChangeText={setTransferReference} placeholder="Bank transfer reference" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} /><TouchableOpacity style={[styles.attach, { borderColor: colors.primary }]} onPress={pickReceipt}><Text style={{ color: colors.primary }}>{receiptFilename ? `Attached: ${receiptFilename}` : 'Attach payment receipt'}</Text></TouchableOpacity><TouchableOpacity style={[styles.submit, { backgroundColor: colors.primary }]} disabled={mutation.isPending} onPress={submit}>{mutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit for Approval</Text>}</TouchableOpacity></View><Text style={[styles.sectionTitle, { color: colors.muted }]}>TOP-UP HISTORY</Text>{(topups.data ?? []).filter((item) => !selected || item.company_id.id === selected).map((item) => <View key={item.id} style={[styles.history, { borderBottomColor: colors.border }]}><View><Text style={[styles.historyName, { color: colors.foreground }]}>{item.name}</Text><Text style={[styles.historyText, { color: colors.muted }]}>{item.amount.toLocaleString()} {item.currency ?? 'MMK'} · {item.transfer_reference}</Text></View><Text style={[styles.status, { color: item.state === 'approved' ? '#16A34A' : item.state === 'rejected' ? '#DC2626' : '#D97706' }]}>{item.state}</Text></View>)}</ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, paddingBottom: 32 }, title: { fontSize: 23, fontWeight: '800' }, subtitle: { fontSize: 13, lineHeight: 19, marginTop: 5 }, sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginTop: 20, marginBottom: 10 }, chips: { gap: 8 }, chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 }, balanceCard: { borderRadius: 14, padding: 18, marginTop: 14 }, balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12 }, balance: { color: '#fff', fontSize: 27, fontWeight: '800', marginTop: 5 }, qrCard: { borderWidth: 1, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 14 }, qr: { width: 210, height: 210, marginVertical: 12 }, cardTitle: { fontSize: 15, fontWeight: '700' }, account: { fontSize: 14, fontWeight: '600', marginTop: 3 }, instructions: { textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 8 }, formCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 14, gap: 10 }, input: { minHeight: 44, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12 }, attach: { minHeight: 44, borderWidth: 1, borderStyle: 'dashed', borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, submit: { minHeight: 46, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, submitText: { color: '#fff', fontWeight: '700' }, history: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1 }, historyName: { fontWeight: '700' }, historyText: { fontSize: 12, marginTop: 3 }, status: { fontWeight: '700', textTransform: 'capitalize' }, });
