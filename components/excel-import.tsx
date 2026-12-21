import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import {
  apiExecuteImport, apiGetImportCapabilities, apiGetImportTemplate, apiPreviewImport, getApiErrorMessage,
} from '@/lib/api-client';
import type { ExcelImportCapabilities, ExcelImportPayload, ExcelImportResult, ExcelImportType, PickupImportItem } from '@/shared/types';
import { useAuthContext } from '@/lib/auth-context';
import { useColors } from '@/hooks/use-colors';
import { Dropdown } from '@/components/pickup/dropdown';
import { ImportConfirmDialog } from '@/components/import/confirm-dialog';
import { downloadImportTemplate, selectImportFile } from '@/components/import/file-transfer';
import {
  buildImportPayload, canUseImportPreview, importByteLimit, importHasValidationErrors, importSummaryMessages, isImportPermissionError, validateImportFile,
  type ImportApplyMode, type ImportFile,
} from '@/components/import/import-helpers';

type Props = {
  importType?: 'pickup_items';
  companyId?: number;
  existingItemCount?: number;
  onItems?: (items: PickupImportItem[], mode: ImportApplyMode) => void;
  onOpenPickup?: () => void;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
};
type Preview = { result: ExcelImportResult; payload: ExcelImportPayload; revision: number };
type Operation = 'select' | 'template' | 'preview' | 'commit';

