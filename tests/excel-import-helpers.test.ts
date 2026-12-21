import { describe, expect, it } from 'vitest';
import {
  MAX_IMPORT_FILE_BYTES,
  base64ByteLength,
  canUseImportPreview,
  importByteLimit,
  importedPickupToFormItem,
  importHasValidationErrors,
  importSummaryMessages,
  isImportPermissionError,
  mergePickupItems,
  readDataUrlBase64,
  safeTemplateFilename,
  validateImportFile,
} from '../components/import/import-helpers';

describe('Excel file validation', () => {
  it('accepts only xlsx/csv, case-insensitively, and a nonempty file', () => {
    expect(validateImportFile('items.XLSX', 10)).toBeNull();
    expect(validateImportFile('items.csv', 10)).toBeNull();
    for (const name of ['items.xls', 'items.xlsx.exe', 'items.json', 'items']) expect(validateImportFile(name, 10)).not.toBeNull();
    for (const size of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) expect(validateImportFile('items.csv', size)).not.toBeNull();
  });
  it('caps size at 5 MiB or a smaller authoritative server limit', () => {
    expect(importByteLimit(100)).toBe(100);
    expect(importByteLimit(MAX_IMPORT_FILE_BYTES * 2)).toBe(MAX_IMPORT_FILE_BYTES);
    expect(importByteLimit(Number.NaN)).toBe(MAX_IMPORT_FILE_BYTES);
    expect(importByteLimit(-1)).toBe(MAX_IMPORT_FILE_BYTES);
    expect(validateImportFile('items.csv', MAX_IMPORT_FILE_BYTES)).toBeNull();
    expect(validateImportFile('items.csv', MAX_IMPORT_FILE_BYTES + 1)).not.toBeNull();
    expect(validateImportFile('items.csv', 101, 100)).not.toBeNull();
  });
  it('validates base64 and checks the decoded size without parsing a workbook', () => {
    expect(base64ByteLength('YQ==')).toBe(1);
    expect(base64ByteLength('YWI=')).toBe(2);
    expect(base64ByteLength('YWJj')).toBe(3);
    expect(readDataUrlBase64('data:text/csv;base64,YQ==')).toBe('YQ==');
    for (const value of ['', '=abc', 'YQ=', 'YW Jj', 'abc=def=']) expect(() => base64ByteLength(value)).toThrow();
    expect(() => readDataUrlBase64('data:text/csv,a')).toThrow();
  });
  it('sanitizes template names and does not allow path traversal', () => {
    expect(safeTemplateFilename('../../staff.xlsx')).toBe('staff.xlsx');
    expect(safeTemplateFilename('C:\\files\\staff.xlsx')).toBe('staff.xlsx');
    expect(safeTemplateFilename('...')).toBe('import-template.xlsx');
    expect(safeTemplateFilename('မြန်မာ.csv')).toBe('မြန်မာ.csv');
  });
});

describe('preview diagnostics', () => {
  it('requires a reviewed, current preview and prevents concurrent or repeated application', () => {
    expect(canUseImportPreview(3, 3, true, false, false)).toBe(true);
    expect(canUseImportPreview(3, 4, true, false, false)).toBe(false);
    expect(canUseImportPreview(3, 3, false, false, false)).toBe(false);
    expect(canUseImportPreview(3, 3, true, true, false)).toBe(false);
    expect(canUseImportPreview(3, 3, true, false, true)).toBe(false);
  });
  it('detects structured API permission failures, not guessed message text', () => {
    expect(isImportPermissionError({ response: { status: 403 } })).toBe(true);
    expect(isImportPermissionError({ response: { status: 401 } })).toBe(true);
    expect(isImportPermissionError({ response: { status: 500 } })).toBe(false);
    expect(isImportPermissionError(new Error('forbidden'))).toBe(false);
  });
  it('renders known diagnostics, not arbitrary credential-containing row data', () => {
    expect(importSummaryMessages({ message: 'Review rows.', warnings: [{ row: 2, message: 'Check phone.' }], password: 'secret', rows: [{ password: 'secret' }] })).toEqual(['Review rows.', 'Row 2: Check phone.']);
    expect(importSummaryMessages('Ready')).toEqual(['Ready']);
  });
  it('blocks a commit when the preview reports validation errors', () => {
    expect(importHasValidationErrors({ errors: ['Invalid header'] })).toBe(true);
    expect(importHasValidationErrors({ errors: 1 })).toBe(true);
    expect(importHasValidationErrors({ invalid_rows: 2 })).toBe(true);
    expect(importHasValidationErrors({ valid: false })).toBe(true);
    expect(importHasValidationErrors({ warnings: ['Check name'], errors: [] })).toBe(false);
  });
});

describe('pickup import drafts', () => {
  it('preserves phone strings, zero COD, explicit payment choices and missing-field defaults', () => {
    const item = importedPickupToFormItem({ receiver_name: 'A', receiver_phone: '091234', weight: 2.5, cod: 0, service_cod: false, payment_by_id: 3 }, { payment_by_id: 1, payment_type_id: 2 });
    expect(item.receiver_phone).toBe('091234');
    expect(item.weight).toBe('2.5');
    expect(item.cod).toBe('0');
    expect(item.payment_by_id).toBe(3);
    expect(item.payment_type_id).toBe(2);
    expect(item.receiver_address).toBe('');
    expect(importedPickupToFormItem({}).weight).toBe('1');
  });
  it('does not spread unknown imported fields into pickup submissions', () => {
    const row = { receiver_name: 'A', password: 'secret', arbitrary: 7 };
    expect(importedPickupToFormItem(row)).not.toHaveProperty('password');
    expect(importedPickupToFormItem(row)).not.toHaveProperty('arbitrary');
  });
  it('appends without mutating existing manual rows and replaces only explicitly', () => {
    const current = [{ receiver_name: 'Manual' }];
    const imported = [{ receiver_name: 'Imported' }];
    expect(mergePickupItems(current, imported, 'append')).toEqual([...current, ...imported]);
    expect(mergePickupItems(current, imported, 'replace')).toEqual(imported);
    expect(current).toEqual([{ receiver_name: 'Manual' }]);
    expect(imported).toEqual([{ receiver_name: 'Imported' }]);
    expect(mergePickupItems(current, imported, 'replace')).not.toBe(imported);
    expect(() => mergePickupItems(current, [], 'replace')).toThrow();
  });
});
