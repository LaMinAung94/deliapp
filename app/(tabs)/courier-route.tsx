import { useMemo } from 'react';
import { ActivityIndicator, FlatList, Linking, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiListPickupRequests } from '@/lib/api-client';
import type { PickupRequest } from '@/shared/types';

const ACTIVE_STATES = new Set(['assigned', 'accepted', 'confirmed']);

function googleRouteUrl(stops: PickupRequest[]) {
  const coordinates = stops
    .filter((stop) => Number.isFinite(Number(stop.pickup_lat)) && Number.isFinite(Number(stop.pickup_lng)))
    .map((stop) => `${Number(stop.pickup_lat)},${Number(stop.pickup_lng)}`);
  if (!coordinates.length) return null;
  const destination = coordinates[coordinates.length - 1];
  const waypoints = coordinates.slice(0, -1).join('|');
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving${waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ''}`;
}

export default function CourierRouteScreen() {
  const colors = useColors();
  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['courier-route-pickups'],
    queryFn: () => apiListPickupRequests({ limit: 100 }),
  });
  const stops = useMemo(() => (data?.data ?? []).filter((pickup) => ACTIVE_STATES.has(pickup.state) && pickup.pickup_lat != null && pickup.pickup_lng != null), [data?.data]);
  const routeUrl = googleRouteUrl(stops);

  if (isLoading) return <ScreenContainer><ActivityIndicator color={colors.primary} style={{ marginTop: 70 }} /></ScreenContainer>;

  return (
    <ScreenContainer>
      <FlatList
        data={stops}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
        ListHeaderComponent={(
          <View style={{ gap: 8, marginBottom: 8 }}>
            <Text style={{ color: colors.foreground, fontSize: 26, fontWeight: '800' }}>Today’s Pickup Route</Text>
            <Text style={{ color: colors.muted, lineHeight: 20 }}>Stops are ordered by the courier pickup list. Only assigned pickups with saved GPS coordinates appear here.</Text>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Text style={{ color: colors.foreground, fontWeight: '800' }}>{stops.length} stops</Text>
              {routeUrl && <TouchableOpacity onPress={() => Linking.openURL(routeUrl)} style={{ backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Open in Google Maps</Text></TouchableOpacity>}
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={{ color: colors.muted, textAlign: 'center', marginTop: 50 }}>No geolocated pickup stops are assigned yet.</Text>}
        renderItem={({ item, index }) => (
          <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14, gap: 5 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>{index + 1}</Text></View><Text style={{ color: colors.foreground, fontSize: 16, fontWeight: '800', flex: 1 }}>{item.contact_name}</Text><Text style={{ color: colors.primary, fontWeight: '700' }}>{item.state}</Text></View>
            <Text style={{ color: colors.muted }}>{item.contact_phone}</Text>
            <Text style={{ color: colors.foreground }}>{item.pickup_address}</Text>
            <Text style={{ color: colors.muted }}>{item.waybill_count ?? item.planned_waybill_count ?? 0} waybills · {item.requested_date ?? 'Today'}</Text>
            <TouchableOpacity onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${Number(item.pickup_lat)},${Number(item.pickup_lng)}`)}><Text style={{ color: colors.primary, fontWeight: '700' }}>Navigate to this stop</Text></TouchableOpacity>
          </View>
        )}
      />
    </ScreenContainer>
  );
}
