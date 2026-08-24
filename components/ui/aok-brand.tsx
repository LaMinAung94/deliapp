import { Image, StyleSheet, View } from 'react-native';

const AOK_LOGO = require('../../assets/images/aok-logo.png');

export function AokBrand({ width = 220, compact = false }: { width?: number; compact?: boolean }) {
  const height = width * 0.5625;
  return (
    <View style={[styles.panel, compact && styles.compact]}>
      <Image source={AOK_LOGO} resizeMode="contain" style={{ width, height }} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#071A3A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 7,
    elevation: 3,
  },
  compact: { shadowOpacity: 0.10, elevation: 2 },
});
