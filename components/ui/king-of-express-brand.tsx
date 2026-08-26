import { Image, StyleSheet, View } from 'react-native';

const KING_OF_EXPRESS_LOGO = require('../../assets/images/king-of-express-logo.png');

export function KingOfExpressBrand({ width = 220, compact = false }: { width?: number; compact?: boolean }) {
  const height = width * 0.545;
  return (
    <View style={[styles.panel, compact && styles.compact]}>
      <Image source={KING_OF_EXPRESS_LOGO} resizeMode="contain" style={{ width, height }} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#071A3A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 9,
    elevation: 4,
  },
  compact: { shadowOpacity: 0.12, elevation: 2, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 5 },
});
