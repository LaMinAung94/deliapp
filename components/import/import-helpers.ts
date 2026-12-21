import type { ExcelImportPayload, ExcelImportType } from '../../shared/types';

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

export type ImportFile = { filename: string; file_base64: string; size: number };
export type ImportApplyMode = 'append' | 'replace';

export function buildImportPayload(type: ExcelImportType, file: ImportFile, companyId: number, updateExisting: boolean): ExcelImportPayload {
  return {
    import_type: type, filename: file.filename, file_base64: file.file_base64, company_id: companyId,
    ...(type === 'staff_courier' || type === 'staff_backoffice' ? { update_existing: updateExisting } : {}),
  };
}

export function canUseImportPreview(previewRevision: number, currentRevision: number, reviewed: boolean, busy: boolean, validationErrors: boolean): boolean {
  return previewRevision === currentRevision && reviewed && !busy && !validationErrors;
}

export function importByteLimit(serverLimit?: number): number {
  return Number.isFinite(serverLimit) && Number(serverLimit) > 0
    ? Math.min(MAX_IMPORT_FILE_BYTES, Math.floor(Number(serverLimit)))
    : MAX_IMPORT_FILE_BYTES;
}

export function validateImportFile(filename: string, size: number, serverLimit?: number): string | null {
  if (!/\.(xlsx|csv)$/i.test(filename.trim())) return 'Choose an .xlsx or .csv file. Other file formats are not supported.';
  if (!Number.isFinite(size) || size <= 0) return 'The selected file is empty or its size could not be verified.';
  if (size > importByteLimit(serverLimit)) return 'The selected file exceeds the import size limit (at most 5 MiB). Choose a smaller file.';
  return null;
}

export function base64ByteLength(base64: string): number {
  if (!base64 || base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw new Error('The selected file could not be read. Please select it again.');
  }
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return base64.length / 4 * 3 - padding;
}

export function readDataUrlBase64(value: string): string {
  const comma = value.indexOf(',');
  if (comma < 0 || !value.slice(0, comma).endsWith(';base64')) throw new Error('The selected file could not be read.');
  const base64 = value.slice(comma + 1);
  base64ByteLength(base64);
  return base64;
}

export function safeTemplateFilename(filename: string): string {
  const name = filename.split(/[\\/]/).pop()?.replace(/[^\p{L}\p{M}\p{N}._ -]/gu, '_').trim();
  return name && !/^\.+$/.test(name) ? name : 'import-template.xlsx';
}

export function isImportPermissionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const response = (error as { response?: { status?: number } }).response;
  return response?.status === 401 || response?.status === 403;
}

// Presentation only: show validation diagnostics, never arbitrary row objects or credentials.
export function importSummaryMessages(summary: unknown): string[] {
  if (typeof summary === 'string') return [summary];
  if (!summary || typeof summary !== 'object' || Array.isArray(summary)) return [];
  const result: string[] = [];
  const value = summary as Record<string, unknown>;
  for (const key of ['message', 'result_message']) {
    if (typeof value[key] === 'string') result.push(value[key] as string);
  }
  for (const key of ['errors', 'warnings', 'messages']) {
    if (!Array.isArray(value[key])) continue;
    for (const entry of value[key] as unknown[]) {
      if (typeof entry === 'string') result.push(entry);
      else if (entry && typeof entry === 'object') {
        const diagnostic = entry as { row?: unknown; row_number?: unknown; message?: unknown };
        if (typeof diagnostic.message === 'string') {
          const row = diagnostic.row_number ?? diagnostic.row;
          result.push(`${typeof row === 'number' ? `Row ${row}: ` : ''}${diagnostic.message}`);
        }
      }
    }
  }
  return result;
}

export function importHasValidationErrors(summary: unknown): boolean {
  if (!summary || typeof summary !== 'object' || Array.isArray(summary)) return false;
  const value = summary as Record<string, unknown>;
  return value.valid === false || value.is_valid === false || value.can_import === false
    || (Array.isArray(value.errors) && value.errors.length > 0)
    || ['error_count', 'invalid_rows', 'failed', 'errors'].some((key) => typeof value[key] === 'number' && Number(value[key]) > 0);
}

export type PickupFormItem = {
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
  weight: string;
  service_type_id?: number;
  payment_by_id?: number;
  payment_type_id?: number;
  service_cod?: boolean;
  cod: string;
  package_description: string;
};

type ImportedPickupRow = Partial<Omit<PickupFormItem, 'weight' | 'cod'>> & { weight?: number | string; cod?: number | string };

export function importedPickupToFormItem(row: ImportedPickupRow, defaults?: { payment_by_id?: number; payment_type_id?: number }): PickupFormItem {
  // Allow-list fields rather than spreading server rows into the submission form.
  return {
    receiver_id: row.receiver_id,
    receiver_name: row.receiver_name ?? '',
    receiver_phone: row.receiver_phone ?? '',
    receiver_mobile: row.receiver_mobile,
    receiver_mobile2: row.receiver_mobile2,
    receiver_identity_no: row.receiver_identity_no,
    receiver_address: row.receiver_address ?? '',
    receiver_street2: row.receiver_street2,
    receiver_country_id: row.receiver_country_id,
    receiver_state_id: row.receiver_state_id,
    receiver_township_id: row.receiver_township_id,
    receiver_ward_id: row.receiver_ward_id,
    receiver_city_id: row.receiver_city_id,
    weight: String(row.weight ?? 1),
    service_type_id: row.service_type_id,
    payment_by_id: row.payment_by_id ?? defaults?.payment_by_id,
    payment_type_id: row.payment_type_id ?? defaults?.payment_type_id,
    service_cod: row.service_cod === true,
    cod: String(row.cod ?? ''),
    package_description: row.package_description ?? '',
  };
}

export function mergePickupItems<T>(current: readonly T[], imported: readonly T[], mode: ImportApplyMode): T[] {
  if (!imported.length) throw new Error('There are no validated rows to add.');
  return mode === 'replace' ? [...imported] : [...current, ...imported];
}
