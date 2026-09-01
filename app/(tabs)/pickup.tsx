import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import SignatureScreen from 'react-native-signature-canvas';
import { ScreenContainer } from '@/components/screen-container';
import { apiCreatePickupRequest, apiGetCustomerProfile, apiGetPaymentOptions, apiListCities, apiListPickupRequests, apiListProviders, apiListServiceTypes, apiPreviewPickupPrice, apiUpdatePickupRequest } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import { useAuthContext } from '@/lib/auth-context';
import type { PickupPricePreview, PickupRequest, ProviderSummary } from '@/shared/types';
import { ReceiverEditor } from '@/components/pickup/receiver-editor';

type CityOption = { id: number; name: string };
type ServiceOption = { id: number; name: string };
type Item = {
  receiver_id?: number;
  receiver_name: string;
  receiver_phone: string;
  receiver_mobile?: string;
  receiver_mobile2?: string;
  receiver_identity_no?: string;
  receiver_address: string;
  receiver_street2?: string;
  receiver_country_id?: number;
  receiver_state_id?: number;
  receiver_township_id?: number;
  receiver_ward_id?: number;
  receiver_city_id?: number;
  weight: string;
  service_type_id?: number;
  payment_by_id?: number;
  payment_type_id?: number;
  service_cod?: boolean;
  cod: string;
  package_description: string;
};
const newItem = (): Item => ({ receiver_name: '', receiver_phone: '', receiver_address: '', weight: '1', service_cod: false, cod: '', package_description: '' });

const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const isValidPickupDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= todayIso();

const formatMoney = (value: unknown) => {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount.toLocaleString() : '0';
};

const safeThreshold = (value: unknown) => {
  const threshold = Number(value ?? 10);
  return Number.isFinite(threshold) && threshold > 0 ? threshold : 10;
};

function Field({ label, value, onChangeText, placeholder, keyboardType = 'default' }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; keyboardType?: 'default' | 'phone-pad' | 'numeric' }) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <TextInput style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={keyboardType} />
    </View>
  );
}

function Dropdown({ label, value, options, onChange, placeholder, disabled = false }: { label: string; value?: number; options: CityOption[]; onChange: (id: number) => void; placeholder: string; disabled?: boolean }) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.id === value);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <TouchableOpacity disabled={disabled} onPress={() => setOpen(true)} style={[styles.dropdown, { borderColor: colors.border, backgroundColor: colors.background, opacity: disabled ? 0.55 : 1 }]} accessibilityRole="button" accessibilityLabel={label}>
        <Text style={{ color: selected ? colors.foreground : colors.muted, flex: 1 }}>{selected?.name ?? placeholder}</Text>
        <Text style={{ color: colors.primary, fontSize: 18 }}>⌄</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={[styles.modalCard, { backgroundColor: colors.surface }]} onPress={(event) => event.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => String(item.id)}
              style={styles.optionList}
              ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.muted }]}>No cities configured for this provider.</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity style={[styles.option, { borderBottomColor: colors.border }]} onPress={() => { onChange(item.id); setOpen(false); }}>
                  <Text style={{ color: colors.foreground, fontSize: 15 }}>{item.name}</Text>
                  {item.id === value && <Text style={{ color: colors.primary, fontWeight: '800' }}>✓</Text>}
                </TouchableOpacity>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function StateLabel({ state }: { state: string }) {
  const colors = useColors();
  const labels: Record<string, string> = { requested: 'Requested', confirmed: 'Confirmed', assigned: 'Assigned', accepted: 'Accepted', picked_up: 'Picked up', cancelled: 'Cancelled', rejected: 'Rejected' };
  return <Text style={[styles.state, { color: state === 'picked_up' ? '#16A34A' : colors.primary }]}>{labels[state] ?? state}</Text>;
}

