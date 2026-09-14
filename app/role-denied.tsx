import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { useAuthContext } from '@/lib/auth-context';
import { APP_ROLE, APP_ROLE_LABEL } from '@/lib/app-role';

export default function RoleDeniedScreen() {
  const colors = useColors();
  const router = useRouter();
  const { logout } = useAuthContext();
  return (
    <ScreenContainer className="p-6">
      <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
        <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '800', letterSpacing: 1 }}>AOK LOGISTICS</Text>
        <Text style={{ color: colors.foreground, fontSize: 28, fontWeight: '800' }}>This account cannot use this app</Text>
        <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22 }}>
          {APP_ROLE === 'all' ? 'Your account is not enabled for any operational role yet.' : `You are signed in to an account that does not have access to the ${APP_ROLE_LABEL[APP_ROLE]} build.`} Please contact the platform administrator or sign out and use another account.
        </Text>
        <TouchableOpacity onPress={async () => { await logout(); router.replace('/login'); }} style={{ backgroundColor: colors.primary, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10 }}>
          <Text style={{ color: '#fff', fontWeight: '800' }}>Sign out</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}
