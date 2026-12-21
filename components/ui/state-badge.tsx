import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type AnyState = string;

interface StateBadgeProps {
  state: AnyState;
  size?: 'sm' | 'md';
}

interface StateConfig {
  label: string;
  bg: string;
  text: string;
}

const STATE_CONFIG: Record<string, StateConfig> = {
  draft:       { label: 'Draft',       bg: '#F1F5F9', text: '#64748B' },
  approved:    { label: 'Approved',    bg: '#DBEAFE', text: '#1D4ED8' },
  in_transit:  { label: 'In Transit',  bg: '#FEF3C7', text: '#B45309' },
  arrived:     { label: 'Arrived',     bg: '#D1FAE5', text: '#065F46' },
  completed:   { label: 'Completed',   bg: '#D1FAE5', text: '#065F46' },
  cancelled:   { label: 'Cancelled',   bg: '#FEE2E2', text: '#991B1B' },
  assigned:    { label: 'Assigned',    bg: '#EDE9FE', text: '#5B21B6' },
  accepted:    { label: 'Accepted',    bg: '#DBEAFE', text: '#1D4ED8' },
  ongoing:     { label: 'Ongoing',     bg: '#FEF3C7', text: '#B45309' },
  damaged:     { label: 'Damaged',     bg: '#FEE2E2', text: '#991B1B' },
  lost:        { label: 'Lost',        bg: '#FEE2E2', text: '#991B1B' },
  rejected:    { label: 'Rejected',    bg: '#FEE2E2', text: '#991B1B' },
};

function getConfig(state: AnyState): StateConfig {
  return STATE_CONFIG[state] ?? { label: state, bg: '#F1F5F9', text: '#64748B' };
}

export function StateBadge({ state, size = 'md' }: StateBadgeProps) {
  const cfg = getConfig(state);
  const isSmall = size === 'sm';
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }, isSmall && styles.badgeSm]}>
      <Text style={[styles.text, { color: cfg.text }, isSmall && styles.textSm]}>
        {cfg.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  badgeSm: { paddingHorizontal: 8, paddingVertical: 2 },
  text: { fontSize: 13, fontWeight: '600' },
  textSm: { fontSize: 11 },
});