function CustomerPickupForm() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const { companyId } = useLocalSearchParams<{ companyId?: string }>();
  const { user } = useAuthContext();
  const providers = useQuery({ queryKey: ['providers'], queryFn: apiListProviders });
  const [selectedCompanyId, setSelectedCompanyId] = useState<number>();
  const [pickupAddress, setPickupAddress] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [pickupCityId, setPickupCityId] = useState<number>();
  const [requestedDate, setRequestedDate] = useState(todayIso());
  const [items, setItems] = useState<Item[]>([newItem()]);
  const [pricePreview, setPricePreview] = useState<PickupPricePreview | null>(null);
  const customerProfile = useQuery({ queryKey: ['customer-profile'], queryFn: apiGetCustomerProfile });
  const selectedProvider: ProviderSummary | undefined = providers.data?.find((provider) => provider.id === selectedCompanyId);
  const defaultsApplied = useRef(false);
  useEffect(() => {
    if (!selectedCompanyId && companyId) setSelectedCompanyId(Number(companyId));
    else if (!selectedCompanyId && providers.data?.[0]) setSelectedCompanyId(providers.data[0].id);
  }, [companyId, providers.data, selectedCompanyId]);
  useEffect(() => {
    const profile = customerProfile.data;
    if (!profile || defaultsApplied.current) return;
    defaultsApplied.current = true;
    setContactName(profile.name || '');
    setContactPhone(profile.mobile || profile.phone || '');
    setPickupAddress([profile.street, profile.street2, profile.city, profile.l10n_mm_township_id?.name].filter(Boolean).join(', '));
  }, [customerProfile.data]);

  const cities = useQuery({ queryKey: ['config', 'cities', selectedCompanyId], queryFn: () => apiListCities(selectedCompanyId), enabled: !!selectedCompanyId });
  const serviceTypes = useQuery({ queryKey: ['config', 'service-types', selectedCompanyId], queryFn: () => apiListServiceTypes(selectedCompanyId), enabled: !!selectedCompanyId });
  const paymentOptions = useQuery({ queryKey: ['config', 'payment-options', selectedCompanyId], queryFn: () => apiGetPaymentOptions(selectedCompanyId), enabled: !!selectedCompanyId });
  const defaultPaymentBy = paymentOptions.data?.default_payment_by_id;
  const defaultPaymentType = paymentOptions.data?.default_payment_type_id;
  const paymentByCode = paymentOptions.data?.payment_by.find((option) => option.id === defaultPaymentBy?.id)?.code;
  const paymentTypeCode = paymentOptions.data?.payment_type.find((option) => option.id === defaultPaymentType?.id)?.code;
  const codAllowed = paymentByCode === 'sender' && paymentTypeCode === 'postpaid';
  const requests = useQuery({ queryKey: ['pickup-requests'], queryFn: () => apiListPickupRequests({ limit: 20 }) });
  const updateItem = (index: number, patch: Partial<Item>) => { setPricePreview(null); setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item)); };
  const priceMutation = useMutation({
    mutationFn: apiPreviewPickupPrice,
    onSuccess: (preview) => setPricePreview(preview),
    onError: (error: any) => Alert.alert('Price calculation failed', error?.response?.data?.error?.message ?? error?.message ?? 'Complete the city, receiver, weight, and service type fields first.'),
  });
  const createMutation = useMutation({
    mutationFn: apiCreatePickupRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pickup-requests'] });
      setPickupAddress(''); setContactName(''); setContactPhone(''); setPickupCityId(undefined); setRequestedDate(todayIso()); setItems([newItem()]);
      Alert.alert('Pickup requested', 'The pickup request was sent to the selected logistics company.');
    },
    onError: (error: any) => Alert.alert('Request failed', error?.response?.data?.error?.message ?? error?.message ?? 'Unable to create pickup request.'),
  });
  const buildItems = () => items.map((item) => ({
    ...item,
    weight: Number(item.weight),
    receiver_city_id: item.receiver_city_id!,
    service_cod: Boolean(item.service_cod),
    cod: item.service_cod ? Number(item.cod || 0) : 0,
    payment_by_id: item.payment_by_id ?? paymentOptions.data?.default_payment_by_id?.id,
    payment_type_id: item.payment_type_id ?? paymentOptions.data?.default_payment_type_id?.id,
  }));
  const calculatePrice = () => {
    if (!selectedCompanyId || !pickupCityId) return Alert.alert('Price calculation', 'Select a pickup city first.');
    if (!paymentOptions.data?.default_payment_by_id?.id || !paymentOptions.data?.default_payment_type_id?.id) return Alert.alert('Payment configuration', 'The selected customer type has no valid default Payment By and Payment Type. Ask the operator to configure both values.');
    if (!isValidPickupDate(requestedDate)) return Alert.alert('Pickup date', 'Enter a valid pickup date in YYYY-MM-DD format. The date cannot be in the past.');
    const preparedItems = buildItems();
    if (preparedItems.some((item) => item.service_cod && !codAllowed)) return Alert.alert('COD unavailable', 'COD requires the configured Sender payment and Postpaid payment type.');
    if (preparedItems.some((item) => item.service_cod && item.cod <= 0)) return Alert.alert('COD amount', 'Enter a COD amount greater than zero for every COD waybill.');
    if (preparedItems.some((item) => !item.receiver_city_id || !item.service_type_id || Number(item.weight) <= 0)) return Alert.alert('Price calculation', 'Select receiver city and service type, and enter a valid weight for every waybill.');
    priceMutation.mutate({ company_id: selectedCompanyId, pickup_city_id: pickupCityId, requested_date: requestedDate, items: preparedItems });
  };
  const submit = () => {
    if (!selectedCompanyId || !pickupAddress || !contactName || !contactPhone || !pickupCityId) return Alert.alert('Missing information', 'Select the registered logistics company, pickup city, and complete the pickup contact fields.');
    if (!isValidPickupDate(requestedDate)) return Alert.alert('Pickup date', 'Enter a valid pickup date in YYYY-MM-DD format. The date cannot be in the past.');
    if (!paymentOptions.data?.default_payment_by_id?.id || !paymentOptions.data?.default_payment_type_id?.id) return Alert.alert('Payment configuration', 'The selected customer type has no valid default Payment By and Payment Type. Ask the operator to configure both values.');
    const preparedItems = buildItems();
    if (preparedItems.some((item) => item.service_cod && !codAllowed)) return Alert.alert('COD unavailable', 'COD requires the configured Sender payment and Postpaid payment type.');
    if (preparedItems.some((item) => item.service_cod && item.cod <= 0)) return Alert.alert('COD amount', 'Enter a COD amount greater than zero for every COD waybill.');
    const missing = preparedItems.find((item) => !item.receiver_name || !item.receiver_phone || !item.receiver_address || !item.receiver_city_id || !item.package_description || Number(item.weight) <= 0 || (!item.receiver_id && (!item.receiver_identity_no || !item.receiver_street2 || !item.receiver_country_id || !item.receiver_township_id)));
    if (missing) return Alert.alert('Missing waybill information', 'Complete receiver name, phone, NRC, both address lines, active country, township, receiver city, weight, service type, and package description.');
    createMutation.mutate({ company_id: selectedCompanyId, pickup_address: pickupAddress, pickup_city_id: pickupCityId, contact_name: contactName, contact_phone: contactPhone, requested_date: requestedDate, service_cod: preparedItems[0].service_cod, cod: preparedItems[0].cod, planned_waybill_count: preparedItems.length, package_description: preparedItems[0].package_description, weight: preparedItems[0].weight, receiver_id: preparedItems[0].receiver_id, receiver_name: preparedItems[0].receiver_name, receiver_phone: preparedItems[0].receiver_phone, receiver_address: preparedItems[0].receiver_address, receiver_city_id: preparedItems[0].receiver_city_id, service_type_id: preparedItems[0].service_type_id, payment_by_id: preparedItems[0].payment_by_id, payment_type_id: preparedItems[0].payment_type_id, items: preparedItems });
  };
  const refresh = useCallback(() => { requests.refetch(); }, [requests]);
  const cityOptions = (cities.data ?? []) as CityOption[];
  const serviceOptions = (serviceTypes.data ?? []) as ServiceOption[];

  const renderRequest = ({ item }: { item: PickupRequest }) => (
    <View style={[styles.requestCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}><Text style={[styles.requestTitle, { color: colors.foreground }]}>{item.name}</Text><StateLabel state={item.state} /></View>
      <Text style={[styles.requestText, { color: colors.muted }]}>{item.company_id?.name ?? 'Provider'} · {item.waybill_count ?? item.planned_waybill_count ?? 0} waybills · Pickup fee {formatMoney(item.pickup_charge)}</Text>
      <Text style={[styles.requestText, { color: colors.muted }]}>Pickup date: {item.requested_date ?? '—'} · Payment: {item.payment_by_id?.name ?? '—'} / {item.payment_type_id?.name ?? '—'}</Text>
      {item.service_cod && <Text style={[styles.requestText, { color: colors.warning }]}>COD: {formatMoney(item.cod)} MMK</Text>}
      {item.waybills?.slice(0, 3).map((waybill) => <Text key={waybill.id} style={[styles.requestText, { color: colors.primary }]}>Waybill: {waybill.name}</Text>)}
    </View>
  );

  return (
    <ScreenContainer>
      <FlatList
        data={requests.data?.data ?? []}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderRequest}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={requests.isFetching} onRefresh={refresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>Request a Pickup</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>Choose a logistics company and submit one or more waybills for a single pickup.</Text>
            <Text style={[styles.label, { color: colors.muted }]}>LOGISTICS COMPANY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {(providers.data ?? []).map((provider) => <TouchableOpacity key={provider.id} onPress={() => { setSelectedCompanyId(provider.id); setPickupCityId(undefined); setPricePreview(null); }} style={[styles.chip, { borderColor: provider.id === selectedCompanyId ? colors.primary : colors.border, backgroundColor: provider.id === selectedCompanyId ? colors.primary : colors.surface }]}><Text style={{ color: provider.id === selectedCompanyId ? '#fff' : colors.foreground, fontSize: 13, fontWeight: '600' }}>{provider.name}</Text></TouchableOpacity>)}
            </ScrollView>
            <View style={[styles.lockedProvider, { borderColor: colors.primary, backgroundColor: colors.background }]}>
              <Text style={{ color: colors.foreground, fontWeight: '800' }}>{selectedProvider?.name ?? 'No active provider available'}</Text>
              <Text style={[styles.lockedHint, { color: colors.muted }]}>Pickup pricing, wallet, and configuration use the selected provider.</Text>
            </View>
            {selectedProvider && <Text style={[styles.balanceHint, { color: colors.muted }]}>Prepaid balance: {formatMoney(selectedProvider.wallet_balance)} {selectedProvider.currency ?? 'MMK'} · Pickup fee: {items.length >= safeThreshold(selectedProvider.free_waybill_threshold) ? 'Free' : `${formatMoney(selectedProvider.pickup_charge)} ${selectedProvider.currency ?? 'MMK'}`}</Text>}
            <Text style={[styles.paymentHint, { color: colors.foreground }]}>Default Payment By: {paymentOptions.data?.default_payment_by_id?.name ?? (paymentOptions.isLoading ? 'Loading…' : 'Not configured')}</Text>
            <Text style={[styles.paymentHint, { color: colors.foreground }]}>Default Payment Type: {paymentOptions.data?.default_payment_type_id?.name ?? (paymentOptions.isLoading ? 'Loading…' : 'Not configured')}</Text>
            <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Field label="Pickup Address *" value={pickupAddress} onChangeText={setPickupAddress} placeholder="Where should we collect?" />
              <Field label="Contact Name *" value={contactName} onChangeText={setContactName} placeholder="Pickup contact" />
              <Field label="Contact Phone *" value={contactPhone} onChangeText={setContactPhone} placeholder="09..." keyboardType="phone-pad" />
              <Field label="Requested Pickup Date * (YYYY-MM-DD)" value={requestedDate} onChangeText={setRequestedDate} placeholder={todayIso()} />
              <Text style={[styles.dateHint, { color: colors.muted }]}>Choose today or a future pickup date.</Text>
              <Dropdown label="Pickup City *" value={pickupCityId} options={cityOptions} onChange={setPickupCityId} placeholder={cities.isLoading ? 'Loading cities…' : 'Select pickup city'} disabled={!selectedCompanyId || cities.isLoading} />
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>WAYBILL ITEMS ({items.length})</Text>
              {items.map((item, index) => <View key={index} style={[styles.itemCard, { borderColor: colors.border }]}>
                <View style={styles.row}><Text style={[styles.itemTitle, { color: colors.foreground }]}>Waybill {index + 1}</Text>{items.length > 1 && <TouchableOpacity onPress={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Text style={{ color: '#DC2626' }}>Remove</Text></TouchableOpacity>}</View>
                <ReceiverEditor companyId={selectedCompanyId} item={item} onChange={(patch) => updateItem(index, patch)} Field={Field} />
                <Dropdown label="Receiver City *" value={item.receiver_city_id} options={cityOptions} onChange={(id) => updateItem(index, { receiver_city_id: id, receiver_township_id: undefined, receiver_state_id: undefined, receiver_country_id: undefined, receiver_ward_id: undefined })} placeholder={cities.isLoading ? 'Loading receiver cities…' : 'Select receiver city'} disabled={!selectedCompanyId || cities.isLoading} />
                <Field label="Weight (kg) *" value={item.weight} onChangeText={(value) => updateItem(index, { weight: value })} placeholder="1" keyboardType="numeric" />
                <Field label="Package Description *" value={item.package_description} onChangeText={(value) => updateItem(index, { package_description: value })} placeholder="Package description" />
                <View style={styles.codRow}>
                  <View style={styles.codCopy}>
                    <Text style={[styles.label, { color: colors.foreground, marginBottom: 2 }]}>Cash on Delivery (COD)</Text>
                    <Text style={[styles.lockedHint, { color: colors.muted }]}>{codAllowed ? 'Collect this amount from the receiver.' : 'Requires Sender payment and Postpaid type.'}</Text>
                  </View>
                  <Switch value={Boolean(item.service_cod)} onValueChange={(value) => updateItem(index, { service_cod: value, cod: value ? item.cod : '' })} disabled={!codAllowed} trackColor={{ false: colors.border, true: colors.primary }} thumbColor="#fff" />
                </View>
                {item.service_cod && <Field label="COD Amount (MMK) *" value={item.cod} onChangeText={(value) => updateItem(index, { cod: value })} placeholder="0" keyboardType="numeric" />}
                <Text style={[styles.label, { color: colors.muted }]}>Service Type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{serviceOptions.map((service) => <TouchableOpacity key={service.id} style={[styles.chip, { borderColor: item.service_type_id === service.id ? colors.primary : colors.border }, item.service_type_id === service.id && { backgroundColor: colors.primary }]} onPress={() => updateItem(index, { service_type_id: service.id })}><Text style={{ color: item.service_type_id === service.id ? '#fff' : colors.muted }}>{service.name}</Text></TouchableOpacity>)}</ScrollView>
              </View>)}
              <TouchableOpacity style={[styles.addItem, { borderColor: colors.primary }]} onPress={() => setItems((current) => [...current, newItem()])}><Text style={{ color: colors.primary, fontWeight: '700' }}>+ Add another waybill</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.primary }]} onPress={calculatePrice} disabled={priceMutation.isPending}>{priceMutation.isPending ? <ActivityIndicator color={colors.primary} /> : <Text style={{ color: colors.primary, fontWeight: '700' }}>Calculate Delivery Price</Text>}</TouchableOpacity>
              {!!pricePreview && <View style={[styles.priceCard, { borderColor: colors.border, backgroundColor: colors.background }]}><Text style={{ color: colors.foreground, fontWeight: '800' }}>Estimated service charges: {formatMoney(pricePreview.total_service_charges)} {selectedProvider?.currency ?? 'MMK'}</Text>{pricePreview.items.map((preview, index) => <Text key={index} style={{ color: colors.muted, fontSize: 12 }}>Waybill {index + 1}: {formatMoney(preview.service_charges)} · {preview.duration_days} day(s){preview.arrival_date ? ` · Arrival ${preview.arrival_date}` : ''}</Text>)}</View>}
              <TouchableOpacity style={[styles.submit, { backgroundColor: colors.primary }]} onPress={submit} disabled={createMutation.isPending}>{createMutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Request Pickup</Text>}</TouchableOpacity>
            </View>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>MY PICKUP REQUESTS</Text>
          </View>
        }
        ListEmptyComponent={<View style={styles.empty}><Text style={{ color: colors.muted }}>No pickup requests yet.</Text></View>}
      />
    </ScreenContainer>
  );
}

