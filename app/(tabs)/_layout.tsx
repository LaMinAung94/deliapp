import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";
import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useQuery } from '@tanstack/react-query';
import { apiListNotifications } from '@/lib/api-client';
import { useAuthContext } from '@/lib/auth-context';
import { APP_ROLE } from '@/lib/app-role';

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuthContext();
  const { data: unreadNotifications = [] } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => apiListNotifications(true),
    refetchInterval: 30000,
  });
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);
  const tabBarHeight = 56 + bottomPadding;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          paddingTop: 8,
          paddingBottom: bottomPadding,
          height: tabBarHeight,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 0.5,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="scanner"
        options={{
          title: "Scanner",
          href: APP_ROLE === 'courier' && !user?.is_customer && !user?.is_provider_admin ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="qrcode.viewfinder" color={color} />,
        }}
      />
      <Tabs.Screen
        name="waybills"
        options={{
          title: "Waybills",
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="doc.text.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="pickup"
        options={{
          title: "Pickup",
          href: APP_ROLE === 'customer' && user?.is_customer ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="plus.circle.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="marketplace"
        options={{
          title: "Shop",
          href: (APP_ROLE === 'customer' || APP_ROLE === 'public_buyer') && user?.is_customer ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="bag.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: "Alerts",
          tabBarBadge: unreadNotifications.length || undefined,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="bell.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: "Wallet",
          href: APP_ROLE === 'customer' && user?.is_customer ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="creditcard.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="provider-topup"
        options={{
          title: "Top-ups",
          href: APP_ROLE === 'provider' && user?.is_provider_admin ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="creditcard.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="provider-customers"
        options={{
          title: "Customers",
          href: APP_ROLE === 'provider' && user?.is_provider_admin ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="person.2.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="provider-waybills"
        options={{
          title: "Waybills",
          href: APP_ROLE === 'provider' && user?.is_provider_admin ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="doc.text.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="courier-route"
        options={{
          title: "Route",
          href: APP_ROLE === 'courier' && !user?.is_customer && !user?.is_provider_admin ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="map.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="deliveries"
        options={{
          title: "Deliveries",
          href: APP_ROLE === 'courier' && !user?.is_customer && !user?.is_provider_admin ? undefined : null,
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="shippingbox.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="person.fill" color={color} />,
        }}
      />
    </Tabs>
  );
}
