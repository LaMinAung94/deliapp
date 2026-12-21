import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { useAuthContext } from '@/lib/auth-context';
import { useColors } from '@/hooks/use-colors';
import { apiGetImportCapabilities } from '@/lib/api-client';
import { userCanUseBuild, userHasRole } from '@/lib/app-role';

interface InfoRowProps {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
  last?: boolean;
}

function InfoRow({ label, value, colors, last }: InfoRowProps) {
  return (
    <View style={[styles.infoRow, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <Text style={[styles.infoLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.foreground }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, serverUrl, logout } = useAuthContext();
  const colors = useColors();
  const router = useRouter();
  const canCheckImports = !!user && userCanUseBuild(user) && (
    userHasRole(user, 'admin') || userHasRole(user, 'provider') || userHasRole(user, 'customer') || userHasRole(user, 'public_buyer')
  );
  const imports = useQuery({
    queryKey: ['excel-import-capabilities', user?.id, serverUrl, user?.role],
    queryFn: apiGetImportCapabilities,
    enabled: canCheckImports,
    retry: false,
  });
  const hasCommitImport = imports.data?.types.some((entry) => entry.mode === 'commit');
  const hasPickupImport = imports.data?.types.some((entry) => entry.key === 'pickup_items' && entry.mode === 'draft');

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await logout();
          },
        },
      ]
    );
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <ScreenContainer>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.profileHeader, { backgroundColor: colors.primary }]}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.profileName}>{user?.name ?? 'Unknown User'}</Text>
          <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
          {user?.role && (
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user.role}</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>ACCOUNT INFORMATION</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <InfoRow label="Full Name" value={user?.name ?? '—'} colors={colors} />
            <InfoRow label="Email" value={user?.email ?? '—'} colors={colors} />
            {user?.phone ? <InfoRow label="Phone" value={user.phone} colors={colors} /> : null}
            <InfoRow label="User ID" value={user?.id ? String(user.id) : '—'} colors={colors} last />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>SERVER</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <InfoRow label="Server URL" value={serverUrl || '—'} colors={colors} last />
          </View>
        </View>

        {canCheckImports && (hasCommitImport || hasPickupImport) && <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>IMPORT</Text>
          {hasCommitImport && <TouchableOpacity accessibilityRole="button" style={[styles.providerButton, { backgroundColor: colors.primary }]} onPress={() => router.push('/excel-import' as never)}><Text style={styles.providerButtonText}>Excel Import & Templates</Text></TouchableOpacity>}
          {hasPickupImport && <TouchableOpacity accessibilityRole="button" style={[styles.providerButton, { backgroundColor: colors.primary, marginTop: hasCommitImport ? 10 : 0 }]} onPress={() => router.push('/(tabs)/pickup' as never)}><Text style={styles.providerButtonText}>Import Pickup Items</Text></TouchableOpacity>}
          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8 }}>Use the server template and review the validated preview. Pickup imports stay editable until you request pickup.</Text>
        </View>}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>APP</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <InfoRow label="Version" value="1.0.0" colors={colors} />
            <InfoRow label="API Version" value="v1" colors={colors} last />
          </View>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.logoutButton, { borderColor: colors.error }]}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Text style={[styles.logoutText, { color: colors.error }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingBottom: 40 },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 32,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 28, fontWeight: '800', color: '#fff' },
  profileName: { fontSize: 20, fontWeight: '700', color: '#fff' },
  profileEmail: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  roleBadge: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
  },
  roleText: { fontSize: 12, color: '#fff', fontWeight: '600' },
  section: { paddingHorizontal: 16, marginTop: 24 },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: 8 },
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: '500', maxWidth: '60%' },
  logoutButton: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { fontSize: 16, fontWeight: '700' },
  providerButton: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  providerButtonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