function CourierPickupQueue() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const [signingPickup, setSigningPickup] = useState<PickupRequest | null>(null);
  const [pickupImageBase64, setPickupImageBase64] = useState<string | null>(null);
  const [batchErrors, setBatchErrors] = useState<Record<number, string>>({});
  const signatureRef = useRef<any>(null);
  const requests = useQuery({ queryKey: ['pickup-requests', 'courier'], queryFn: () => apiListPickupRequests({ limit: 50 }) });
  const refresh = useCallback(() => { requests.refetch(); }, [requests]);
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) => apiUpdatePickupRequest(id, payload),
    onSuccess: async (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['pickup-requests', 'courier'] });
      queryClient.invalidateQueries({ queryKey: ['courier-monthly-summary'] });
      setSigningPickup(null); setPickupImageBase64(null);
      if (variables.payload.action === 'picked_up') {
        try {
          await apiUpdatePickupRequest(data.id, { action: 'create_waybill' });
          setBatchErrors((current) => { const next = { ...current }; delete next[data.id]; return next; });
          queryClient.invalidateQueries({ queryKey: ['pickup-requests', 'courier'] });
          Alert.alert('Pickup completed', 'The signed pickup is complete and the batch waybills were created.');
        } catch (error: any) {
          const message = error?.response?.data?.error?.message ?? error?.message ?? 'Batch waybill creation failed. Complete the missing information and retry.';
          setBatchErrors((current) => ({ ...current, [data.id]: message }));
          queryClient.invalidateQueries({ queryKey: ['pickup-requests', 'courier'] });
          Alert.alert('Pickup saved', `Customer signature and pickup GPS were saved. Waybill creation failed: ${message}`);
        }
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      if (variables.payload.action === 'create_waybill') {
        setBatchErrors((current) => { const next = { ...current }; delete next[data.id]; return next; });
        queryClient.invalidateQueries({ queryKey: ['pickup-requests', 'courier'] });
        Alert.alert('Waybills created', 'The pickup batch waybills were created successfully.');
      }
    },
    onError: (error: any) => Alert.alert('Pickup update failed', error?.response?.data?.error?.message ?? error?.message ?? 'Unable to update pickup.'),
  });

  const accept = (pickup: PickupRequest) => updateMutation.mutate({ id: pickup.id, payload: { action: 'accept' } });
  const createWaybills = (pickup: PickupRequest) => updateMutation.mutate({ id: pickup.id, payload: { action: 'create_waybill' } });
  const complete = async (signature: string) => {
    if (!signingPickup) return;
    const cleaned = signature.replace('data:image/png;base64,', '');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') return Alert.alert('GPS required', 'Allow location access to complete the pickup and calculate courier distance.');
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      updateMutation.mutate({ id: signingPickup.id, payload: { action: 'picked_up', pickup_signature: cleaned, pickup_image: pickupImageBase64 ?? undefined, pickup_lat: location.coords.latitude, pickup_lng: location.coords.longitude } });
    } catch {
      Alert.alert('GPS error', 'The current pickup location could not be read.');
    }
  };
  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return Alert.alert('Camera permission required', 'Allow camera access to attach an optional pickup photo.');
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6, base64: true });
    if (!result.canceled && result.assets[0]) setPickupImageBase64(result.assets[0].base64 ?? null);
  };
  const pickups = (requests.data?.data ?? []).filter((pickup) => pickup.state === 'assigned' || pickup.state === 'accepted' || (pickup.state === 'picked_up' && !(pickup.waybill_count ?? pickup.waybills?.length ?? 0)));
  const renderPickup = ({ item }: { item: PickupRequest }) => (
    <View style={[styles.requestCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}><Text style={[styles.requestTitle, { color: colors.foreground }]}>{item.name}</Text><StateLabel state={item.state} /></View>
      <Text style={[styles.requestText, { color: colors.foreground }]}>{item.contact_name} · {item.contact_phone}</Text>
      <Text style={[styles.requestText, { color: colors.muted }]}>{item.pickup_city_id?.name ?? 'Pickup city'} · {item.pickup_address}</Text>
      <Text style={[styles.requestText, { color: colors.muted }]}>{item.waybill_count ?? item.planned_waybill_count ?? 0} waybill items · Pickup date {item.requested_date ?? '—'}</Text>
      <Text style={[styles.requestText, { color: colors.muted }]}>Payment By: {item.payment_by_id?.name ?? '—'} · Payment Type: {item.payment_type_id?.name ?? '—'}</Text>
      {item.service_cod && <Text style={[styles.requestText, { color: colors.warning }]}>COD: {formatMoney(item.cod)} MMK</Text>}
      {!!batchErrors[item.id] && <Text style={[styles.errorText, { color: '#DC2626' }]}>Waybill creation failed: {batchErrors[item.id]}</Text>}
      {item.state === 'assigned' ? <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={() => accept(item)} disabled={updateMutation.isPending}><Text style={styles.submitText}>Accept Pickup</Text></TouchableOpacity> : item.state === 'accepted' ? <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#16A34A' }]} onPress={() => { setSigningPickup(item); setPickupImageBase64(null); }} disabled={updateMutation.isPending}><Text style={styles.submitText}>Get Customer Signature & Complete</Text></TouchableOpacity> : <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={() => createWaybills(item)} disabled={updateMutation.isPending}><Text style={styles.submitText}>Retry Create Waybills</Text></TouchableOpacity>}
    </View>
  );

  return (
    <ScreenContainer>
      <FlatList data={pickups} keyExtractor={(item) => String(item.id)} renderItem={renderPickup} contentContainerStyle={styles.list} refreshControl={<RefreshControl refreshing={requests.isFetching} onRefresh={refresh} tintColor={colors.primary} />} ListHeaderComponent={<View><Text style={[styles.headerTitle, { color: colors.foreground }]}>Assigned Pickups</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Accept the assigned pickup, obtain the customer signature, complete pickup, then create the batch waybills.</Text></View>} ListEmptyComponent={<View style={styles.empty}><Text style={{ color: requests.isError ? '#DC2626' : colors.muted }}>{requests.isError ? 'Unable to load pickups. Please sign out and sign in again, then refresh.' : 'No assigned pickup requests.'}</Text></View>} />
      <Modal visible={!!signingPickup} transparent animationType="slide" onRequestClose={() => setSigningPickup(null)}>
        <View style={styles.signatureBackdrop}>
          <View style={[styles.signatureCard, { backgroundColor: colors.surface }]}>
            <View style={styles.row}><Text style={[styles.modalTitle, { color: colors.foreground }]}>Customer Signature</Text><TouchableOpacity onPress={() => setSigningPickup(null)}><Text style={{ color: colors.primary }}>Close</Text></TouchableOpacity></View>
            <Text style={[styles.subtitle, { color: colors.muted }]}>Ask the customer to sign below. Pickup completion and batch waybill creation require this signature.</Text>
            <View style={styles.signatureBox}><SignatureScreen ref={signatureRef} onOK={complete} onEmpty={() => Alert.alert('Signature required', 'Please ask the customer to sign before completing pickup.')} autoClear={false} webStyle={'.m-signature-pad--footer {display:none; margin:0;} .m-signature-pad {box-shadow:none; border:0;}'} /></View>
            <View style={styles.row}><TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.border }]} onPress={takePhoto}><Text style={{ color: colors.foreground }}>{pickupImageBase64 ? 'Photo attached' : 'Add pickup photo (optional)'}</Text></TouchableOpacity><TouchableOpacity style={[styles.actionButton, { backgroundColor: '#16A34A', flex: 1 }]} onPress={() => signatureRef.current?.readSignature()} disabled={updateMutation.isPending}>{updateMutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Complete Pickup</Text>}</TouchableOpacity></View>
            {pickupImageBase64 && <Image source={{ uri: `data:image/jpeg;base64,${pickupImageBase64}` }} style={styles.preview} />}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

