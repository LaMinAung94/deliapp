import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
  TextInput,
  Image,
  Platform,
  KeyboardAvoidingView,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import SignatureScreen from 'react-native-signature-canvas';
import { StateBadge } from '@/components/ui/state-badge';
import { apiGetDelivery, apiUpdateDelivery, apiListDeliveryMessages, apiSendDeliveryMessage } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import type { DeliveryState } from '@/shared/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const NEXT_STATES: Record<string, { label: string; state: DeliveryState; color?: string }[]> = {
  assigned: [{ label: 'Accept Job', state: 'accepted' }],
  accepted: [{ label: 'Start Delivery', state: 'ongoing' }],
  ongoing:  [{ label: 'Mark Arrived', state: 'arrived' }],
  arrived:  [
    { label: 'Complete Delivery', state: 'completed' },
    { label: 'Reject Delivery', state: 'rejected', color: '#DC2626' },
    { label: 'Cancel Delivery', state: 'cancelled', color: '#6B7280' },
  ],
};

interface DetailRowProps {
  label: string;
  value?: string | number | null;
  colors: ReturnType<typeof useColors>;
  last?: boolean;
  valueColor?: string;
}

function DetailRow({ label, value, colors, last, valueColor }: DetailRowProps) {
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.detailRow, width < 360 && styles.detailRowCompact, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <Text style={[styles.detailLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.detailValue, width < 360 && styles.detailValueCompact, { color: valueColor ?? colors.foreground }]}>
        {value != null && value !== '' ? String(value) : '—'}
      </Text>
    </View>
  );
}

