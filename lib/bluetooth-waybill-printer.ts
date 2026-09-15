import { Platform } from 'react-native';
import { BluetoothEscposPrinter, BluetoothManager } from 'react-native-bluetooth-escpos-printer';
import type { Waybill } from '@/shared/types';

export type BluetoothDevice = { name?: string; address: string };

function parseDevice(value: unknown): BluetoothDevice | null {
  if (!value) return null;
  if (typeof value === 'object') {
    const item = value as Record<string, unknown>;
    return item.address ? { name: String(item.name || item.deviceName || 'Bluetooth printer'), address: String(item.address) } : null;
  }
  try { return parseDevice(JSON.parse(String(value))); } catch { return null; }
}

export async function scanBluetoothPrinters(): Promise<BluetoothDevice[]> {
  if (Platform.OS !== 'android') throw new Error('Bluetooth thermal printing is currently supported on Android only.');
  const raw = await BluetoothManager.scanDevices();
  const result = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const entries = [...(result?.paired || []), ...(result?.found || [])];
  const devices = entries.map(parseDevice).filter((device): device is BluetoothDevice => !!device);
  return devices.filter((device, index) => devices.findIndex((item) => item.address === device.address) === index);
}

export async function connectBluetoothPrinter(address: string) {
  if (Platform.OS !== 'android') throw new Error('Bluetooth thermal printing is currently supported on Android only.');
  await BluetoothManager.connect(address);
}

function line(label: string, value?: string | number | null) { return `${label}: ${value == null || value === '' ? '-' : value}\n`; }

export async function printWaybill(waybill: Waybill) {
  if (Platform.OS !== 'android') throw new Error('Bluetooth thermal printing is currently supported on Android only.');
  await BluetoothEscposPrinter.printerInit();
  await BluetoothEscposPrinter.printerAlign(BluetoothEscposPrinter.ALIGN.CENTER);
  await BluetoothEscposPrinter.setBlob(1);
  await BluetoothEscposPrinter.printText('AOK LOGISTICS\n', { encoding: 'GBK', widthtimes: 2, heigthTimes: 2 });
  await BluetoothEscposPrinter.setBlob(0);
  await BluetoothEscposPrinter.printText('WAYBILL\n\n', {});
  await BluetoothEscposPrinter.printerAlign(BluetoothEscposPrinter.ALIGN.LEFT);
  await BluetoothEscposPrinter.printText(line('No', waybill.name), {});
  await BluetoothEscposPrinter.printText(line('Date', waybill.waybill_date), {});
  await BluetoothEscposPrinter.printText(line('From', waybill.sender_city_id?.name), {});
  await BluetoothEscposPrinter.printText(line('To', waybill.receiver_city_id?.name), {});
  await BluetoothEscposPrinter.printText(line('Sender', waybill.sender_id?.name), {});
  await BluetoothEscposPrinter.printText(line('Receiver', waybill.receiver_id?.name), {});
  await BluetoothEscposPrinter.printText(line('Weight', waybill.weight ? `${waybill.weight} kg` : null), {});
  await BluetoothEscposPrinter.printText(line('COD', waybill.cod?.toLocaleString()), {});
  await BluetoothEscposPrinter.printText(line('Status', waybill.state), {});
  await BluetoothEscposPrinter.printText('------------------------------\n', {});
  await BluetoothEscposPrinter.printerAlign(BluetoothEscposPrinter.ALIGN.CENTER);
  await BluetoothEscposPrinter.printText('Handle with care\n\n\n', {});
  await BluetoothEscposPrinter.printAndFeed(3);
}
