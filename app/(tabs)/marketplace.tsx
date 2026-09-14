import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiAcceptMarketplaceOrder, apiCreateMarketplaceOrder, apiGetMarketplaceStatus, apiListMarketplaceOrders, apiListMarketplaceProducts, apiListMarketplaceShops, apiRequestMarketplacePickup, getApiErrorMessage } from '@/lib/api-client';
import type { MarketplaceProduct, MarketplaceShop } from '@/shared/types';

export default function MarketplaceScreen() {
  const colors = useColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [shop, setShop] = useState<MarketplaceShop | null>(null);
  const [cart, setCart] = useState<Record<number, number>>({});
  const status = useQuery({ queryKey: ['marketplace-status'], queryFn: apiGetMarketplaceStatus });
  const shops = useQuery({ queryKey: ['marketplace-shops'], queryFn: apiListMarketplaceShops, enabled: !!status.data?.has_access || status.data?.monthly_fee === 0 });
  const products = useQuery({ queryKey: ['marketplace-products', shop?.id], queryFn: () => apiListMarketplaceProducts(shop!.id), enabled: !!shop && (!!status.data?.has_access || status.data?.monthly_fee === 0) });
  const orders = useQuery({ queryKey: ['marketplace-orders'], queryFn: () => apiListMarketplaceOrders(false), enabled: !!status.data?.has_access || status.data?.monthly_fee === 0 });
  const incoming = useQuery({ queryKey: ['marketplace-orders', 'incoming'], queryFn: () => apiListMarketplaceOrders(true), enabled: !!status.data?.has_access || status.data?.monthly_fee === 0 });
  const add = (product: MarketplaceProduct) => setCart((current) => ({ ...current, [product.id]: Math.min(product.stock_qty, (current[product.id] || 0) + 1) }));
  const placeOrder = async () => {
    if (!shop) return;
    const items = Object.entries(cart).filter(([, quantity]) => quantity > 0).map(([product_id, quantity]) => ({ product_id: Number(product_id), quantity }));
    if (!items.length) return Alert.alert('Cart is empty', 'Choose at least one product.');
    try { await apiCreateMarketplaceOrder({ shop_id: shop.id, items }); setCart({}); await queryClient.invalidateQueries({ queryKey: ['marketplace-orders'] }); Alert.alert('Order placed', 'The shop has been notified.'); } catch (error) { Alert.alert('Unable to place order', getApiErrorMessage(error)); }
  };
  const actionOrder = async (id: number, action: 'accept' | 'pickup') => { try { if (action === 'accept') await apiAcceptMarketplaceOrder(id); else await apiRequestMarketplacePickup(id); await queryClient.invalidateQueries({ queryKey: ['marketplace-orders'] }); await queryClient.invalidateQueries({ queryKey: ['marketplace-orders', 'incoming'] }); } catch (error) { Alert.alert('Action failed', getApiErrorMessage(error)); } };

  if (status.isLoading) return <ScreenContainer><View style={styles.center}><ActivityIndicator color={colors.primary} /></View></ScreenContainer>;
  if (status.isError || !status.data) return <ScreenContainer><View style={styles.center}><Text style={{ color: colors.foreground, fontWeight: '800' }}>Marketplace is unavailable</Text><Text style={{ color: colors.muted, marginTop: 8, textAlign: 'center' }}>Connect the app to the Odoo REST API Gateway and try again.</Text></View></ScreenContainer>;
  const accessEnabled = status.data.has_access || status.data.monthly_fee === 0;

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Text style={[styles.title, { color: colors.foreground }]}>Marketplace</Text>
    <Text style={[styles.subtitle, { color: colors.muted }]}>Multiple vendors, customer-specific prices, stock visibility, notifications, and logistics pickup.</Text>
    {!accessEnabled && <View style={[styles.lockCard, { backgroundColor: '#FFF7ED', borderColor: '#FDBA74' }]}><Text style={{ color: '#9A3412', fontWeight: '900', fontSize: 16 }}>Monthly fee approval required</Text><Text style={{ color: '#9A3412', marginTop: 4 }}>Pay {status.data.monthly_fee.toLocaleString()} {status.data.currency} to the main company and submit the receipt before shopping or ordering.</Text><TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => router.push('/(tabs)/subscription' as never)}><Text style={styles.buttonText}>Open monthly fee</Text></TouchableOpacity></View>}
    {accessEnabled && <>
      {!shop ? <>{shops.isLoading && <ActivityIndicator color={colors.primary} />}{shops.data?.map((item) => <TouchableOpacity key={item.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => setShop(item)}><Text style={[styles.shopName, { color: colors.foreground }]}>{item.name}</Text><Text style={{ color: colors.muted }}>{item.address}</Text><Text style={{ color: colors.primary }}>{item.product_count} products · {item.phone || 'Contact shop'}</Text></TouchableOpacity>)}</> : <>
        <TouchableOpacity onPress={() => setShop(null)}><Text style={{ color: colors.primary, fontWeight: '800' }}>← All shops</Text></TouchableOpacity><Text style={[styles.section, { color: colors.foreground }]}>{shop.name}</Text>
        {products.isLoading && <ActivityIndicator color={colors.primary} />}{products.data?.map((product) => <View key={product.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.productName, { color: colors.foreground }]}>{product.name}</Text><Text style={[styles.price, { color: colors.primary }]}>{product.price.toLocaleString()} {product.currency} <Text style={styles.priceKind}>{product.price_kind === 'contract' ? 'Contract price' : 'Regular price'}</Text></Text><Text style={{ color: colors.muted }}>Stock: {product.stock_qty}</Text><TouchableOpacity style={[styles.button, { backgroundColor: product.stock_qty > 0 ? colors.primary : colors.muted }]} onPress={() => add(product)} disabled={product.stock_qty <= 0}><Text style={styles.buttonText}>{cart[product.id] ? `In cart: ${cart[product.id]}` : product.stock_qty > 0 ? 'Add to cart' : 'Out of stock'}</Text></TouchableOpacity></View>)}
        <TouchableOpacity style={[styles.button, { backgroundColor: colors.success }]} onPress={placeOrder}><Text style={styles.buttonText}>Place order ({Object.values(cart).reduce((a, b) => a + b, 0)} items)</Text></TouchableOpacity>
      </>}
      <Text style={[styles.section, { color: colors.foreground }]}>My orders</Text>
      {orders.data?.length === 0 && <Text style={{ color: colors.muted }}>No orders yet.</Text>}
      {orders.data?.map((order) => <TouchableOpacity key={order.id} onPress={() => router.push(`/marketplace-order/${order.id}` as never)} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.row}><Text style={[styles.productName, { color: colors.foreground }]}>{order.name}</Text><Text style={{ color: colors.primary, fontWeight: '800' }}>{order.state}</Text></View><Text style={{ color: colors.muted }}>{order.shop_name} · {order.total_amount.toLocaleString()} {order.currency}</Text><Text style={{ color: colors.muted }}>Editable: {order.editable ? 'Yes — until customer accepts' : 'No — accepted orders are locked'}</Text></TouchableOpacity>)}
      <Text style={[styles.section, { color: colors.foreground }]}>Incoming shop orders</Text>
      {incoming.data?.map((order) => <View key={`incoming-${order.id}`} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.row}><Text style={[styles.productName, { color: colors.foreground }]}>{order.name}</Text><Text style={{ color: colors.primary, fontWeight: '800' }}>{order.state}</Text></View><Text style={{ color: colors.muted }}>{order.buyer_name} · {order.total_amount.toLocaleString()} {order.currency}</Text>{order.state === 'pending' && <TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.primary }]} onPress={() => actionOrder(order.id, 'accept')}><Text style={{ color: colors.primary, fontWeight: '800' }}>Accept order</Text></TouchableOpacity>}{order.state === 'accepted' && <TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.primary }]} onPress={() => actionOrder(order.id, 'pickup')}><Text style={{ color: colors.primary, fontWeight: '800' }}>Send pickup request</Text></TouchableOpacity>}</View>)}
    </>}
  </ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 36 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }, title: { fontSize: 28, fontWeight: '900' }, subtitle: { fontSize: 14, lineHeight: 20 }, section: { fontSize: 20, fontWeight: '900', marginTop: 12 }, lockCard: { borderWidth: 1, borderRadius: 14, padding: 15 }, card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 }, shopName: { fontSize: 18, fontWeight: '900' }, productName: { fontSize: 16, fontWeight: '800' }, price: { fontSize: 19, fontWeight: '900' }, priceKind: { fontSize: 11, fontWeight: '600' }, row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, button: { minHeight: 44, borderRadius: 11, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, marginTop: 5 }, buttonText: { color: '#fff', fontWeight: '900' }, secondaryButton: { minHeight: 42, borderWidth: 1, borderRadius: 11, justifyContent: 'center', alignItems: 'center', marginTop: 8 } });
