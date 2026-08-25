import { useQuery } from '@tanstack/react-query';
import type { ComponentType } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { apiListCountries, apiListTownships, apiListWards, apiSearchReceivers } from '@/lib/api-client';
import type { ReceiverSearchResult } from '@/shared/types';
import { useColors } from '@/hooks/use-colors';
import { Dropdown } from './dropdown';

export type ReceiverItem = {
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
};

export function ReceiverEditor({ companyId, item, onChange, Field }: { companyId?: number; item: ReceiverItem; onChange: (patch: Partial<ReceiverItem>) => void; Field: ComponentType<{ label: string; value: string; onChangeText: (value: string) => void; placeholder: string; keyboardType?: 'default' | 'phone-pad' | 'numeric' }> }) {
  const colors = useColors();
  const searchQuery = useQuery({ queryKey: ['receivers', companyId, item.receiver_phone], queryFn: () => apiSearchReceivers(companyId!, item.receiver_phone.trim()), enabled: !!companyId && item.receiver_phone.trim().length >= 3 && !item.receiver_id });
  const countries = useQuery({ queryKey: ['address', 'countries'], queryFn: apiListCountries });
  const townships = useQuery({ queryKey: ['address', 'townships', companyId, item.receiver_city_id], queryFn: () => apiListTownships(companyId!, item.receiver_city_id!), enabled: !!companyId && !!item.receiver_city_id });
  const wards = useQuery({ queryKey: ['address', 'wards', item.receiver_township_id], queryFn: () => apiListWards(item.receiver_township_id!), enabled: !!item.receiver_township_id });
  const choose = (receiver: ReceiverSearchResult) => onChange({ receiver_id: receiver.id, receiver_name: receiver.name, receiver_phone: receiver.phone || receiver.mobile || receiver.mobile2 || '', receiver_mobile: receiver.mobile, receiver_mobile2: receiver.mobile2, receiver_identity_no: receiver.identity_no, receiver_address: receiver.street || '', receiver_street2: receiver.street2, receiver_country_id: receiver.country_id?.id, receiver_state_id: receiver.state_id?.id, receiver_township_id: receiver.l10n_mm_township_id?.id, receiver_ward_id: receiver.l10n_mm_ward_id?.id });
  const clearMatch = () => onChange({ receiver_id: undefined });
  return <View>
    <Field label="Receiver Mobile / Mobile2 / Phone *" value={item.receiver_phone} onChangeText={(value) => onChange({ receiver_phone: value, receiver_id: undefined })} placeholder="Search receiver phone" keyboardType="phone-pad" />
    {!!searchQuery.data?.length && <View style={[{ borderWidth: 1, borderColor: colors.border, borderRadius: 9, marginBottom: 10, backgroundColor: colors.background }]}>{searchQuery.data.map((receiver) => <TouchableOpacity key={receiver.id} style={{ padding: 10, borderBottomWidth: 1, borderBottomColor: colors.border }} onPress={() => choose(receiver)}><Text style={{ color: colors.foreground, fontWeight: '700' }}>{receiver.name}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{[receiver.mobile, receiver.mobile2, receiver.phone].filter(Boolean).join(' · ')}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{[receiver.street, receiver.street2, receiver.l10n_mm_township_id?.name].filter(Boolean).join(', ')}</Text></TouchableOpacity>)}</View>}
    {!!item.receiver_id && <TouchableOpacity onPress={clearMatch} style={{ marginBottom: 8 }}><Text style={{ color: colors.primary, fontSize: 12 }}>Matched receiver selected. Tap to enter a different receiver.</Text></TouchableOpacity>}
    <Field label="Receiver Name *" value={item.receiver_name} onChangeText={(value) => onChange({ receiver_name: value, receiver_id: undefined })} placeholder="Receiver name" />
    <Field label="Mobile 2" value={item.receiver_mobile2 ?? ''} onChangeText={(value) => onChange({ receiver_mobile2: value })} placeholder="Second mobile number" keyboardType="phone-pad" />
    <Field label="Receiver NRC / Identity No * when creating" value={item.receiver_identity_no ?? ''} onChangeText={(value) => onChange({ receiver_identity_no: value })} placeholder="NRC number" />
    <Field label="Receiver Address Line 1 *" value={item.receiver_address} onChangeText={(value) => onChange({ receiver_address: value })} placeholder="House / street address" />
    <Field label="Receiver Address Line 2 * when creating" value={item.receiver_street2 ?? ''} onChangeText={(value) => onChange({ receiver_street2: value })} placeholder="Additional address" />
    <Dropdown label="Country * when creating" value={item.receiver_country_id} options={(countries.data ?? []) as any} onChange={(id) => onChange({ receiver_country_id: id })} placeholder={countries.isLoading ? 'Loading active countries…' : 'Select active country'} disabled={countries.isLoading} />
    <Dropdown label="Receiver Township * when creating" value={item.receiver_township_id} options={(townships.data ?? []) as any} onChange={(id) => { const township = (townships.data ?? []).find((option) => option.id === id); onChange({ receiver_township_id: id, receiver_state_id: township?.state_id?.id, receiver_country_id: township?.country_id?.id, receiver_ward_id: undefined }); }} placeholder={townships.isLoading ? 'Loading townships…' : 'Select township'} disabled={!item.receiver_city_id || townships.isLoading} />
    <Dropdown label="Receiver Ward / Village Tract" value={item.receiver_ward_id} options={(wards.data ?? []) as any} onChange={(id) => onChange({ receiver_ward_id: id })} placeholder={wards.isLoading ? 'Loading wards…' : 'Select ward if available'} disabled={!item.receiver_township_id || wards.isLoading} />
    {!!item.receiver_state_id && <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>Myanmar address will use state: {(townships.data ?? []).find((township) => township.id === item.receiver_township_id)?.state_id?.name ?? 'Selected state'}.</Text>}
  </View>;
}
