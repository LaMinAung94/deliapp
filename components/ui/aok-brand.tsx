import { Image, StyleSheet, View } from 'react-native';

const AOK_LOGO = require('../../assets/images/aok-logo.png');

export function AokBrand({ width = 220, compact = false }: { width?: number; compact?: boolean }) {
  const height = width * 0.563;
  return <View style={[styles.container, compact && styles.compact]}><Image source={AOK_LOGO} resizeMode="contain" style={{ width, height }} /></View>;
}

const styles = StyleSheet.create({ container: { alignItems: 'center', justifyContent: 'center' }, compact: { opacity: 0.92 } });
