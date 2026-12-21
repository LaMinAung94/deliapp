import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { base64ByteLength, readDataUrlBase64, safeTemplateFilename, validateImportFile, type ImportFile } from './import-helpers';

const PICKER_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'application/csv',
  'text/comma-separated-values',
];

function readWebFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The selected file could not be read. Please select it again.'));
    reader.onabort = () => reject(new Error('Reading the file was cancelled.'));
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') throw new Error('The selected file could not be read.');
        resolve(readDataUrlBase64(reader.result));
      } catch (error) { reject(error); }
    };
    reader.readAsDataURL(file);
  });
}

export async function selectImportFile(maxBytes: number): Promise<ImportFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: PICKER_TYPES, multiple: false, copyToCacheDirectory: true, base64: false });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  let size = asset.size;
  let base64: string;
  if (Platform.OS === 'web') {
    if (!asset.file) throw new Error('This browser did not return a readable file. Please try selecting the file again.');
    size = asset.file.size;
    const error = validateImportFile(asset.name, size, maxBytes);
    if (error) throw new Error(error);
    base64 = await readWebFile(asset.file);
  } else {
    const FileSystem = await import('expo-file-system/legacy');
    try {
      const info = await FileSystem.getInfoAsync(asset.uri);
      if (!info.exists || info.isDirectory) throw new Error('The selected file is no longer available. Please select it again.');
      size = info.size;
      const error = validateImportFile(asset.name, size ?? 0, maxBytes);
      if (error) throw new Error(error);
      base64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.Base64 });
    } finally {
      // DocumentPicker copied this document into our app's cache, not the original file.
      if (FileSystem.cacheDirectory && asset.uri.startsWith(FileSystem.cacheDirectory)) {
        await FileSystem.deleteAsync(asset.uri, { idempotent: true }).catch(() => undefined);
      }
    }
  }
  const actualBytes = base64ByteLength(base64);
  const error = validateImportFile(asset.name, Math.max(size ?? 0, actualBytes), maxBytes);
  if (error) throw new Error(error);
  return { filename: asset.name, file_base64: base64, size: actualBytes };
}

export async function downloadImportTemplate(template: { filename: string; mime_type: string; file_base64: string }): Promise<void> {
  const filename = safeTemplateFilename(template.filename);
  base64ByteLength(template.file_base64);
  if (Platform.OS === 'web') {
    // Browser-only globals stay behind the platform boundary for native/SSR safety.
    const binary = atob(template.file_base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const blob = new Blob([bytes], { type: template.mime_type || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    try {
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
    } finally {
      anchor.remove();
      // Allow the browser's download to begin before revoking the object URL.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return;
  }
  const FileSystem = await import('expo-file-system/legacy');
  const Sharing = await import('expo-sharing');
  if (!FileSystem.cacheDirectory) throw new Error('Template storage is not available on this device.');
  if (!await Sharing.isAvailableAsync()) throw new Error('Sharing is not available on this device. Download the template from the web app instead.');
  const directory = `${FileSystem.cacheDirectory}excel-template-${Date.now()}/`;
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  try {
    const uri = `${directory}${filename}`;
    await FileSystem.writeAsStringAsync(uri, template.file_base64, { encoding: FileSystem.EncodingType.Base64 });
    await Sharing.shareAsync(uri, { mimeType: template.mime_type, dialogTitle: 'Save import template', UTI: filename.toLowerCase().endsWith('.csv') ? 'public.comma-separated-values-text' : 'org.openxmlformats.spreadsheetml.sheet' });
  } finally {
    await FileSystem.deleteAsync(directory, { idempotent: true }).catch(() => undefined);
  }
}
