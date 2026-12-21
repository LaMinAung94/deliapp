import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { ExcelImport } from '@/components/excel-import';
import { useColors } from '@/hooks/use-colors';
import { useAuthContext } from '@/lib/auth-context';
import { userCanUseBuild } from '@/lib/app-role';

export default function ExcelImportScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, isLoading } = useAuthContext();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile' as never);
  };
  return <ScreenContainer>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to profile" onPress={goBack} style={[styles.back, { borderColor: colors.border }]}><Text style={{ color: colors.primary, fontWeight: '700' }}>‹ Back</Text></TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Excel Import</Text>
      </View>
      {isLoading ? <Text style={{ color: colors.muted }}>Loading your account…</Text> : !user || !userCanUseBuild(user) ? <View style={[styles.guard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <Text style={[styles.guardTitle, { color: colors.foreground }]}>Import unavailable</Text>
        <Text style={{ color: colors.muted, lineHeight: 21 }}>Sign in with an account supported by this app build. This screen does not change your account access or role.</Text>
      </View> : <ExcelImport onOpenPickup={() => router.push('/(tabs)/pickup' as never)} />}
    </ScrollView>
  </ScreenContainer>;
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, width: '100%', maxWidth: 780, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
  back: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 9, borderWidth: 1, minHeight: 44, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700' },
  guard: { padding: 18, borderRadius: 12, borderWidth: 1, gap: 10 },
  guardTitle: { fontSize: 18, fontWeight: '700' },
});
