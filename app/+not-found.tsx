import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';

export default function NotFoundScreen() {
  const colors = useColors();
  return (
    <ScreenContainer>
      <View style={styles.container}>
        <Text style={[styles.title, { color: colors.foreground }]}>Page not found</Text>
        <Text style={[styles.message, { color: colors.muted }]}>The screen you requested does not exist.</Text>
        <Link href="/" style={[styles.link, { color: colors.primary }]}>Go to Home</Link>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 8 },
  message: { fontSize: 14, textAlign: 'center', marginBottom: 18 },
  link: { fontSize: 16, fontWeight: '700' },
});
