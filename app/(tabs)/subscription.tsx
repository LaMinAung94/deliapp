import { useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiGetMarketplaceStatus, apiListMarketplaceAccess, apiSubmitMarketplaceFee, getApiErrorMessage } from '@/lib/api-client';

export default function SubscriptionScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ['marketplace-status'], queryFn: apiGetMarketplaceStatus });
  const history = useQuery({ queryKey: ['marketplace-access'], queryFn: apiListMarketplaceAccess });
  const [reference, setReference] = useState('');
  const [receipt, setReceipt] = useState<string>();
  const [filename, setFilename] = useState<string>();

  const mutation = useMutation({
    mutationFn: () => apiSubmitMarketplaceFee({ company_id: status.data!.platform_company!.id, amount: status.data!.monthly_fee, transfer_reference: reference.trim(), receipt_base64: receipt!, receipt_filename: filename }),
    onSuccess: () => { setReference(''); setReceipt(undefined); setFilename(undefined); queryClient.invalidateQueries({ queryKey: ['marketplace-status'] }); queryClient.invalidateQueries({ queryKey: ['marketplace-access'] }); Alert.alert('Receipt submitted', 'Backoffice will verify the monthly fee before marketplace access is enabled.'); },
    onError: (error: unknown) => Alert.alert('Submission failed', getApiErrorMessage(error, 'Unable to submit monthly fee receipt.')),
  });

  const pickReceipt = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
    if (!result.canceled && result.assets[0]) { setReceipt(result.assets[0].base64 ?? undefined); setFilename(result.assets[0].fileName ?? 'monthly-fee-receipt.jpg'); }
  };

  if (status.isLoading) return <ScreenContainer><View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View></ScreenContainer>;
  const info = status.data;
  if (!info) return <ScreenContainer><View style={styles.center}><Text style={{ color: colors.muted }}>Marketplace access configuration is unavailable.</Text></View></ScreenContainer>;
  const approved = info?.has_access || info?.monthly_fee === 0;

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={[styles.title, { color: colors.foreground }]}>Monthly marketplace access</Text>
    <Text style={[styles.subtitle, { color: colors.muted }]}>The monthly platform fee is paid to the main company. Provider wallet top-ups are separate and do not replace this fee.</Text>
    <View style={[styles.statusCard, { backgroundColor: approved ? '#ECFDF5' : '#FFF7ED', borderColor: approved ? '#86EFAC' : '#FDBA74' }]}>
      <Text style={[styles.statusTitle, { color: approved ? '#166534' : '#9A3412' }]}>{approved ? 'Marketplace access active' : `Access: ${info?.access_state ?? 'unpaid'}`}</Text>
      <Text style={[styles.statusText, { color: approved ? '#166534' : '#9A3412' }]}>{info?.month_reference ?? 'Current month'} · {(info?.monthly_fee ?? 0).toLocaleString()} {info?.currency ?? 'MMK'}</Text>
    </View>
    {!approved && info?.monthly_fee > 0 && <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.foreground }]}>Pay {info.monthly_fee.toLocaleString()} {info.currency}</Text>
      {info.payment_details?.payment_phone && <Text style={[styles.account, { color: colors.foreground }]}>Payment phone: {info.payment_details.payment_phone}</Text>}
      {info.payment_details?.bank_name && <Text style={[styles.account, { color: colors.foreground }]}>Bank / wallet: {info.payment_details.bank_name}</Text>}
      {info.payment_details?.account_name && <Text style={[styles.account, { color: colors.foreground }]}>Account name: {info.payment_details.account_name}</Text>}
      {info.payment_details?.account_number && <Text style={[styles.account, { color: colors.foreground }]}>Account number: {info.payment_details.account_number}</Text>}
      {info.payment_details?.instructions && <Text style={[styles.instructions, { color: colors.muted }]}>{info.payment_details.instructions}</Text>}
      <TextInput value={reference} onChangeText={setReference} placeholder="Transfer reference" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
      <TouchableOpacity style={[styles.attach, { borderColor: colors.primary }]} onPress={pickReceipt}><Text style={{ color: colors.primary, fontWeight: '800' }}>{filename ? `Attached: ${filename}` : 'Attach receipt image'}</Text></TouchableOpacity>
      {receipt && <Image source={{ uri: `data:image/jpeg;base64,${receipt}` }} style={styles.preview} />}
      <TouchableOpacity disabled={mutation.isPending} style={[styles.primaryButton, { backgroundColor: colors.primary }, mutation.isPending && { opacity: 0.6 }]} onPress={() => { if (!reference.trim() || !receipt) return Alert.alert('Missing information', 'Transfer reference and receipt are required.'); mutation.mutate(); }}><Text style={styles.buttonText}>{mutation.isPending ? 'Submitting…' : 'Submit for approval'}</Text></TouchableOpacity>
    </View>}
    <Text style={[styles.section, { color: colors.foreground }]}>Payment history</Text>
    {history.data?.length === 0 && <Text style={{ color: colors.muted }}>No monthly fee receipts yet.</Text>}
    {history.data?.map((item) => <View key={item.id} style={[styles.historyRow, { backgroundColor: colors.surface, borderColor: colors.border }]}><View><Text style={[styles.historyName, { color: colors.foreground }]}>{item.month_reference}</Text><Text style={{ color: colors.muted }}>{item.amount.toLocaleString()} {item.currency} · {item.transfer_reference}</Text></View><Text style={{ color: item.state === 'approved' ? '#16A34A' : item.state === 'rejected' ? '#DC2626' : '#D97706', fontWeight: '800' }}>{item.state}</Text></View>)}
  </ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 48 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center' }, title: { fontSize: 26, fontWeight: '900' }, subtitle: { fontSize: 13, lineHeight: 20 }, statusCard: { borderWidth: 1, borderRadius: 14, padding: 15, gap: 4 }, statusTitle: { fontSize: 16, fontWeight: '900' }, statusText: { fontSize: 13 }, card: { borderWidth: 1, borderRadius: 14, padding: 15, gap: 9 }, cardTitle: { fontSize: 18, fontWeight: '900' }, account: { fontSize: 14, fontWeight: '700' }, instructions: { fontSize: 12, lineHeight: 18 }, input: { minHeight: 46, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12 }, attach: { minHeight: 46, borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, preview: { width: '100%', height: 170, borderRadius: 10, resizeMode: 'cover' }, primaryButton: { minHeight: 48, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#fff', fontWeight: '900' }, section: { fontSize: 19, fontWeight: '900', marginTop: 8 }, historyRow: { borderWidth: 1, borderRadius: 12, padding: 13, flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, historyName: { fontWeight: '900', marginBottom: 3 } });
