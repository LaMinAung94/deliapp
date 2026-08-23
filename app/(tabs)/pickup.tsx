import { useCallback, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, StyleSheet, Alert, ScrollView, RefreshControl } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { apiCreatePickupRequest, apiListCities, apiListPickupRequests, apiListServiceTypes } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import type { PickupRequest } from '@/shared/types';

type FieldProps = { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; keyboardType?: 'default' | 'phone-pad' | 'numeric' };

function Field({ label, value, onChangeText, placeholder, keyboardType = 'default' }: FieldProps) {
  const colors = useColors();
  return <View style={styles.field}><Text style={[styles.label, { color: colors.muted }]}>{label}</Text><TextInput style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={keyboardType} /></View>;
}

export default function PickupScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const [pickupAddress, setPickupAddress] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [packageDescription, setPackageDescription] = useState('');
  const [weight, setWeight] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [receiverAddress, setReceiverAddress] = useState('');
  const [pickupCityId, setPickupCityId] = useState<number>();
  const [receiverCityId, setReceiverCityId] = useState<number>();
  const [serviceTypeId, setServiceTypeId] = useState<number>();

  const cities = useQuery({ queryKey: ['config', 'cities'], queryFn: apiListCities });
  const serviceTypes = useQuery({ queryKey: ['config', 'service-types'], queryFn: apiListServiceTypes });
  const requests = useQuery({ queryKey: ['pickup-requests'], queryFn: () => apiListPickupRequests({ limit: 20 }) });
  const createMutation = useMutation({
    mutationFn: apiCreatePickupRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pickup-requests'] });
      setPickupAddress(''); setContactName(''); setContactPhone(''); setPackageDescription(''); setWeight(''); setReceiverName(''); setReceiverPhone(''); setReceiverAddress('');
      Alert.alert('Pickup requested', 'The pickup request has been sent to the operator.');
    },
    onError: (error: any) => Alert.alert('Request failed', error?.response?.data?.error?.message ?? error?.message ?? 'Unable to create pickup request.'),
  });

  const submit = () => {
    if (!pickupCityId || !receiverCityId) return Alert.alert('City required', 'Please select both pickup and receiver cities.');
    if (!pickupAddress || !contactName || !contactPhone || !packageDescription || !weight || !receiverName || !receiverPhone || !receiverAddress) return Alert.alert('Missing information', 'Please complete all required pickup and receiver fields.');
    createMutation.mutate({ pickup_address: pickupAddress, pickup_city_id: pickupCityId, contact_name: contactName, contact_phone: contactPhone, package_description: packageDescription, weight: Number(weight), receiver_name: receiverName, receiver_phone: receiverPhone, receiver_address: receiverAddress, receiver_city_id: receiverCityId, service_type_id: serviceTypeId });
  };

  const refresh = useCallback(() => { requests.refetch(); }, [requests]);
  const pickupItems = cities.data ?? [];
  const serviceItems = serviceTypes.data ?? [];
  const renderRequest = ({ item }: { item: PickupRequest }) => <View style={[styles.requestCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.row}><Text style={[styles.requestTitle, { color: colors.foreground }]}>{item.name}</Text><Text style={[styles.state, { color: colors.primary }]}>{item.state}</Text></View><Text style={[styles.requestText, { color: colors.muted }]}>Pickup: {item.pickup_city_id?.name ?? '—'} · {item.pickup_address}</Text><Text style={[styles.requestText, { color: colors.muted }]}>Receiver: {item.receiver_name} · {item.receiver_city_id?.name ?? '—'}</Text>{item.waybill_id && <Text style={[styles.requestText, { color: colors.primary }]}>Waybill: {item.waybill_id.name}</Text>}</View>;

  return <ScreenContainer><FlatList
    data={requests.data?.data ?? []}
    keyExtractor={(item) => String(item.id)}
    renderItem={renderRequest}
    contentContainerStyle={styles.list}
    refreshControl={<RefreshControl refreshing={requests.isFetching} onRefresh={refresh} tintColor={colors.primary} />}
    ListHeaderComponent={<View><Text style={[styles.headerTitle, { color: colors.foreground }]}>Request a Pickup</Text><Text style={[styles.subtitle, { color: colors.muted }]}>A courier will collect your package and the operator will create the waybill.</Text><View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Field label="Pickup Address *" value={pickupAddress} onChangeText={setPickupAddress} placeholder="Where should we collect?" /><Field label="Contact Name *" value={contactName} onChangeText={setContactName} placeholder="Pickup contact" /><Field label="Contact Phone *" value={contactPhone} onChangeText={setContactPhone} placeholder="09..." keyboardType="phone-pad" /><Text style={[styles.label, { color: colors.muted }]}>Pickup City *</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{pickupItems.map((city) => <TouchableOpacity key={city.id} style={[styles.chip, { borderColor: pickupCityId === city.id ? colors.primary : colors.border }, pickupCityId === city.id && { backgroundColor: colors.primary }]} onPress={() => setPickupCityId(city.id)}><Text style={{ color: pickupCityId === city.id ? '#fff' : colors.muted }}>{city.name}</Text></TouchableOpacity>)}</ScrollView><Field label="Package Description *" value={packageDescription} onChangeText={setPackageDescription} placeholder="What are we collecting?" /><Field label="Weight (kg) *" value={weight} onChangeText={setWeight} placeholder="1.0" keyboardType="numeric" /><Text style={[styles.label, { color: colors.muted }]}>Service Type</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{serviceItems.map((service) => <TouchableOpacity key={service.id} style={[styles.chip, { borderColor: serviceTypeId === service.id ? colors.primary : colors.border }, serviceTypeId === service.id && { backgroundColor: colors.primary }]} onPress={() => setServiceTypeId(service.id)}><Text style={{ color: serviceTypeId === service.id ? '#fff' : colors.muted }}>{service.name}</Text></TouchableOpacity>)}</ScrollView><Text style={[styles.sectionTitle, { color: colors.foreground }]}>Receiver</Text><Field label="Name *" value={receiverName} onChangeText={setReceiverName} placeholder="Receiver name" /><Field label="Phone *" value={receiverPhone} onChangeText={setReceiverPhone} placeholder="09..." keyboardType="phone-pad" /><Field label="Address *" value={receiverAddress} onChangeText={setReceiverAddress} placeholder="Receiver address" /><Text style={[styles.label, { color: colors.muted }]}>Receiver City *</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{pickupItems.map((city) => <TouchableOpacity key={city.id} style={[styles.chip, { borderColor: receiverCityId === city.id ? colors.primary : colors.border }, receiverCityId === city.id && { backgroundColor: colors.primary }]} onPress={() => setReceiverCityId(city.id)}><Text style={{ color: receiverCityId === city.id ? '#fff' : colors.muted }}>{city.name}</Text></TouchableOpacity>)}</ScrollView><TouchableOpacity style={[styles.submit, { backgroundColor: colors.primary }]} onPress={submit} disabled={createMutation.isPending}>{createMutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Request Pickup</Text>}</TouchableOpacity></View><Text style={[styles.sectionTitle, { color: colors.muted }]}>MY PICKUP REQUESTS</Text></View>}
    ListEmptyComponent={<View style={styles.empty}><Text style={{ color: colors.muted }}>No pickup requests yet.</Text></View>}
  /></ScreenContainer>;
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, gap: 10 },
  headerTitle: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  formCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 22 },
  field: { marginBottom: 12 },
  label: { fontSize: 12, marginBottom: 6 },
  input: { minHeight: 42, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, fontSize: 14 },
  chips: { gap: 8, paddingBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderRadius: 18 },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginTop: 10, marginBottom: 10 },
  submit: { minHeight: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  submitText: { color: '#fff', fontWeight: '700' },
  requestCard: { borderWidth: 1, borderRadius: 12, padding: 13, gap: 5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  requestTitle: { fontWeight: '700' },
  state: { fontSize: 12, fontWeight: '600' },
  requestText: { fontSize: 13, lineHeight: 18 },
  empty: { alignItems: 'center', padding: 30 },
});
