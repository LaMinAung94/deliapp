import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthContext } from '@/lib/auth-context';
import { apiRegisterPushToken } from '@/lib/api-client';

const ROLE_SOUNDS: Record<string, string> = { all: 'all.wav', public_buyer: 'publicbuyer.wav', customer: 'customer.wav', courier: 'courier.wav', provider: 'provider.wav', admin: 'admin.wav' };

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
});

async function registerPushToken(role: string) {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  const sound = ROLE_SOUNDS[role] || ROLE_SOUNDS.all;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(`role-${role}`, { name: `${role} alerts`, importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 250, 180, 250], sound, lightColor: '#1D4ED8' });
  }
  const permissions = await Notifications.getPermissionsAsync();
  let status = permissions.status;
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
  if (!projectId) { console.warn('Push registration skipped: EXPO_PUBLIC_EXPO_PROJECT_ID is not configured.'); return null; }
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

export function PushNotificationManager() {
  const { isAuthenticated } = useAuthContext();
  const router = useRouter();
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isAuthenticated) return;
    const role = String(Constants.expoConfig?.extra?.appRole || 'all');
    registerPushToken(role).then(async (token) => { if (token) await apiRegisterPushToken({ token, platform: Platform.OS, app_role: role }); }).catch((error) => console.warn('Push registration failed', error));
    const received = Notifications.addNotificationReceivedListener(() => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-orders'] });
    });
    const response = Notifications.addNotificationResponseReceivedListener((event) => {
      const data = event.notification.request.content.data as { marketplaceOrderId?: number; orderId?: number };
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-orders'] });
      if (data.marketplaceOrderId || data.orderId) router.push(`/marketplace-order/${data.marketplaceOrderId || data.orderId}` as never);
      else router.push('/(tabs)/notifications' as never);
    });
    return () => { received.remove(); response.remove(); };
  }, [isAuthenticated, queryClient, router]);
  return null;
}