export function ExcelImport({ importType, companyId, existingItemCount = 0, onItems, onOpenPickup, disabled = false, onBusyChange }: Props) {
  const colors = useColors();
  const { user, serverUrl } = useAuthContext();
  const queryClient = useQueryClient();
  const [capabilities, setCapabilities] = useState<ExcelImportCapabilities | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'forbidden'>('loading');
  const [reload, setReload] = useState(0);
  const [selectedType, setSelectedType] = useState<ExcelImportType>();
  const [selectedCompany, setSelectedCompany] = useState<number>();
  const [file, setFile] = useState<ImportFile | null>(null);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmation, setConfirmation] = useState<'commit' | ImportApplyMode | null>(null);
  const mounted = useRef(true);
  const locked = useRef(false);
  const revision = useRef(0);
  const busyCallback = useRef(onBusyChange);
  busyCallback.current = onBusyChange;
  const context = JSON.stringify([user?.id, user?.email, user?.role, serverUrl, importType, companyId]);
  const currentContext = useRef(context);
  currentContext.current = context;

  const types = (capabilities?.types ?? []).filter((entry) => !importType || entry.key === importType);
  const selected = types.find((entry) => entry.key === selectedType);
  const isDraft = selected?.mode === 'draft';
  const isStaff = selected?.key === 'staff_courier' || selected?.key === 'staff_backoffice';
  const effectiveCompanyId = isDraft ? companyId : selectedCompany;
  const busy = operation !== null;
  const controlsDisabled = busy || disabled;
  const maxBytes = importByteLimit(capabilities?.limits.max_file_bytes);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      revision.current += 1;
      busyCallback.current?.(false);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const requestContext = context;
    revision.current += 1;
    setPreview(null); setReviewed(false); setConfirmation(null); setError(''); setNotice('');
    setFile(null);
    setCapabilities(null); setStatus('loading');
    if (!user?.id) { setStatus('forbidden'); return () => { active = false; }; }
    apiGetImportCapabilities().then((data) => {
      if (!active || !mounted.current || currentContext.current !== requestContext) return;
      const allowed = data.types.filter((entry) => !importType || entry.key === importType);
      setCapabilities(data);
      setSelectedType((current) => allowed.some((entry) => entry.key === current) ? current : allowed[0]?.key);
      setSelectedCompany((current) => data.companies.some((entry) => entry.id === current) ? current : data.companies.length === 1 ? data.companies[0].id : undefined);
      setStatus(allowed.length ? 'ready' : 'forbidden');
    }).catch((cause: unknown) => {
      if (!active || !mounted.current || currentContext.current !== requestContext) return;
      setError(getApiErrorMessage(cause, 'Unable to load available imports. Please try again.'));
      setStatus(isImportPermissionError(cause) ? 'forbidden' : 'error');
    });
    return () => { active = false; };
  }, [context, reload, importType, user?.id]);

  function invalidatePreview() {
    revision.current += 1;
    setPreview(null); setReviewed(false); setConfirmation(null); setError(''); setNotice('');
  }

  async function run(next: Operation, task: (isCurrent: () => boolean) => Promise<void>) {
    if (locked.current || disabled || status !== 'ready') return;
    locked.current = true;
    const requestRevision = revision.current;
    const requestContext = context;
    const isCurrent = () => mounted.current && requestRevision === revision.current && requestContext === currentContext.current;
    setOperation(next); setError(''); setNotice('');
    busyCallback.current?.(true);
    try { await task(isCurrent); }
    catch (cause) {
      if (isCurrent()) {
        setError(getApiErrorMessage(cause, 'The import could not be completed. Please try again.'));
        if (isImportPermissionError(cause)) { setStatus('forbidden'); setPreview(null); setReviewed(false); }
      }
    } finally {
      locked.current = false;
      if (mounted.current) { setOperation(null); busyCallback.current?.(false); }
    }
  }

  function chooseFile() {
    void run('select', async (isCurrent) => {
      const nextFile = await selectImportFile(maxBytes);
      if (isCurrent() && nextFile) { invalidatePreview(); setFile(nextFile); }
    });
  }

  function downloadTemplate() {
    if (!selected) return;
    void run('template', async (isCurrent) => {
      const template = await apiGetImportTemplate(selected.key);
      if (!isCurrent()) return;
      await downloadImportTemplate(template);
      if (isCurrent()) setNotice('Template download or sharing started. Keep its column headers unchanged.');
    });
  }

  function previewFile() {
    if (locked.current || disabled || !selected || !file || !effectiveCompanyId || (isDraft && !onItems)) return;
    const fileError = validateImportFile(file.filename, file.size, maxBytes);
    if (fileError) { invalidatePreview(); setError(fileError); return; }
    if (selected.key === 'pickup_items' && !isDraft) { setError('Pickup import must be draft-only. Contact your administrator.'); return; }
    invalidatePreview();
    const payload = buildImportPayload(selected.key, file, effectiveCompanyId, updateExisting);
    void run('preview', async (isCurrent) => {
      const result = await apiPreviewImport(payload);
      if (!isCurrent()) return;
      if (result.import_type !== selected.key || result.mode !== selected.mode) throw new Error('The server returned a different import type. Select your file again.');
      if (!Number.isInteger(result.row_count) || result.row_count <= 0) throw new Error('No importable rows were found in this file.');
      if (capabilities && result.row_count > capabilities.limits.max_rows) throw new Error(`This file exceeds the server limit of ${capabilities.limits.max_rows} rows.`);
      if (isDraft && (!result.items?.length || result.items.length !== result.row_count)) throw new Error('The server did not return all pickup draft rows. Correct the file and preview it again.');
      setPreview({ result, payload, revision: revision.current });
    });
  }

  function confirmImport() {
    const action = confirmation;
    setConfirmation(null);
    if (!preview || !selected || !canUseImportPreview(preview.revision, revision.current, reviewed, controlsDisabled || locked.current,
      importHasValidationErrors(preview.result.summary) || importHasValidationErrors(preview.result.counts))) return;
    if (action === 'append' || action === 'replace') {
      if (!isDraft || selected.key !== 'pickup_items' || !onItems || !preview.result.items?.length || preview.payload.company_id !== companyId) return;
      try {
        onItems(preview.result.items, action);
        invalidatePreview(); setFile(null);
        setNotice(`${preview.result.items.length} imported draft rows ${action === 'replace' ? 'replaced the waybill items' : 'added to the waybill items'}. Review and edit them below, then request pickup when ready. Nothing was submitted.`);
      } catch (cause) { setError(getApiErrorMessage(cause, 'Unable to add the imported rows.')); }
      return;
    }
    if (action !== 'commit' || isDraft || selected.key === 'pickup_items' || preview.payload.import_type !== selected.key || preview.payload.company_id !== effectiveCompanyId) return;
    const reviewedPreview = preview;
    void run('commit', async (isCurrent) => {
      // Commit exactly the payload that was previewed, not reconstructed mutable form state.
      const result = await apiExecuteImport(reviewedPreview.payload);
      if (!isCurrent()) return;
      invalidatePreview(); setFile(null);
      setNotice(result.result_message || `Import completed: ${result.row_count} rows processed.`);
      // Refresh existing provider staff/settings and admin screens without moving navigation.
      void queryClient.invalidateQueries({ predicate: (query) => query.queryKey.some((key) => typeof key === 'string' && /provider|staff|config|admin/.test(key)) });
    });
  }

  const button = (label: string, onPress: () => void, inactive = false, primary = false) => <TouchableOpacity
    accessibilityRole="button" disabled={inactive} onPress={onPress}
    style={[styles.button, { borderColor: colors.primary, backgroundColor: primary ? colors.primary : colors.background, opacity: inactive ? 0.5 : 1 }]}
  ><Text style={{ color: primary ? '#fff' : colors.primary, fontWeight: '700', textAlign: 'center' }}>{label}</Text></TouchableOpacity>;

  if (status === 'loading') return <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}><ActivityIndicator color={colors.primary} /><Text style={{ color: colors.muted }}>Checking available Excel imports…</Text></View>;
  if (status === 'forbidden' || status === 'error') return <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
    <Text style={[styles.title, { color: colors.foreground }]}>{status === 'forbidden' ? 'Import unavailable' : 'Unable to load imports'}</Text>
    <Text accessibilityRole="alert" style={[styles.copy, { color: status === 'error' ? colors.error : colors.muted }]}>{error || 'The server has not enabled this import for your account. Contact your administrator if you need access.'}</Text>
    {button('Check again', () => { if (!locked.current) setReload((value) => value + 1); }, busy || disabled)}
  </View>;

  const validationErrors = importHasValidationErrors(preview?.result.summary) || importHasValidationErrors(preview?.result.counts);
  const summaryMessages = importSummaryMessages(preview?.result.summary);
  const canUseFile = !!selected && !!effectiveCompanyId && (!isDraft || !!onItems);
  const selectedCompanyName = capabilities?.companies.find((entry) => entry.id === effectiveCompanyId)?.name;
  const updatePolicy = isStaff
    ? updateExisting ? 'Existing matching staff may be updated.' : 'Existing staff logins will be rejected.'
    : 'Matching provider configurations will be updated; missing configurations will be created.';
  const confirmationMessage = confirmation === 'commit'
    ? `Import ${preview?.result.row_count ?? 0} reviewed rows from ${file?.filename ?? 'this file'} into ${selectedCompanyName ?? 'the selected company'}? ${updatePolicy} This changes live records.`
    : confirmation === 'replace'
      ? `Replace all ${existingItemCount} current waybill items with ${preview?.result.items?.length ?? 0} imported draft rows? Pickup address, contact, date and provider stay unchanged. This does not submit a pickup.`
      : `Append ${preview?.result.items?.length ?? 0} imported draft rows after your ${existingItemCount} current waybill items? Your manual rows stay unchanged. This does not submit a pickup.`;

  return <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
    <Text style={[styles.title, { color: colors.foreground }]}>{importType === 'pickup_items' ? 'Import pickup items' : 'Excel import'}</Text>
    <Text style={[styles.copy, { color: colors.muted }]}>{isDraft ? 'Upload a spreadsheet, validate it on the server, then add its rows to this form for editing. Importing never requests pickup automatically.' : 'Download the template, upload your file, and review the server preview before importing live records.'}</Text>
    {!importType && <View style={styles.choices}>{types.map((entry) => <TouchableOpacity key={entry.key} disabled={controlsDisabled} accessibilityRole="button" accessibilityState={{ selected: entry.key === selectedType, disabled: controlsDisabled }} onPress={() => { if (locked.current) return; invalidatePreview(); setSelectedType(entry.key); setUpdateExisting(false); }} style={[styles.choice, { borderColor: entry.key === selectedType ? colors.primary : colors.border, backgroundColor: entry.key === selectedType ? colors.primary : colors.background, opacity: controlsDisabled ? 0.5 : 1 }]}><Text style={{ color: entry.key === selectedType ? '#fff' : colors.foreground, fontWeight: '600' }}>{entry.label}</Text></TouchableOpacity>)}</View>}
    {!isDraft && <Dropdown label="Company for this import *" value={selectedCompany} options={capabilities?.companies ?? []} onChange={(id) => { if (locked.current) return; invalidatePreview(); setSelectedCompany(id); }} placeholder="Select an authorized company" disabled={controlsDisabled} />}
    {isDraft && !companyId && <Text style={[styles.copy, { color: colors.muted }]}>Select a logistics provider in the pickup form before choosing a file.</Text>}
    {isDraft && !onItems && <View><Text style={[styles.copy, { color: colors.muted }]}>Pickup imports belong in the pickup request form, where you can review and edit each waybill.</Text>{onOpenPickup && button('Open pickup form', onOpenPickup, controlsDisabled)}</View>}
    {isStaff && <View style={styles.switchRow}><View style={styles.flex}><Text style={{ color: colors.foreground, fontWeight: '600' }}>Update existing staff</Text><Text style={[styles.small, { color: colors.muted }]}>Off by default. Only safe matching staff accounts may be updated.</Text></View><Switch value={updateExisting} disabled={controlsDisabled} onValueChange={(value) => { if (locked.current) return; invalidatePreview(); setUpdateExisting(value); }} trackColor={{ false: colors.border, true: colors.primary }} thumbColor="#fff" /></View>}
    {!isDraft && !isStaff && <Text style={[styles.small, { color: colors.muted }]}>{updatePolicy} All rows must belong to the selected authorized company.</Text>}
    {!!selected?.headers.length && <View style={[styles.info, { backgroundColor: colors.background, borderColor: colors.border }]}><Text style={{ color: colors.foreground, fontWeight: '600', marginBottom: 5 }}>Template columns</Text><Text selectable style={[styles.small, { color: colors.muted }]}>{selected.headers.join(', ')}</Text><Text style={[styles.small, { color: colors.muted, marginTop: 6 }]}>Use the exact template headers; keep phone numbers and identity numbers as text. File contents are validated on the server.</Text></View>}
    <Text style={[styles.small, { color: colors.muted }]}>.xlsx or .csv only · Up to {Number((maxBytes / 1024 / 1024).toFixed(2))} MiB · Up to {capabilities?.limits.max_rows ?? '—'} rows</Text>
    <View style={styles.actions}>{button(operation === 'template' ? 'Downloading…' : 'Download template', downloadTemplate, controlsDisabled || !selected)}{button(operation === 'select' ? 'Selecting…' : file ? 'Change file' : 'Choose Excel / CSV', chooseFile, controlsDisabled || !canUseFile)}</View>
    {file && <View style={[styles.info, { borderColor: colors.border, backgroundColor: colors.background }]}><Text style={{ color: colors.foreground, fontWeight: '600' }} numberOfLines={2}>{file.filename}</Text><Text style={[styles.small, { color: colors.muted }]}>{Math.ceil(file.size / 1024)} KiB</Text>{button('Remove file', () => { if (locked.current) return; invalidatePreview(); setFile(null); }, controlsDisabled)}</View>}
    {button(operation === 'preview' ? 'Validating file…' : 'Preview and validate', previewFile, controlsDisabled || !file || !canUseFile, true)}
    {busy && <View style={styles.progress}><ActivityIndicator color={colors.primary} /><Text style={[styles.small, { color: colors.muted }]}>{operation === 'commit' ? 'Importing reviewed rows… Please wait.' : 'Please wait…'}</Text></View>}
    {!!error && <Text accessibilityRole="alert" style={[styles.copy, { color: colors.error }]}>{error}</Text>}
    {!!notice && <Text accessibilityRole="alert" style={[styles.copy, { color: colors.success }]}>{notice}</Text>}
    {preview && <View style={[styles.preview, { borderColor: colors.border, backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.foreground }]}>Server preview · {preview.result.row_count} rows</Text>
      <Text style={[styles.small, { color: colors.muted }]}>{isDraft ? 'Draft only — no pickup or waybill has been created.' : `${selectedCompanyName ?? 'Selected company'} · ${updatePolicy}`}</Text>
      {Object.entries(preview.result.counts ?? {}).filter(([, count]) => typeof count === 'number').map(([key, count]) => <Text key={key} style={[styles.copy, { color: colors.foreground }]}>{key.replace(/_/g, ' ')}: {count}</Text>)}
      {summaryMessages.slice(0, 20).map((message, index) => <Text key={index} style={[styles.copy, { color: validationErrors ? colors.error : colors.muted }]}>{message}</Text>)}
      {summaryMessages.length > 20 && <Text style={[styles.small, { color: colors.muted }]}>More diagnostics are present. Correct the file and preview again.</Text>}
      {isDraft && preview.result.items?.slice(0, 10).map((item, index) => <View key={index} style={[styles.previewRow, { borderColor: colors.border }]}><Text style={{ color: colors.foreground, fontWeight: '600' }}>{index + 1}. {item.receiver_name || 'Receiver name missing'}</Text><Text style={[styles.small, { color: colors.muted }]}>{item.receiver_phone} · {item.weight} kg · {item.package_description}</Text></View>)}
      {isDraft && (preview.result.items?.length ?? 0) > 10 && <Text style={[styles.small, { color: colors.muted }]}>Showing the first 10 rows. All {preview.result.items?.length} rows will be editable in the form after adding.</Text>}
      {validationErrors ? <Text style={[styles.copy, { color: colors.error }]}>Validation errors must be corrected before importing. Update your file and preview it again.</Text> : <>
        <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: reviewed, disabled: controlsDisabled }} disabled={controlsDisabled} onPress={() => setReviewed((value) => !value)} style={styles.review}><View style={[styles.checkbox, { backgroundColor: reviewed ? colors.primary : colors.surface, borderColor: colors.primary }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{reviewed ? '✓' : ''}</Text></View><Text style={[styles.copy, styles.flex, { color: colors.foreground }]}>I have reviewed this preview{isDraft ? ' and will check the editable rows before submitting pickup.' : ' and the selected company and update option.'}</Text></TouchableOpacity>
        {isDraft ? <View style={styles.actions}>{button('Append to items', () => setConfirmation('append'), controlsDisabled || !reviewed, true)}{button('Replace all items', () => setConfirmation('replace'), controlsDisabled || !reviewed)}</View> : button('Confirm reviewed import', () => setConfirmation('commit'), controlsDisabled || !reviewed, true)}
      </>}
    </View>}
    <ImportConfirmDialog visible={!!confirmation} title={confirmation === 'commit' ? 'Import live records?' : confirmation === 'replace' ? 'Replace waybill items?' : 'Append imported items?'} message={confirmationMessage} confirmLabel={confirmation === 'commit' ? 'Import records' : confirmation === 'replace' ? 'Replace items' : 'Append items'} destructive={confirmation === 'replace' || (confirmation === 'commit' && updateExisting)} onCancel={() => setConfirmation(null)} onConfirm={confirmImport} />
  </View>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 12, marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '700' },
  copy: { fontSize: 13, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 18 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { borderWidth: 1, borderRadius: 9, paddingVertical: 10, paddingHorizontal: 12 },
  button: { borderWidth: 1, borderRadius: 9, paddingHorizontal: 14, paddingVertical: 12, minHeight: 46, justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  info: { borderWidth: 1, borderRadius: 9, padding: 10, gap: 6 },
  preview: { borderWidth: 1, borderRadius: 10, padding: 12, gap: 10 },
  previewRow: { borderTopWidth: 1, paddingTop: 9, gap: 3 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  review: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  checkbox: { height: 24, width: 24, borderRadius: 5, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
});
