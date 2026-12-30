import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/screen-container';
import { useColors } from '@/hooks/use-colors';
import { apiCreateProviderStaff, apiProviderStaff, apiUpdateProviderStaff } from '@/lib/api-client';

export default function ProviderStaffScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'courier' | 'staff'>('courier');
  const { data: staff = [], isLoading, refetch } = useQuery({ queryKey: ['provider-staff'], queryFn: apiProviderStaff });
  const createMutation = useMutation({
    mutationFn: apiCreateProviderStaff,
    onSuccess: () => { setName(''); setLogin(''); setPassword(''); queryClient.invalidateQueries({ queryKey: ['provider-staff'] }); Alert.alert('Created', 'The provider staff account is ready.'); },
    onError: (error: Error) => Alert.alert('Could not create staff', error.message),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) => apiUpdateProviderStaff(id, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['provider-staff'] }),
    onError: (error: Error) => Alert.alert('Could not update staff', error.message),
  });
  const create = () => {
    if (!name.trim() || !login.trim() || password.length < 8) { Alert.alert('Required', 'Enter name, login, and a password of at least 8 characters.'); return; }
    createMutation.mutate({ name: name.trim(), login: login.trim(), password, role });
  };
  return <ScreenContainer><ScrollView refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => { void refetch(); }} />} contentContainerStyle={styles.content}>
    <Text style={[styles.title, { color: colors.foreground }]}>Provider Workforce</Text>
    <Text style={[styles.muted, { color: colors.muted }]}>Add couriers and backoffice staff. They belong to this provider and operate under the main company.</Text>
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.foreground }]}>Add staff member</Text>
      <TextInput placeholder="Full name" placeholderTextColor={colors.muted} value={name} onChangeText={setName} style={[styles.input, { color: colors.foreground, borderColor: colors.border }]} />
      <TextInput placeholder="Login / email" placeholderTextColor={colors.muted} autoCapitalize="none" value={login} onChangeText={setLogin} style={[styles.input, { color: colors.foreground, borderColor: colors.border }]} />
      <TextInput placeholder="Temporary password" placeholderTextColor={colors.muted} secureTextEntry value={password} onChangeText={setPassword} style={[styles.input, { color: colors.foreground, borderColor: colors.border }]} />
      <View style={styles.roleRow}><Pressable onPress={() => setRole('courier')} style={[styles.roleButton, { borderColor: role === 'courier' ? colors.primary : colors.border, backgroundColor: role === 'courier' ? colors.primary : colors.background }]}><Text style={{ color: role === 'courier' ? '#fff' : colors.foreground, fontWeight: '700' }}>Courier</Text></Pressable><Pressable onPress={() => setRole('staff')} style={[styles.roleButton, { borderColor: role === 'staff' ? colors.primary : colors.border, backgroundColor: role === 'staff' ? colors.primary : colors.background }]}><Text style={{ color: role === 'staff' ? '#fff' : colors.foreground, fontWeight: '700' }}>Backoffice staff</Text></Pressable></View>
      <Pressable onPress={create} disabled={createMutation.isPending} style={({ pressed }) => [styles.primaryButton, { backgroundColor: colors.primary, opacity: pressed || createMutation.isPending ? 0.7 : 1 }]}><Text style={styles.primaryText}>{createMutation.isPending ? 'Creating…' : 'Create account'}</Text></Pressable>
    </View>
    <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Current provider staff ({staff.length})</Text>
    {staff.map((member) => <View key={member.id} style={[styles.staffRow, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={{ flex: 1 }}><Text style={[styles.memberName, { color: colors.foreground }]}>{member.name}</Text><Text style={[styles.muted, { color: colors.muted }]}>{member.login} · {member.role}</Text></View><Pressable onPress={() => statusMutation.mutate({ id: member.id, active: !member.active })} style={[styles.statusButton, { borderColor: member.active ? colors.success : colors.border }]}><Text style={{ color: member.active ? colors.success : colors.muted, fontWeight: '800' }}>{member.active ? 'Active' : 'Activate'}</Text></Pressable></View>)}
    {!staff.length && <Text style={[styles.empty, { color: colors.muted }]}>No provider staff accounts yet.</Text>}
  </ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({ content: { padding: 16, gap: 12, paddingBottom: 40 }, title: { fontSize: 25, fontWeight: '800' }, muted: { fontSize: 13, lineHeight: 19 }, card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 }, cardTitle: { fontSize: 17, fontWeight: '800' }, input: { height: 46, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 15 }, roleRow: { flexDirection: 'row', gap: 8 }, roleButton: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 12, alignItems: 'center' }, primaryButton: { borderRadius: 10, paddingVertical: 13, alignItems: 'center' }, primaryText: { color: '#fff', fontWeight: '800' }, sectionTitle: { fontSize: 18, fontWeight: '800', marginTop: 8 }, staffRow: { borderWidth: 1, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }, memberName: { fontSize: 16, fontWeight: '800' }, statusButton: { borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8 }, empty: { textAlign: 'center', paddingVertical: 20 } });