export default function DeliveryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const queryClient = useQueryClient();
  const signatureRef = useRef<any>(null);

  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [collectedAmount, setCollectedAmount] = useState('');
  const [podImageUri, setPodImageUri] = useState<string | null>(null);
  const [podImageBase64, setPodImageBase64] = useState<string | null>(null);
  const [signatureBase64, setSignatureBase64] = useState<string | null>(null);
  
  // 💡 ScrollView ကြီး တစ်ခုလုံးကို ငြိမ်သက်သွားစေရန် သုံးမည့် မရှိမဖြစ် state
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');

  const { data: delivery, isLoading, error } = useQuery({
    queryKey: ['delivery', id],
    queryFn: () => apiGetDelivery(Number(id)),
    enabled: !!id,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['delivery-messages', id],
    queryFn: () => apiListDeliveryMessages(Number(id)),
    enabled: !!id,
  });

  const sendMessageMutation = useMutation({
    mutationFn: (body: string) => apiSendDeliveryMessage(Number(id), body),
    onSuccess: () => {
      setMessageDraft('');
      queryClient.invalidateQueries({ queryKey: ['delivery-messages', id] });
    },
    onError: () => Alert.alert('Message failed', 'Unable to send message. Please try again.'),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Parameters<typeof apiUpdateDelivery>[1]) =>
      apiUpdateDelivery(Number(id), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', id] });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    },
    onError: (err: unknown) => {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      const axiosErr = err as { response?: { data?: { error?: any; message?: any } }; message?: string };
      const errorData = axiosErr?.response?.data;
      let msg = 'Failed to update delivery';

      if (errorData) {
        if (typeof errorData === 'object') {
          const rawMsg = errorData.message || errorData.error;
          msg = typeof rawMsg === 'object' && rawMsg !== null
            ? (rawMsg as any).message || JSON.stringify(rawMsg)
            : rawMsg || msg;
        } else if (typeof errorData === 'string') {
          msg = errorData;
        }
      } else if (axiosErr.message) {
        msg = axiosErr.message;
      }
      Alert.alert('Update Failed', String(msg));
    },
  });

  const executeDeliveryCompletion = async (validatedSignature: string) => {
    if (!podImageBase64) {
      Alert.alert('ဓာတ်ပုံလိုအပ်ပါသည်', 'ကျေးဇူးပြု၍ Proof of Delivery (Photo) ဓာတ်ပုံကို အရင်ရိုက်ကူးပေးပါ။');
      return;
    }
    if (!recipientName.trim() || !recipientPhone.trim()) {
      Alert.alert('အချက်အလက်လိုအပ်ပါသည်', 'လက်ခံသူအမည်နှင့် ဖုန်းနံပါတ်ကို ဖြည့်စွက်ပေးရန် လိုအပ်ပါသည်။');
      return;
    }

    try {
      setIsGettingLocation(true);
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('GPS တည်နေရာ လိုအပ်ပါသည်', 'တည်နေရာပြခွင့် မပေးထားပါက လုပ်ငန်းစဉ်ကို ပြီးဆုံး၍မရပါ။');
        setIsGettingLocation(false);
        return;
      }

      let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const toCollect = Number(delivery?.to_collected_amount || 0);
      const collected = collectedAmount ? Number(collectedAmount) : toCollect;

      updateMutation.mutate({
        state: 'completed',
        recipient_name: recipientName.trim(),
        recipient_phone: recipientPhone.trim(),
        collected_amount: collected,
        difference_reason: toCollect !== collected ? 'Amount discrepancy adjusted from mobile app' : undefined,
        pod_image: podImageBase64,
        recipient_signature: validatedSignature,
        completed_lat: location.coords.latitude,
        completed_lng: location.coords.longitude,
      });
    } catch (locErr) {
      Alert.alert('GPS Error', 'လက်ရှိ တည်နေရာ (GPS Location) ကို ဖတ်ယူ၍ မရနိုင်ပါ။');
    } finally {
      setIsGettingLocation(false);
    }
  };

  const updateTerminalWithLocation = async (newState: 'rejected' | 'cancelled') => {
    setIsGettingLocation(true);
    const payload: { state: 'rejected' | 'cancelled'; status_lat?: number; status_lng?: number } = { state: newState };
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status === 'granted') {
        const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        payload.status_lat = location.coords.latitude;
        payload.status_lng = location.coords.longitude;
      }
    } catch {
      // Outcome changes remain possible if optional GPS capture fails.
    } finally {
      setIsGettingLocation(false);
    }
    updateMutation.mutate(payload);
  };

  const handleStateChange = (newState: DeliveryState) => {
    if (newState === 'completed') {
      if (!podImageBase64) {
        Alert.alert('ဓာတ်ပုံလိုအပ်ပါသည်', 'ကျေးဇူးပြု၍ Proof of Delivery (Photo) ဓာတ်ပုံကို အရင်ရိုက်ကူးပေးပါ။');
        return;
      }
      if (!recipientName.trim() || !recipientPhone.trim()) {
        Alert.alert('အချက်အလက်လိုအပ်ပါသည်', 'လက်ခံသူအမည်နှင့် ဖုန်းနံပါတ်ကို ဖြည့်စွက်ပေးရန် လိုအပ်ပါသည်။');
        return;
      }

      Alert.alert(
        'Complete Delivery',
        'Please confirm delivery completion with recipient details.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', onPress: () => signatureRef.current?.readSignature() },
        ]
      );
    } else if (newState === 'rejected' || newState === 'cancelled') {
      const actionTitle = newState === 'rejected' ? 'Reject Delivery' : 'Cancel Delivery';
      const actionMsg = newState === 'rejected' 
        ? 'ဤပို့ဆောင်မှုကို ငြင်းပယ်ရန် (Reject) သေချာပါသလား?' 
        : 'ဤပို့ဆောင်မှုကို မယူဖြစ်တော့ခြင်း (Cancel) အဖြစ် ပြောင်းလဲရန် သေချာပါသလား?';

      Alert.alert(
        actionTitle,
        actionMsg,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', style: 'destructive', onPress: () => updateTerminalWithLocation(newState) },
        ]
      );
    } else {
      updateMutation.mutate({ state: newState });
    }
  };

  const pickImage = async () => {
    try {
      const cameraPermission = await ImagePicker.getCameraPermissionsAsync();
      let isGranted = cameraPermission.granted;
      if (!isGranted) {
        const requestPermission = await ImagePicker.requestCameraPermissionsAsync();
        isGranted = requestPermission.granted;
      }
      if (!isGranted) {
        Alert.alert('ကင်မရာ အသုံးပြုခွင့်မရှိပါ', 'Proof of Delivery ဓာတ်ပုံရိုက်ကူးရန် ကင်မရာဖွင့်ခွင့်ပေးရန် လိုအပ်ပါသည်။');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6, base64: true });
      if (!result.canceled && result.assets[0]) {
        setPodImageUri(result.assets[0].uri);
        setPodImageBase64(result.assets[0].base64 ?? null);
      }
    } catch (camErr) {
      Alert.alert('Camera Error', 'ကင်မရာ စနစ်ကို စတင်၍ မရနိုင်ပါ။');
    }
  };

  const handleOK = (signature: string) => {
    const cleanedBase64 = signature.replace('data:image/png;base64,', '');
    setSignatureBase64(cleanedBase64);
    executeDeliveryCompletion(cleanedBase64);
  };

  const handleEmpty = () => {
    Alert.alert('လက်မှတ်လိုအပ်ပါသည်', 'ကျေးဇူးပြု၍ လက်ခံသူ၏ ဒစ်ဂျစ်တယ်လက်မှတ်ကို အရင်ထိုးပေးပါ။');
  };

  if (isLoading) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error || !delivery) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>Failed to load delivery</Text>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backButton, { borderColor: colors.border }]}>
          <Text style={{ color: colors.primary }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const nextActions = NEXT_STATES[delivery.state] ?? [];
  const isTerminal = ['completed', 'damaged', 'lost', 'rejected', 'cancelled'].includes(delivery.state);
  const isPendingState = updateMutation.isPending || isGettingLocation;

  return (
    <View style={[styles.flex, styles.rootContainer, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        {/* Navigation Bar */}
        <View style={[styles.navBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={[styles.backBtnText, { color: colors.primary }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.navTitle, { color: colors.foreground }]} numberOfLines={1} ellipsizeMode="middle">{delivery.name}</Text>
          <View style={styles.navRight} />
        </View>

        {/* Scrollable Contents Area */}
        <ScrollView 
          style={styles.flex}
          scrollEnabled={scrollEnabled} // 💡 ခြစ်နေစဉ် ဤနေရာကနေ scroll ကို လုံးဝဖြတ်ပိတ်ပါသည်
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 128 }]}
        >
          <View style={[styles.contentColumn, width >= 700 && styles.contentColumnTablet]}>
          {/* Status Header */}
          <View style={[styles.statusHeader, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                          <Text style={[styles.deliveryNo, { color: colors.primary }]}>{delivery.name}</Text>
              {delivery.company_id && <Text style={[styles.waybillRef, { color: colors.muted }]}>Company: {delivery.company_id.name}</Text>}
              <StateBadge state={delivery.state} />

            {delivery.waybill_id && (
              <Text style={[styles.waybillRef, { color: colors.muted }]}>
                Waybill: {delivery.waybill_id.name}
              </Text>
            )}
          </View>

          {/* Delivery Details Card */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>DELIVERY INFORMATION</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <DetailRow label="Receiver" value={delivery.receiver_id?.name} colors={colors} />
              <DetailRow label="Destination" value={delivery.receiver_city_id?.name} colors={colors} />
              <DetailRow label="Sender" value={delivery.sender_id?.name} colors={colors} />
              <DetailRow label="Origin" value={delivery.sender_city_id?.name} colors={colors} />
              <DetailRow label="Service Type" value={delivery.service_type_id?.name} colors={colors} />
              <DetailRow label="Priority" value={delivery.priority} colors={colors} />
              <DetailRow label="Delivery Man" value={delivery.delivery_man_id?.name} colors={colors} last />
            </View>
          </View>

          {/* Financials Card */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>COLLECTION</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <DetailRow
                label="Amount to Collect"
                value={delivery.to_collected_amount?.toLocaleString()}
                colors={colors}
                valueColor={delivery.to_collected_amount > 0 ? '#F97316' : undefined}
              />
              <DetailRow label="Collected Amount" value={delivery.collected_amount?.toLocaleString()} colors={colors} last />
            </View>
          </View>

          {/* Operator and Courier Messages */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>OPERATOR MESSAGES</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {messages.length === 0 ? <Text style={[styles.emptyMessage, { color: colors.muted }]}>No messages yet.</Text> : messages.map((message) => (
                <View key={message.id} style={[styles.messageRow, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.messageSender, { color: colors.foreground }]}>{message.sender_id?.name ?? 'User'}</Text>
                  <Text style={[styles.messageBody, { color: colors.muted }]}>{message.body}</Text>
                  <Text style={[styles.messageDate, { color: colors.muted }]}>{message.sent_at ? new Date(message.sent_at).toLocaleString() : ''}</Text>
                </View>
              ))}
              <View style={styles.messageComposer}>
                <TextInput style={[styles.input, styles.messageInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]} placeholder="Write to operator..." placeholderTextColor={colors.muted} value={messageDraft} onChangeText={setMessageDraft} multiline />
                <TouchableOpacity style={[styles.sendButton, { backgroundColor: colors.primary }]} disabled={!messageDraft.trim() || sendMessageMutation.isPending} onPress={() => sendMessageMutation.mutate(messageDraft.trim())}><Text style={styles.sendButtonText}>{sendMessageMutation.isPending ? '...' : 'Send'}</Text></TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Completion Form Component */}
          {delivery.state === 'arrived' && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.muted }]}>COMPLETION DETAILS</Text>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                
                {/* Proof of Delivery Photo */}
                <View style={styles.inputRow}>
                  <Text style={[styles.inputLabel, { color: colors.muted }]}>Proof of Delivery (Photo) *</Text>
                  <TouchableOpacity
                    style={[styles.photoButton, { borderColor: colors.border, backgroundColor: colors.background }]}
                    onPress={pickImage}
                  >
                    {podImageUri ? (
                      <Image source={{ uri: podImageUri }} style={styles.podPreview} />
                    ) : (
                      <Text style={[styles.photoButtonText, { color: colors.primary }]}>📸 Take POD Photo</Text>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={[styles.inputRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                  <Text style={[styles.inputLabel, { color: colors.muted }]}>Recipient Name *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="Enter recipient name"
                    placeholderTextColor={colors.muted}
                    value={recipientName}
                    onChangeText={setRecipientName}
                  />
                </View>
                
                <View style={[styles.inputRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                  <Text style={[styles.inputLabel, { color: colors.muted }]}>Recipient Phone *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="Enter phone number"
                    placeholderTextColor={colors.muted}
                    value={recipientPhone}
                    onChangeText={setRecipientPhone}
                    keyboardType="phone-pad"
                  />
                </View>
                
                {delivery.to_collected_amount > 0 && (
                  <View style={[styles.inputRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.muted }]}>Collected Amount (Ks)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                      placeholder={String(delivery.to_collected_amount)}
                      placeholderTextColor={colors.muted}
                      value={collectedAmount}
                      onChangeText={setCollectedAmount}
                      keyboardType="numeric"
                    />
                  </View>
                )}

                {/* Digital Signature Pad Input Component */}
                <View style={[styles.inputRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                  <Text style={[styles.inputLabel, { color: colors.muted, marginBottom: 8 }]}>
                    Recipient Signature (လက်ခံသူလက်မှတ်) *
                  </Text>
                  
                  {/* 💡 View Touch interceptor ဖြင့် scroll လုံးဝမဖြစ်စေရန် ရစ်ပတ်ထိန်းချုပ်ထားခြင်း */}
                  <View 
                    style={styles.signatureContainer}
                    onTouchStart={() => setScrollEnabled(false)} // 💡 လက်စထိလိုက်တာနဲ့ scroll ချက်ချင်းရပ်ပစ်ခြင်း
                    onTouchEnd={() => setScrollEnabled(true)}     // 💡 လက်လွှတ်လိုက်မှ scroll ပြန်ဖွင့်ပေးခြင်း
                    onTouchCancel={() => setScrollEnabled(true)}
                  >
                    <SignatureScreen
                      ref={signatureRef}
                      onOK={handleOK}
                      onEmpty={handleEmpty}
                      autoClear={false}
                      onBegin={() => setScrollEnabled(false)}
                      onEnd={() => setScrollEnabled(true)}
                      descriptionText="Sign Above"
                      webStyle={`
                        .m-signature-pad--footer { display: none; margin: 0px; }
                        body,html { width: 100%; height: 100%; background-color: transparent; }
                        .m-signature-pad { box-shadow: none; border: none; }
                      `}
                    />
                  </View>
                </View>

              </View>
            </View>
          )}

          {/* Action Buttons Footer */}
          {!isTerminal && nextActions.length > 0 && (
            <View style={styles.actionsSection}>
              {nextActions.map((action) => (
                <TouchableOpacity
                  key={action.state}
                  style={[
                    styles.actionButton, 
                    { backgroundColor: action.color || colors.primary }, 
                    isPendingState && styles.buttonDisabled
                  ]}
                  onPress={() => handleStateChange(action.state)}
                  disabled={isPendingState}
                  activeOpacity={0.85}
                >
                  {isPendingState ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator color="#fff" size="small" />
                      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>လုပ်ဆောင်နေပါသည်...</Text>
                    </View>
                  ) : (
                    <Text style={styles.actionButtonText}>{action.label}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Terminal View */}
          {isTerminal && (
            <View style={styles.actionsSection}>
              <View style={[styles.terminalBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.terminalText, { color: colors.muted }]}>
                  This delivery is {delivery.state}. No further actions available.
                </Text>
              </View>
            </View>
          )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rootContainer: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center', padding: 32 },
  errorText: { fontSize: 16, marginBottom: 16 },
  backButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, borderWidth: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  backBtn: { paddingRight: 12 },
  backBtnText: { fontSize: 15, fontWeight: '600' },
  navTitle: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  navRight: { width: 60 },
  scrollContent: { flexGrow: 1, paddingTop: 4, paddingHorizontal: 4 },
  contentColumn: { width: '100%' },
  contentColumnTablet: { maxWidth: 980, alignSelf: 'center' },
  statusHeader: { margin: 16, borderRadius: 12, borderWidth: 1, padding: 16, alignItems: 'flex-start', gap: 8 },
  deliveryNo: { fontSize: 20, fontWeight: '800' },
  waybillRef: { fontSize: 13 },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: 8 },
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  detailLabel: { fontSize: 14, flex: 1, flexShrink: 1 },
  detailValue: { fontSize: 14, fontWeight: '500', flex: 1.5, flexShrink: 1, minWidth: 0, textAlign: 'right' },
  detailRowCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 4 },
  detailValueCompact: { textAlign: 'left' },
  inputRow: { paddingHorizontal: 16, paddingVertical: 12 },
  inputLabel: { fontSize: 13, marginBottom: 6 },
  input: { height: 42, borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  signatureContainer: {
    height: 180,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  photoButton: {
    height: 100,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoButtonText: { fontSize: 14, fontWeight: '600' },
  podPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  actionsSection: { paddingHorizontal: 16, marginTop: 16, marginBottom: 28, gap: 10 },
  actionButton: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.7 },
  actionButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  terminalBadge: { borderRadius: 12, borderWidth: 1, padding: 16, alignItems: 'center' },
  terminalText: { fontSize: 14, textAlign: 'center' },
  emptyMessage: { padding: 14, fontSize: 13 },
  messageRow: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, gap: 3 },
  messageSender: { fontSize: 13, fontWeight: '700' },
  messageBody: { fontSize: 14, lineHeight: 19 },
  messageDate: { fontSize: 10 },
  messageComposer: { padding: 12, gap: 8 },
  messageInput: { minHeight: 44, maxHeight: 100, paddingTop: 10, paddingBottom: 10 },
  sendButton: { alignSelf: 'flex-end', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  sendButtonText: { color: '#fff', fontWeight: '700' },
});