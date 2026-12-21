import { useState } from 'react';
import { FlatList, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useColors } from '@/hooks/use-colors';

type Option = { id: number; name: string };

export function Dropdown({ label, value, options, onChange, placeholder, disabled = false }: { label: string; value?: number; options: Option[]; onChange: (id: number) => void; placeholder: string; disabled?: boolean }) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.id === value);
  return <View style={{ marginBottom: 12 }}>
    <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>{label}</Text>
    <TouchableOpacity disabled={disabled} onPress={() => setOpen(true)} style={{ minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background, opacity: disabled ? 0.55 : 1 }} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={{ color: selected ? colors.foreground : colors.muted, flex: 1 }}>{selected?.name ?? placeholder}</Text><Text style={{ color: colors.primary, fontSize: 18 }}>⌄</Text>
    </TouchableOpacity>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }} onPress={() => setOpen(false)}>
        <Pressable style={{ maxHeight: '75%', borderRadius: 16, padding: 16, backgroundColor: colors.surface }} onPress={(event) => event.stopPropagation()}>
          <Text style={{ color: colors.foreground, fontSize: 18, fontWeight: '800', marginBottom: 10 }}>{label}</Text>
          <FlatList data={options} keyExtractor={(item) => String(item.id)} ListEmptyComponent={<Text style={{ color: colors.muted, paddingVertical: 20, textAlign: 'center' }}>No options available.</Text>} renderItem={({ item }) => <TouchableOpacity style={{ minHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }} onPress={() => { onChange(item.id); setOpen(false); }}><Text style={{ color: colors.foreground, fontSize: 15 }}>{item.name}</Text>{item.id === value && <Text style={{ color: colors.primary, fontWeight: '800' }}>✓</Text>}</TouchableOpacity>} />
        </Pressable>
      </Pressable>
    </Modal>
  </View>;
}
