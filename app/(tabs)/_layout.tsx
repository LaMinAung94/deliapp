import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";
import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useQuery } from '@tanstack/react-query';
import { apiListNotifications } from '@/lib/api-client';
import { useAuthContext } from '@/lib/auth-context';
import { userHasRole } from '@/lib/app-role';

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuthContext();
  const { data: unreadNotifications = [] } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => apiListNotifications(true),
    refetchInterval: 30000,
    enabled: !!user,
  });
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);
  const tabBarHeight = 56 + bottomPadding;
  const customer = userHasRole(user, 'customer') || userHasRole(user, 'public_buyer');
  const provider = userHasRole(user, 'provider');
  const courier = userHasRole(user, 'courier');
  const admin = userHasRole(user, 'admin');

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: { paddingTop: 8, paddingBottom: bottomPadding, height: tabBarHeight, backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 0.5 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: ({ color }) => <IconSymbol size={26} name="house.fill" color={color} /> }} />
      <Tabs.Screen name="scanner" options={{ title: "Scanner", href: courier || admin ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="qrcode.viewfinder" color={color} /> }} />
      <Tabs.Screen name="waybills" options={{ title: "Waybills", href: courier || customer || admin ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="doc.text.fill" color={color} /> }} />
      <Tabs.Screen name="pickup" options={{ title: "Pickup", href: customer ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="plus.circle.fill" color={color} /> }} />
      <Tabs.Screen name="marketplace" options={{ title: "Shop", href: customer ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="bag.fill" color={color} /> }} />
      <Tabs.Screen name="order-history" options={{ title: "Orders", href: customer ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="doc.text.fill" color={color} /> }} />
      <Tabs.Screen name="notifications" options={{ title: "Alerts", tabBarBadge: unreadNotifications.length || undefined, tabBarIcon: ({ color }) => <IconSymbol size={26} name="bell.fill" color={color} /> }} />
      <Tabs.Screen name="wallet" options={{ title: "Wallet", href: customer ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="creditcard.fill" color={color} /> }} />
      <Tabs.Screen name="provider-topup" options={{ title: "Top-ups", href: provider ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="creditcard.fill" color={color} /> }} />
      <Tabs.Screen name="provider-customers" options={{ title: "Customers", href: provider ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="person.2.fill" color={color} /> }} />
      <Tabs.Screen name="provider-waybills" options={{ title: "Waybills", href: provider ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="doc.text.fill" color={color} /> }} />
      <Tabs.Screen name="provider-staff" options={{ title: "Staff", href: provider ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="person.2.fill" color={color} /> }} />
      <Tabs.Screen name="courier-route" options={{ title: "Route", href: courier ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="map.fill" color={color} /> }} />
      <Tabs.Screen name="deliveries" options={{ title: "Deliveries", href: courier ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="shippingbox.fill" color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({ color }) => <IconSymbol size={26} name="person.fill" color={color} /> }} />
      <Tabs.Screen name="subscription" options={{ title: "Monthly Fee", href: customer ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="banknote.fill" color={color} /> }} />
      <Tabs.Screen name="admin" options={{ title: "Admin", href: admin ? undefined : null, tabBarIcon: ({ color }) => <IconSymbol size={26} name="gear" color={color} /> }} />
    </Tabs>
  );
}
