import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useColors } from '@/hooks/use-colors';

interface StatCardProps {
  label: string;
  value: string | number;
  color?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, color, icon }: StatCardProps) {
  const colors = useColors();
  const valueColor = color ?? colors.primary;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {icon && <View style={styles.iconWrapper}>{icon}</View>}
      <Text style={[styles.value, { color: valueColor }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  iconWrapper: { marginBottom: 4 },
  value: { fontSize: 24, fontWeight: '800' },
  label: { fontSize: 12, textAlign: 'center' },
});
