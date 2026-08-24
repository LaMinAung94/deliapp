import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Redirect, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from '@/components/screen-container';
import { apiScanToAssign } from '@/lib/api-client';
import { useColors } from '@/hooks/use-colors';
import type { ScanAssignResult } from '@/shared/types';
import { useAuthContext } from '@/lib/auth-context';

export default function ScannerScreen() {
  const colors = useColors();
  const { user } = useAuthContext();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<ScanAssignResult | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setIsCameraActive(true);
      return () => {
        setIsCameraActive(false);
        setScanned(false);
      };
    }, [])
  );

  if (user?.is_customer) return <Redirect href="/(tabs)" />;

  const handleBarcodeScanned = async ({ data }: { type: string; data: string }) => {
    if (scanned || isProcessing) return;
    setScanned(true);
    setIsProcessing(true);

    if (Platform.OS !== 'web') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      // 💡 QR စာသားထဲက 'Ref: ' ကို ဖယ်ထုတ်ပြီး ညှိယူခြင်း
      let cleanedWaybillName = data.trim();
      if (cleanedWaybillName.startsWith('Ref:')) {
        cleanedWaybillName = cleanedWaybillName.replace('Ref:', '').trim();
      }

      // ⚠️ data.trim() အစား သန့်စင်ပြီးသား cleanedWaybillName ကို ပို့ပေးရပါမယ်
      const res = await apiScanToAssign(cleanedWaybillName);
      
      let successMsg = 'Deli Job Assign လုပ်ငန်း အောင်မြင်ပါသည်။';
      if (res && res.message) {
        successMsg = typeof res.message === 'object'
          ? (res.message as any).message || JSON.stringify(res.message)
          : res.message;
      }

      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setLastResult(res.data);
      
      Alert.alert(
        'Delivery Assigned!',
        `${successMsg}\n\nWaybill: ${res.data.waybill_no}\nDelivery: ${res.data.delivery_no}\nStatus: ${res.data.state}`,
        [{ text: 'Scan Another', onPress: () => { setScanned(false); setLastResult(null); } }]
      );

    } catch (err: unknown) {
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }

      const axiosErr = err as { response?: { data?: { error?: any; message?: any } }; message?: string };
      const errorData = axiosErr?.response?.data;
      let msg = 'Failed to process QR code.';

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

      Alert.alert(
        'Scan Failed', 
        String(msg), 
        [{ text: 'Retry', onPress: () => setScanned(false) }]
      );
    } finally {
      setIsProcessing(false);
    }
  };

  if (!permission) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!permission.granted) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <Text style={[styles.permissionTitle, { color: colors.foreground }]}>Camera Access Required</Text>
          <Text style={[styles.permissionText, { color: colors.muted }]}>
            Camera permission is needed to scan QR codes on waybills.
          </Text>
          <TouchableOpacity
            style={[styles.permissionButton, { backgroundColor: colors.primary }]}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <View style={styles.container}>
      {isCameraActive && (
        <CameraView
          style={StyleSheet.absoluteFillObject}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr', 'code128', 'ean13', 'ean8'] }}
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        />
      )}

      <View style={styles.overlay}>
        <View style={[styles.topBar, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          <Text style={styles.topBarTitle}>QR Scanner</Text>
          <Text style={styles.topBarSub}>Scan waybill QR code to assign delivery</Text>
        </View>

        <View style={styles.scanArea}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <Text style={styles.scanHint}>
            {isProcessing ? 'Processing...' : scanned ? 'Scanned!' : 'Align QR code within the frame'}
          </Text>
        </View>

        <View style={[styles.bottomBar, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          {isProcessing && <ActivityIndicator size="large" color="#fff" style={styles.processingIndicator} />}

          {lastResult && (
            <View style={styles.resultCard}>
              <Text style={styles.resultTitle}>Last Scan Result</Text>
              <Text style={styles.resultText}>Waybill: {lastResult.waybill_no}</Text>
              <Text style={styles.resultText}>Delivery: {lastResult.delivery_no}</Text>
              <Text style={styles.resultText}>Status: {lastResult.state}</Text>
            </View>
          )}

          {scanned && !isProcessing && (
            <TouchableOpacity
              style={styles.rescanButton}
              onPress={() => { setScanned(false); setLastResult(null); }}
            >
              <Text style={styles.rescanText}>Scan Again</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const CORNER_SIZE = 24;
const CORNER_THICKNESS = 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  overlay: { flex: 1 },
  topBar: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, alignItems: 'center' },
  topBarTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  topBarSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4, textAlign: 'center' },
  scanArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scanFrame: { width: 240, height: 240, position: 'relative' },
  corner: { position: 'absolute', width: CORNER_SIZE, height: CORNER_SIZE, borderColor: '#fff' },
  cornerTL: { top: 0, left: 0, borderTopWidth: CORNER_THICKNESS, borderLeftWidth: CORNER_THICKNESS },
  cornerTR: { top: 0, right: 0, borderTopWidth: CORNER_THICKNESS, borderRightWidth: CORNER_THICKNESS },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: CORNER_THICKNESS, borderLeftWidth: CORNER_THICKNESS },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: CORNER_THICKNESS, borderRightWidth: CORNER_THICKNESS },
  scanHint: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 20, textAlign: 'center' },
  bottomBar: { paddingTop: 20, paddingBottom: 60, paddingHorizontal: 20, alignItems: 'center', gap: 16 },
  processingIndicator: { marginVertical: 8 },
  resultCard: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 16, width: '100%', gap: 4 },
  resultTitle: { color: '#fff', fontWeight: '700', fontSize: 15, marginBottom: 4 },
  resultText: { color: 'rgba(255,255,255,0.85)', fontSize: 14 },
  rescanButton: { backgroundColor: '#1A56DB', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 12 },
  rescanText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  permissionTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  permissionText: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  permissionButton: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12 },
  permissionButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
