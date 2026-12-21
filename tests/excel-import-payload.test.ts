import { describe, expect, it } from 'vitest';
import { buildImportPayload } from '../components/import/import-helpers';
const file = { filename: 'import.xlsx', file_base64: 'eA==', size: 1 };
describe('server import payload contract', () => {
  it('sends update_existing only for staff imports', () => {
    for (const type of ['staff_courier', 'staff_backoffice'] as const) {
      expect(buildImportPayload(type, file, 12, true).update_existing).toBe(true);
      expect(buildImportPayload(type, file, 12, false).update_existing).toBe(false);
    }
    for (const type of ['provider_settings', 'pickup_items'] as const) {
      const payload = buildImportPayload(type, file, 12, true);
      expect(payload).not.toHaveProperty('update_existing');
      expect(payload).toEqual({ import_type: type, filename: file.filename, file_base64: file.file_base64, company_id: 12 });
    }
  });
});
