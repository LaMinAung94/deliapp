import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiCancelMarketplaceOrder, apiListMarketplaceOrders, apiListMarketplaceProducts, apiUpdateMarketplaceOrder, getApiErrorMessage } from '@/lib/api-client';

export default function MarketplaceOrderDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orders = useQuery({ queryKey: ['marketplace-orders'], queryFn: () => apiListMarketplaceOrders(false) });
  const order = useMemo(() => orders.data?.find((item) => item.id === Number(id)), [orders.data, id]);
  const products = useQuery({ queryKey: ['marketplace-products', order?.shop_id], queryFn: () => apiListMarketplaceProducts(order!.shop_id), enabled: !!order });
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [note, setNote] = useState('');

  useEffect(() => { if (order) { setQuantities(Object.fromEntries(order.lines.map((line) => [line.product_id, line.quantity]))); } }, [order]);
  const update = useMutation({ mutationFn: () => apiUpdateMarketplaceOrder(order!.id, { items: Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([product_id, quantity]) => ({ product_id: Number(product_id), quantity })), note }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['marketplace-orders'] }); Alert.alert('Order updated', 'The shop has been notified of your changes.'); router.back(); }, onError: (error) => Alert.alert('Update failed', getApiErrorMessage(error)) });
  const cancel = useMutation({ mutationFn: () => apiCancelMarketplaceOrder(order!.id), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['marketplace-orders'] }); router.back(); }, onError: (error) => Alert.alert('Cancel failed', getApiErrorMessage(error)) });

  if (orders.isLoading || !order) return <ScreenContainer><View style={styles.center}><ActivityIndicator color={colors.primary} /><Text style={{ color: colors.muted, marginTop: 8 }}>Loading order…</Text></View></ScreenContainer>;
  const editable = order.editable;
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: '800' }}>← Back to marketplace</Text></TouchableOpacity>
    <Text style={[styles.title, { color: colors.foreground }]}>{order.name}</Text>
    <Text style={[styles.subtitle, { color: colors.muted }]}>{order.shop_name} · {order.state} · {order.total_amount.toLocaleString()} {order.currency}</Text>
    <View style={[styles.lockCard, { backgroundColor: editable ? '#ECFDF5' : '#F8FAFC', borderColor: editable ? '#86EFAC' : colors.border }]}><Text style={{ color: editable ? '#166534' : colors.muted, fontWeight: '900' }}>{editable ? 'You can edit this order' : 'Order is locked'}</Text><Text style={{ color: editable ? '#166534' : colors.muted, marginTop: 4 }}>{editable ? 'Editing is available until the customer accepts it.' : 'The customer has accepted this order; changes are no longer allowed.'}</Text></View>
    {editable && <><Text style={[styles.section, { color: colors.foreground }]}>Items</Text>{(products.data ?? order.lines.map((line) => ({ id: line.product_id, name: line.product_name, stock_qty: 999999 } as any))).map((product) => <View key={product.id} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={{ flex: 1 }}><Text style={[styles.productName, { color: colors.foreground }]}>{product.name}</Text><Text style={{ color: colors.muted }}>Stock: {product.stock_qty}</Text></View><TextInput value={String(quantities[product.id] ?? 0)} onChangeText={(value) => setQuantities((current) => ({ ...current, [product.id]: Math.max(0, Number(value) || 0) }))} keyboardType="numeric" style={[styles.qty, { color: colors.foreground, borderColor: colors.border }]} /></View>)}<TextInput value={note} onChangeText={setNote} placeholder="Order note (optional)" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.surface }]} /><TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }]} disabled={update.isPending} onPress={() => update.mutate()}><Text style={styles.buttonText}>{update.isPending ? 'Saving…' : 'Save changes'}</Text></TouchableOpacity><TouchableOpacity style={[styles.outline, { borderColor: colors.error }]} disabled={cancel.isPending} onPress={() => Alert.alert('Cancel order?', 'This will notify the shop.', [{ text: 'Keep order', style: 'cancel' }, { text: 'Cancel order', style: 'destructive', onPress: () => cancel.mutate() }])}><Text style={{ color: colors.error, fontWeight: '900' }}>Cancel order</Text></TouchableOpacity></>}
  </ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 48 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center' }, title: { fontSize: 27, fontWeight: '900', marginTop: 8 }, subtitle: { fontSize: 13 }, lockCard: { borderWidth: 1, borderRadius: 14, padding: 14 }, section: { fontSize: 20, fontWeight: '900', marginTop: 8 }, row: { borderWidth: 1, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }, productName: { fontWeight: '900' }, qty: { width: 64, height: 42, borderWidth: 1, borderRadius: 9, textAlign: 'center' }, input: { minHeight: 46, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12 }, button: { minHeight: 48, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#fff', fontWeight: '900' }, outline: { minHeight: 48, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' } });
