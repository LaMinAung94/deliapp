import React, { useState } from 'react';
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
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from '@/components/screen-container';
import { StateBadge } from '@/components/ui/state-badge';
import { apiGetDelivery, apiUpdateDelivery } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import type { DeliveryState } from '@/shared/types';

const NEXT_STATES: Record<string, { label: string; state: DeliveryState }[]> = {
  assigned: [{ label: 'Accept Job', state: 'accepted' }],
  accepted: [{ label: 'Start Delivery', state: 'ongoing' }],
  ongoing:  [{ label: 'Mark Arrived', state: 'arrived' }],
  arrived:  [{ label: 'Complete Delivery', state: 'completed' }],
};

interface DetailRowProps {
  label: string;
  value?: string | number | null;
  colors: ReturnType<typeof useColors>;
  last?: boolean;
  valueColor?: string;
}

function DetailRow({ label, value, colors, last, valueColor }: DetailRowProps) {
  return (
    <View style={[styles.detailRow, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <Text style={[styles.detailLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: valueColor ?? colors.foreground }]} numberOfLines={2}>
        {value != null && value !== '' ? String(value) : '—'}
      </Text>
    </View>
  );
}

export default function DeliveryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const queryClient = useQueryClient();

  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [collectedAmount, setCollectedAmount] = useState('');
  const [podImageUri, setPodImageUri] = useState<string | null>(null);
  const [podImageBase64, setPodImageBase64] = useState<string | null>(null);

  const { data: delivery, isLoading, error } = useQuery({
    queryKey: ['delivery', id],
    queryFn: () => apiGetDelivery(Number(id)),
    enabled: !!id,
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
      const axiosErr = err as { response?: { data?: { error?: string } }; message?: string };
      Alert.alert('Update Failed', axiosErr?.response?.data?.error || axiosErr?.message || 'Failed to update delivery');
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    },
  });

  const handleStateChange = (newState: DeliveryState) => {
    const isCompleting = newState === 'completed';

    if (isCompleting) {
      Alert.alert(
        'Complete Delivery',
        'Please confirm delivery completion with recipient details.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            onPress: () => {
              updateMutation.mutate({
                state: newState,
                recipient_name: recipientName || undefined,
                recipient_phone: recipientPhone || undefined,
                collected_amount: collectedAmount ? Number(collectedAmount) : undefined,
                pod_image: podImageBase64 || undefined,
              });
            },
          },
        ]
      );
    } else {
      updateMutation.mutate({ state: newState });
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setPodImageUri(result.assets[0].uri);
      setPodImageBase64(result.assets[0].base64 ?? null);
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (error || !delivery) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <Text style={[styles.errorText, { color: colors.error }]}>Failed to load delivery</Text>
          <TouchableOpacity onPress={() => router.back()} style={[styles.backButton, { borderColor: colors.border }]}>
            <Text style={{ color: colors.primary }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const nextActions = NEXT_STATES[delivery.state] ?? [];
  const isTerminal = ['completed', 'damaged', 'lost', 'rejected'].includes(delivery.state);

  return (
    <ScreenContainer>
      <View style={[styles.navBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={[styles.backBtnText, { color: colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]}>{delivery.name}</Text>
        <View style={styles.navRight} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Status Header */}
        <View style={[styles.statusHeader, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.deliveryNo, { color: colors.primary }]}>{delivery.name}</Text>
          <StateBadge state={delivery.state} />
          {delivery.waybill_id && (
            <Text style={[styles.waybillRef, { color: colors.muted }]}>
              Waybill: {delivery.waybill_id.name}
            </Text>
          )}
        </View>

        {/* Delivery Info */}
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

        {/* Financials */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>COLLECTION</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <DetailRow
              label="Amount to Collect"
              value={delivery.to_collected_amount?.toLocaleString()}
              colors={colors}
              valueColor={delivery.to_collected_amount > 0 ? '#F97316' : undefined}
            />
            <DetailRow
              label="Collected Amount"
              value={delivery.collected_amount?.toLocaleString()}
              colors={colors}
              last
            />
          </View>
        </View>

        {/* Timestamps */}
        {(delivery.assigned_time || delivery.completed_time) && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>TIMELINE</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {delivery.assigned_time && (
                <DetailRow label="Assigned" value={delivery.assigned_time} colors={colors} />
              )}
              {delivery.completed_time && (
                <DetailRow label="Completed" value={delivery.completed_time} colors={colors} last />
              )}
            </View>
          </View>
        )}

        {/* Completion Form (only for arrived state) */}
        {delivery.state === 'arrived' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>COMPLETION DETAILS</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.inputRow}>
                <Text style={[styles.inputLabel, { color: colors.muted }]}>Recipient Name</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                  placeholder="Enter recipient name"
                  placeholderTextColor={colors.muted}
                  value={recipientName}
                  onChangeText={setRecipientName}
                />
              </View>
              <View style={[styles.inputRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <Text style={[styles.inputLabel, { color: colors.muted }]}>Recipient Phone</Text>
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
                  <Text style={[styles.inputLabel, { color: colors.muted }]}>Collected Amount</Text>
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
              <View style={[styles.inputRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <Text style={[styles.inputLabel, { color: colors.muted }]}>Proof of Delivery</Text>
                <TouchableOpacity
                  style={[styles.photoButton, { borderColor: colors.border, backgroundColor: colors.background }]}
                  onPress={pickImage}
                >
                  {podImageUri ? (
                    <Image source={{ uri: podImageUri }} style={styles.podPreview} />
                  ) : (
                    <Text style={[styles.photoButtonText, { color: colors.primary }]}>Take Photo</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        {!isTerminal && nextActions.length > 0 && (
          <View style={styles.actionsSection}>
            {nextActions.map((action) => (
              <TouchableOpacity
                key={action.state}
                style={[styles.actionButton, { backgroundColor: colors.primary }, updateMutation.isPending && styles.buttonDisabled]}
                onPress={() => handleStateChange(action.state)}
                disabled={updateMutation.isPending}
                activeOpacity={0.85}
              >
                {updateMutation.isPending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.actionButtonText}>{action.label}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {isTerminal && (
          <View style={styles.actionsSection}>
            <View style={[styles.terminalBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.terminalText, { color: colors.muted }]}>
                This delivery is {delivery.state}. No further actions available.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorText: { fontSize: 16, marginBottom: 16 },
  backButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, borderWidth: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { paddingRight: 12 },
  backBtnText: { fontSize: 15, fontWeight: '600' },
  navTitle: { flex: 1, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  navRight: { width: 60 },
  scrollContent: { paddingBottom: 40 },
  statusHeader: { margin: 16, borderRadius: 12, borderWidth: 1, padding: 16, alignItems: 'flex-start', gap: 8 },
  deliveryNo: { fontSize: 20, fontWeight: '800' },
  waybillRef: { fontSize: 13 },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: 8 },
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  detailLabel: { fontSize: 14, flex: 1 },
  detailValue: { fontSize: 14, fontWeight: '500', flex: 1.5, textAlign: 'right' },
  inputRow: { paddingHorizontal: 16, paddingVertical: 12 },
  inputLabel: { fontSize: 13, marginBottom: 6 },
  input: { height: 42, borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  photoButton: {
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoButtonText: { fontSize: 14, fontWeight: '600' },
  podPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  actionsSection: { paddingHorizontal: 16, marginBottom: 16, gap: 10 },
  actionButton: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.7 },
  actionButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  terminalBadge: { borderRadius: 12, borderWidth: 1, padding: 16, alignItems: 'center' },
  terminalText: { fontSize: 14, textAlign: 'center' },
});
