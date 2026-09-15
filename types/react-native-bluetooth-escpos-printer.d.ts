declare module 'react-native-bluetooth-escpos-printer' {
  export const BluetoothManager: {
    isBluetoothEnabled(): Promise<boolean>;
    enableBluetooth(): Promise<string[]>;
    scanDevices(): Promise<string>;
    connect(address: string): Promise<void>;
    unpair(address: string): Promise<void>;
  };
  export const BluetoothEscposPrinter: {
    ALIGN: { LEFT: number; CENTER: number; RIGHT: number };
    printerInit(): Promise<void>;
    printerAlign(align: number): Promise<void>;
    setBlob(weight: number): Promise<void>;
    printText(text: string, options?: Record<string, unknown>): Promise<void>;
    printQRCode(content: string, size: number, correctionLevel: number): Promise<void>;
    printAndFeed(lines: number): Promise<void>;
  };
}
