import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColors } from '@/hooks/use-colors';
import { KingOfExpressBrand } from '@/components/ui/king-of-express-brand';
import { apiRegisterProvider } from '@/lib/api-client';

export default function ProviderRegisterScreen() {
  const colors = useColors();
  const router = useRouter();
  const [serverUrl, setServerUrl] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!serverUrl.trim() || !companyName.trim() || !email.trim() || password.length < 8) {
      Alert.alert('Required fields', 'Server URL, company name, email, and a password of at least 8 characters are required.');
      return;
    }
    if (!paymentPhone.trim() && !bankAccountNumber.trim()) {
      Alert.alert('Payment details required', 'Enter a payment phone number or bank account number so the registration deposit can be paid.');
      return;
    }
    try {
      setBusy(true);
      const result = await apiRegisterProvider(serverUrl.trim(), { company_name: companyName.trim(), email: email.trim(), password, phone: phone.trim(), address: address.trim(), payment_phone: paymentPhone.trim(), bank_name: bankName.trim(), bank_account_name: bankAccountName.trim(), bank_account_number: bankAccountNumber.trim(), payment_instructions: paymentInstructions.trim() });
      Alert.alert('Registration submitted', `${result.company_name} is pending platform approval. Save this registration token if you need to check status:\n\n${result.registration_token}`, [{ text: 'Back to Sign In', onPress: () => router.back() }]);
    } catch (error: any) {
      Alert.alert('Registration failed', error?.response?.data?.error || error?.message || 'Unable to submit registration.');
    } finally {
      setBusy(false);
    }
  };
  const Field = ({ label, value, onChangeText, secureTextEntry, keyboardType }: any) => <View style={styles.group}><Text style={[styles.label, { color: colors.muted }]}>{label}</Text><TextInput style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]} value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} keyboardType={keyboardType} autoCapitalize="none" /></View>;
  return <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><StatusBar style="auto"/><ScrollView contentContainerStyle={styles.content}><View style={styles.header}><KingOfExpressBrand width={220}/><Text style={[styles.title, { color: colors.foreground }]}>Register as Logistics Provider</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Your company will become active after platform approval and registration deposit verification.</Text></View><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Field label="Odoo Server URL" value={serverUrl} onChangeText={setServerUrl} keyboardType="url"/><Field label="Company Name" value={companyName} onChangeText={setCompanyName}/><Field label="Admin Email" value={email} onChangeText={setEmail} keyboardType="email-address"/><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry/><Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/><Field label="Address" value={address} onChangeText={setAddress}/><Field label="Payment Phone (required if no bank account)" value={paymentPhone} onChangeText={setPaymentPhone} keyboardType="phone-pad"/><Field label="Bank Name (required with bank account)" value={bankName} onChangeText={setBankName}/><Field label="Bank Account Name (required with bank account)" value={bankAccountName} onChangeText={setBankAccountName}/><Field label="Bank Account Number (required if no payment phone)" value={bankAccountNumber} onChangeText={setBankAccountNumber}/><Field label="Payment Instructions" value={paymentInstructions} onChangeText={setPaymentInstructions}/><TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit}><Text style={styles.buttonText}>{busy ? 'Submitting…' : 'Submit Provider Registration'}</Text></TouchableOpacity><TouchableOpacity onPress={() => router.back()}><Text style={[styles.back, { color: colors.primary }]}>Back to Sign In</Text></TouchableOpacity></View></ScrollView></KeyboardAvoidingView>;
}

const styles = StyleSheet.create({ flex: { flex: 1 }, content: { flexGrow: 1, justifyContent: 'center', padding: 24 }, header: { alignItems: 'center', marginBottom: 24 }, title: { fontSize: 22, fontWeight: '800', textAlign: 'center', marginTop: 14 }, subtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 8 }, card: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 12 }, group: { gap: 6 }, label: { fontSize: 13, fontWeight: '600' }, input: { minHeight: 46, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 15 }, button: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, buttonText: { color: '#fff', fontWeight: '800' }, back: { textAlign: 'center', fontWeight: '700', padding: 8 } });
