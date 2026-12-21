import Constants from 'expo-constants';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/use-colors';
import { KingOfExpressBrand } from '@/components/ui/king-of-express-brand';

const ROLE_LABELS: Record<string, string> = {
  all: 'Marketplace',
  public_buyer: 'Public Buyer',
  customer: 'Customer',
  courier: 'Courier',
  provider: 'Provider',
  admin: 'Admin',
};
const ROLE_COLORS: Record<string, string> = { all: '#1D4ED8', public_buyer: '#7C3AED', customer: '#0F766E', courier: '#EA580C', provider: '#059669', admin: '#475569' };

export function RoleSplash() {
  const colors = useColors();
  const role = String(Constants.expoConfig?.extra?.appRole || 'all');
  const [visible, setVisible] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  useEffect(() => {
    Animated.timing(scale, { toValue: 1, duration: 380, useNativeDriver: true }).start();
    const timer = setTimeout(() => Animated.timing(opacity, { toValue: 0, duration: 260, useNativeDriver: true }).start(() => setVisible(false)), 620);
    return () => clearTimeout(timer);
  }, [opacity, scale]);
  if (!visible) return null;
  const accent = ROLE_COLORS[role] || colors.primary;
  return <Animated.View pointerEvents="none" style={[styles.overlay, { opacity, backgroundColor: '#FFFFFF' }]}><Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}><View style={[styles.logoCard, { shadowColor: accent }]}><KingOfExpressBrand width={220} compact /></View><Text style={[styles.title, { color: '#111827' }]}>DeliApp</Text><Text style={[styles.role, { color: accent }]}>{ROLE_LABELS[role] || ROLE_LABELS.all}</Text><View style={[styles.progress, { backgroundColor: accent }]} /></Animated.View></Animated.View>;
}

const styles = StyleSheet.create({ overlay: { ...StyleSheet.absoluteFillObject, zIndex: 100, alignItems: 'center', justifyContent: 'center' }, logoCard: { width: 230, paddingVertical: 18, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', shadowOpacity: 0.16, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 }, title: { marginTop: 22, fontSize: 30, fontWeight: '900', letterSpacing: 0.5 }, role: { marginTop: 4, fontSize: 15, fontWeight: '900', letterSpacing: 1 }, progress: { width: 52, height: 4, borderRadius: 2, marginTop: 20 } });
