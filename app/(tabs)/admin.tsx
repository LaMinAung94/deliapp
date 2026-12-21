import { useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { useAuthContext } from '@/lib/auth-context';
import { apiApproveAdminMarketplaceAccess, apiArchiveAdminProduct, apiCreateAdminProduct, apiListAdminMarketplaceAccess, apiListAdminProducts, apiListAdminProviders, apiRejectAdminMarketplaceAccess, apiUpdateAdminProduct, apiUpdateAdminProvider, getApiErrorMessage } from '@/lib/api-client';

export default function AdminScreen() {
  const colors = useColors();
  const { user } = useAuthContext();
  const queryClient = useQueryClient();
  const providers = useQuery({ queryKey: ['admin-providers'], queryFn: apiListAdminProviders });
  const products = useQuery({ queryKey: ['admin-products'], queryFn: () => apiListAdminProducts() });
  const receipts = useQuery({ queryKey: ['admin-marketplace-access', 'pending'], queryFn: () => apiListAdminMarketplaceAccess('pending'), refetchInterval: 30000 });
  const [selectedProvider, setSelectedProvider] = useState<number>();
  const [productName, setProductName] = useState('');
  const [productShopId, setProductShopId] = useState('');
  const [productProviderId, setProductProviderId] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [stockQty, setStockQty] = useState('');

  const providerMutation = useMutation({ mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) => apiUpdateAdminProvider(id, payload), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-providers'] }), onError: (e) => Alert.alert('Provider update failed', getApiErrorMessage(e)) });
  const productMutation = useMutation({ mutationFn: () => apiCreateAdminProduct({ name: productName.trim(), shop_id: Number(productShopId), provider_id: Number(productProviderId), regular_price: Number(regularPrice), stock_qty: Number(stockQty) }), onSuccess: () => { setProductName(''); setProductShopId(''); setProductProviderId(''); setRegularPrice(''); setStockQty(''); queryClient.invalidateQueries({ queryKey: ['admin-products'] }); Alert.alert('Product created', 'The product is now available for provider/customer pricing configuration.'); }, onError: (e) => Alert.alert('Product creation failed', getApiErrorMessage(e)) });
  const archiveMutation = useMutation({ mutationFn: (id: number) => apiArchiveAdminProduct(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-products'] }), onError: (e) => Alert.alert('Archive failed', getApiErrorMessage(e)) });
  const receiptMutation = useMutation({ mutationFn: ({ id, action }: { id: number; action: 'approve' | 'reject' }) => action === 'approve' ? apiApproveAdminMarketplaceAccess(id) : apiRejectAdminMarketplaceAccess(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-marketplace-access', 'pending'] }), onError: (e) => Alert.alert('Receipt action failed', getApiErrorMessage(e)) });

  if (!user?.is_operator) return <Redirect href="/(tabs)" />;
  const selected = providers.data?.find((item) => item.id === selectedProvider);

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={[styles.title, { color: colors.foreground }]}>Platform administration</Text>
    <Text style={[styles.subtitle, { color: colors.muted }]}>Manage provider activation, marketplace availability, monthly-fee configuration, and product inventory. Odoo remains the source of truth.</Text>
    <Text style={[styles.section, { color: colors.foreground }]}>Providers</Text>
    {providers.isLoading && <ActivityIndicator color={colors.primary} />}
    {providers.data?.map((provider) => <View key={provider.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}><View style={{ flex: 1 }}><Text style={[styles.cardTitle, { color: colors.foreground }]}>{provider.name}</Text><Text style={{ color: colors.muted }}>{provider.provider_code || 'No provider code'} · {provider.product_count} products</Text></View><Text style={{ color: provider.marketplace_enabled ? '#16A34A' : '#DC2626', fontWeight: '900' }}>{provider.marketplace_enabled ? 'LIVE' : 'OFF'}</Text></View>
      <Text style={{ color: colors.muted }}>Fee: {provider.monthly_subscription_fee.toLocaleString()} {provider.currency} · approval: {provider.provider_approval_state}</Text>
      <TouchableOpacity style={[styles.outline, { borderColor: colors.primary }]} onPress={() => { setSelectedProvider(provider.id); providerMutation.mutate({ id: provider.id, payload: { marketplace_enabled: !provider.marketplace_enabled } }); }} disabled={providerMutation.isPending}><Text style={{ color: colors.primary, fontWeight: '800' }}>{provider.marketplace_enabled ? 'Disable marketplace' : 'Enable marketplace'}</Text></TouchableOpacity>
    </View>)}
    <Text style={[styles.section, { color: colors.foreground }]}>Monthly fee receipts awaiting approval</Text>
    {receipts.isLoading && <ActivityIndicator color={colors.primary} />}
    {!receipts.isLoading && receipts.data?.length === 0 && <Text style={{ color: colors.muted }}>No pending receipts.</Text>}
    {receipts.data?.map((receipt) => <View key={receipt.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.row}><View style={{ flex: 1 }}><Text style={[styles.cardTitle, { color: colors.foreground }]}>{receipt.customer_name || 'Customer'}</Text><Text style={{ color: colors.muted }}>{receipt.month_reference} · {receipt.amount.toLocaleString()} {receipt.currency}</Text><Text style={{ color: colors.muted }}>Transfer: {receipt.transfer_reference}</Text></View><Text style={{ color: '#D97706', fontWeight: '900' }}>PENDING</Text></View>{receipt.receipt_image_url && <Image source={{ uri: receipt.receipt_image_url }} style={styles.receipt} accessibilityLabel="Monthly fee payment receipt" />}<View style={styles.row}><TouchableOpacity style={[styles.smallButton, { backgroundColor: colors.success }]} onPress={() => receiptMutation.mutate({ id: receipt.id, action: 'approve' })} disabled={receiptMutation.isPending}><Text style={styles.smallButtonText}>Approve</Text></TouchableOpacity><TouchableOpacity style={[styles.smallButton, { backgroundColor: colors.error }]} onPress={() => receiptMutation.mutate({ id: receipt.id, action: 'reject' })} disabled={receiptMutation.isPending}><Text style={styles.smallButtonText}>Reject</Text></TouchableOpacity></View></View>)}
    <Text style={[styles.section, { color: colors.foreground }]}>Create marketplace product</Text>
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <TextInput value={productName} onChangeText={setProductName} placeholder="Product name" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
      <TextInput value={productShopId} onChangeText={setProductShopId} placeholder="Shop ID" keyboardType="numeric" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
      <TextInput value={productProviderId} onChangeText={setProductProviderId} placeholder="Provider ID" keyboardType="numeric" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
      <TextInput value={regularPrice} onChangeText={setRegularPrice} placeholder="Regular price (MMK)" keyboardType="numeric" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
      <TextInput value={stockQty} onChangeText={setStockQty} placeholder="Stock quantity" keyboardType="numeric" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} />
      <TouchableOpacity style={[styles.primary, { backgroundColor: colors.primary }]} disabled={productMutation.isPending} onPress={() => { if (!productName.trim() || !Number(productShopId) || !Number(productProviderId) || Number(regularPrice) < 0 || Number(stockQty) < 0) return Alert.alert('Missing information', 'Enter a name, shop ID, provider ID, price, and stock.'); productMutation.mutate(); }}><Text style={styles.buttonText}>{productMutation.isPending ? 'Creating…' : 'Create product'}</Text></TouchableOpacity>
    </View>
    <Text style={[styles.section, { color: colors.foreground }]}>Products</Text>
    {products.data?.map((product) => <View key={product.id} style={[styles.productRow, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={{ flex: 1 }}><Text style={[styles.cardTitle, { color: colors.foreground }]}>{product.name}</Text><Text style={{ color: colors.muted }}>{product.shop_name} · {product.price.toLocaleString()} {product.currency} · stock {product.stock_qty}</Text><Text style={{ color: colors.muted }}>{product.price_kind === 'contract' ? 'Contract price available' : 'Regular price'}</Text></View><TouchableOpacity onPress={() => archiveMutation.mutate(product.id)}><Text style={{ color: colors.error, fontWeight: '800' }}>Archive</Text></TouchableOpacity></View>)}
    {selected && <Text style={{ color: colors.muted }}>Last selected provider: {selected.name}</Text>}
  </ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 48 }, title: { fontSize: 26, fontWeight: '900' }, subtitle: { fontSize: 13, lineHeight: 20 }, section: { fontSize: 20, fontWeight: '900', marginTop: 10 }, card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 9 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, cardTitle: { fontSize: 16, fontWeight: '900' }, outline: { minHeight: 42, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, input: { minHeight: 46, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12 }, primary: { minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#fff', fontWeight: '900' }, productRow: { borderWidth: 1, borderRadius: 12, padding: 13, flexDirection: 'row', gap: 10 }, receipt: { width: '100%', height: 180, borderRadius: 10, resizeMode: 'cover' }, smallButton: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, smallButtonText: { color: '#fff', fontWeight: '900' } });
