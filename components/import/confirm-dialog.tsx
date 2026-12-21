import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useColors } from '@/hooks/use-colors';

export function ImportConfirmDialog({ visible, title, message, confirmLabel, destructive = false, onCancel, onConfirm }: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const colors = useColors();
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
    <Pressable style={styles.backdrop} onPress={onCancel}>
      <Pressable style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={(event) => event.stopPropagation()} accessibilityViewIsModal>
        <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.message, { color: colors.muted }]}>{message}</Text>
        <View style={styles.actions}>
          <TouchableOpacity accessibilityRole="button" onPress={onCancel} style={[styles.button, { borderColor: colors.border, borderWidth: 1 }]}><Text style={{ color: colors.foreground, fontWeight: '700' }}>Cancel</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={onConfirm} style={[styles.button, { backgroundColor: destructive ? colors.error : colors.primary }]}><Text style={{ color: '#fff', fontWeight: '700' }}>{confirmLabel}</Text></TouchableOpacity>
        </View>
      </Pressable>
    </Pressable>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 480, padding: 20, borderRadius: 16, borderWidth: 1 },
  title: { fontSize: 19, fontWeight: '700', marginBottom: 10 },
  message: { fontSize: 14, lineHeight: 21 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 22 },
  button: { minHeight: 46, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', borderRadius: 10 },
});
