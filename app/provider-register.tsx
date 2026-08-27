import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColors } from '@/hooks/use-colors';
import { KingOfExpressBrand } from '@/components/ui/king-of-express-brand';
import { apiGetProviderRegistrationPayment, apiRegisterProvider, getApiErrorMessage } from '@/lib/api-client';

function RegistrationField({ colors, label, value, onChangeText, secureTextEntry, keyboardType }: any) {
  return <View style={styles.group}><Text style={[styles.label, { color: colors.muted }]}>{label}</Text><TextInput style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]} value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} keyboardType={keyboardType} autoCapitalize="none" /></View>;
}

export default function ProviderRegisterScreen() {
  const colors = useColors();
  const router = useRouter();
  const [serverUrl, setServerUrl] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState('Myanmar');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [registrationTransferReference, setRegistrationTransferReference] = useState('');
  const [registrationReceiptBase64, setRegistrationReceiptBase64] = useState<string>();
  const [registrationReceiptFilename, setRegistrationReceiptFilename] = useState<string>();
  const [platformPayment, setPlatformPayment] = useState<any>();
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const loadPaymentDetails = async () => {
    if (!serverUrl.trim()) {
      Alert.alert('Server URL required', 'Enter the Odoo Server URL first.');
      return;
    }
    try {
      setPaymentLoading(true);
      setPlatformPayment(await apiGetProviderRegistrationPayment(serverUrl.trim()));
    } catch (error: any) {
      Alert.alert('Payment details unavailable', getApiErrorMessage(error, 'Platform payment details are not configured.'));
    } finally {
      setPaymentLoading(false);
    }
  };
  const pickRegistrationReceipt = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
    if (!result.canceled && result.assets[0]) {
      setRegistrationReceiptBase64(result.assets[0].base64 ?? undefined);
      setRegistrationReceiptFilename(result.assets[0].fileName ?? 'registration-deposit-receipt.jpg');
    }
  };
  const submit = async () => {
    if (!serverUrl.trim() || !companyName.trim() || !email.trim() || password.length < 8) {
      Alert.alert('Required fields', 'Server URL, company name, email, and a password of at least 8 characters are required.');
      return;
    }
    if (!paymentPhone.trim() && !bankAccountNumber.trim()) {
      Alert.alert('Payment details required', 'Enter a payment phone number or bank account number so the registration deposit can be paid.');
      return;
    }
    if (!country.trim() || !state.trim() || !city.trim()) {
      Alert.alert('Address required', 'Enter the country, state/region, and city for the provider company.');
      return;
    }
    if (!registrationTransferReference.trim() || !registrationReceiptBase64) {
      Alert.alert('Deposit receipt required', 'Transfer the registration deposit, then enter the transfer reference and attach the receipt.');
      return;
    }
    try {
      setBusy(true);
      const result = await apiRegisterProvider(serverUrl.trim(), { company_name: companyName.trim(), email: email.trim(), password, phone: phone.trim(), address: address.trim(), country: country.trim(), state: state.trim(), city: city.trim(), payment_phone: paymentPhone.trim(), bank_name: bankName.trim(), bank_account_name: bankAccountName.trim(), bank_account_number: bankAccountNumber.trim(), payment_instructions: paymentInstructions.trim(), registration_transfer_reference: registrationTransferReference.trim(), registration_receipt_base64: registrationReceiptBase64, registration_receipt_filename: registrationReceiptFilename });
      Alert.alert('Registration submitted', `${result.company_name} is pending platform approval. Save this registration token if you need to check status:\n\n${result.registration_token}`, [{ text: 'Back to Sign In', onPress: () => router.back() }]);
    } catch (error: any) {
      Alert.alert('Registration failed', getApiErrorMessage(error, 'Unable to submit registration.'));
    } finally {
      setBusy(false);
    }
  };
  return <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><StatusBar style="auto"/><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="none"><View style={styles.header}><KingOfExpressBrand width={220}/><Text style={[styles.title, { color: colors.foreground }]}>Register as Logistics Provider</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Your company will become active after platform approval and registration deposit verification.</Text></View><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><RegistrationField colors={colors} label="Odoo Server URL" value={serverUrl} onChangeText={setServerUrl} keyboardType="url"/><TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.primary }]} onPress={loadPaymentDetails} disabled={paymentLoading}><Text style={{ color: colors.primary, fontWeight: '800' }}>{paymentLoading ? 'Loading…' : 'View Registration Deposit Payment Details'}</Text></TouchableOpacity>{platformPayment && <View style={[styles.paymentCard, { backgroundColor: colors.background, borderColor: colors.border }]}><Text style={[styles.paymentTitle, { color: colors.foreground }]}>{platformPayment.name}</Text>{platformPayment.payment_phone && <Text style={[styles.paymentText, { color: colors.foreground }]}>Owner Payment Phone: {platformPayment.payment_phone}</Text>}{platformPayment.bank_name && <Text style={[styles.paymentText, { color: colors.foreground }]}>Bank: {platformPayment.bank_name}</Text>}{platformPayment.account_name && <Text style={[styles.paymentText, { color: colors.foreground }]}>Account Name: {platformPayment.account_name}</Text>}{platformPayment.account_number && <Text style={[styles.paymentText, { color: colors.foreground }]}>Account Number: {platformPayment.account_number}</Text>}{platformPayment.instructions && <Text style={[styles.paymentHint, { color: colors.muted }]}>{platformPayment.instructions}</Text>}<Text style={[styles.paymentHint, { color: colors.muted }]}>Please transfer the registration deposit to the owner payment phone or bank account shown above, then enter the transfer reference and attach the receipt.</Text></View>}<RegistrationField colors={colors} label="Company Name" value={companyName} onChangeText={setCompanyName}/><RegistrationField colors={colors} label="Admin Email" value={email} onChangeText={setEmail} keyboardType="email-address"/><RegistrationField colors={colors} label="Password" value={password} onChangeText={setPassword} secureTextEntry/><RegistrationField colors={colors} label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/><RegistrationField colors={colors} label="Address" value={address} onChangeText={setAddress}/><RegistrationField colors={colors} label="Country" value={country} onChangeText={setCountry}/><RegistrationField colors={colors} label="State / Region" value={state} onChangeText={setState}/><RegistrationField colors={colors} label="City" value={city} onChangeText={setCity}/><RegistrationField colors={colors} label="Payment Phone (required if no bank account)" value={paymentPhone} onChangeText={setPaymentPhone} keyboardType="phone-pad"/><RegistrationField colors={colors} label="Bank Name (required with bank account)" value={bankName} onChangeText={setBankName}/><RegistrationField colors={colors} label="Bank Account Name (required with bank account)" value={bankAccountName} onChangeText={setBankAccountName}/><RegistrationField colors={colors} label="Bank Account Number (required if no payment phone)" value={bankAccountNumber} onChangeText={setBankAccountNumber}/><RegistrationField colors={colors} label="Payment Instructions" value={paymentInstructions} onChangeText={setPaymentInstructions}/><RegistrationField colors={colors} label="Registration Deposit Transfer Reference" value={registrationTransferReference} onChangeText={setRegistrationTransferReference}/><TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.primary }]} onPress={pickRegistrationReceipt}><Text style={{ color: colors.primary, fontWeight: '800' }}>{registrationReceiptFilename ? `Attached: ${registrationReceiptFilename}` : 'Attach Registration Deposit Receipt'}</Text></TouchableOpacity><TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit}><Text style={styles.buttonText}>{busy ? 'Submitting…' : 'Submit Provider Registration'}</Text></TouchableOpacity><TouchableOpacity onPress={() => router.back()}><Text style={[styles.back, { color: colors.primary }]}>Back to Sign In</Text></TouchableOpacity></View></ScrollView></KeyboardAvoidingView>;
}

const styles = StyleSheet.create({ flex: { flex: 1 }, content: { flexGrow: 1, justifyContent: 'center', padding: 24 }, header: { alignItems: 'center', marginBottom: 24 }, title: { fontSize: 22, fontWeight: '800', textAlign: 'center', marginTop: 14 }, subtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 8 }, card: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 12 }, group: { gap: 6 }, label: { fontSize: 13, fontWeight: '600' }, input: { minHeight: 46, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 15 }, secondaryButton: { minHeight: 44, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }, paymentCard: { borderRadius: 10, borderWidth: 1, padding: 12, gap: 4 }, paymentTitle: { fontWeight: '800', fontSize: 15 }, paymentText: { fontSize: 13, fontWeight: '600' }, paymentHint: { fontSize: 12, lineHeight: 17, marginTop: 4 }, button: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, buttonText: { color: '#fff', fontWeight: '800' }, back: { textAlign: 'center', fontWeight: '700', padding: 8 } });