export default function PickupScreen() {
  const { user } = useAuthContext();
  return user?.is_customer ? <CustomerPickupForm /> : <CourierPickupQueue />;
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, gap: 10 },
  headerTitle: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  chips: { gap: 8, paddingBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderRadius: 18 },
  balanceHint: { fontSize: 12, lineHeight: 18, marginBottom: 8 },
  paymentHint: { fontSize: 12, lineHeight: 18 },
  formCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 22 },
  field: { marginBottom: 12 },
  label: { fontSize: 12, marginBottom: 6 },
  input: { minHeight: 42, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, fontSize: 14 },
  dropdown: { minHeight: 44, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginTop: 10, marginBottom: 10 },
  itemCard: { borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 10 },
  itemTitle: { fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  addItem: { minHeight: 42, borderWidth: 1, borderStyle: 'dashed', borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  submit: { minHeight: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#fff', fontWeight: '700', textAlign: 'center' },
  requestCard: { borderWidth: 1, borderRadius: 12, padding: 13, gap: 7 },
  requestTitle: { fontWeight: '700' },
  state: { fontSize: 12, fontWeight: '700' },
  requestText: { fontSize: 13, lineHeight: 19 },
  errorText: { fontSize: 12, lineHeight: 17, marginTop: 6 },
  actionButton: { minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  secondaryButton: { minHeight: 44, borderWidth: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, flex: 1 },
  empty: { alignItems: 'center', padding: 30 },
  emptyText: { paddingVertical: 20, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { maxHeight: '75%', borderRadius: 16, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10 },
  optionList: { marginTop: 4 },
  option: { minHeight: 48, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  signatureBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  signatureCard: { borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, minHeight: 430 },
  signatureBox: { height: 230, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff', marginBottom: 12 },
  preview: { width: 100, height: 70, marginTop: 12, borderRadius: 8 },
  priceCard: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 10, gap: 4 },
  lockedProvider: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 10 },
  lockedHint: { fontSize: 11, lineHeight: 16 },
  dateHint: { fontSize: 11, marginTop: -8, marginBottom: 10 },
  codRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 },
  codCopy: { flex: 1 },
});
