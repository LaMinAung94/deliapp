import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('react-native-bluetooth-escpos-printer', () => { throw new Error('Native module must not load on web'); });
import { scanBluetoothPrinters, connectBluetoothPrinter, printWaybill } from '../lib/bluetooth-waybill-printer';
import type { Waybill } from '../shared/types';

describe('Bluetooth native boundary', () => {
  it('can import the module on web without loading Android native code', async () => {
    await expect(scanBluetoothPrinters()).rejects.toThrow('Android only');
    await expect(connectBluetoothPrinter('00:11')).rejects.toThrow('Android only');
    await expect(printWaybill({} as Waybill)).rejects.toThrow('Android only');
  });
});
