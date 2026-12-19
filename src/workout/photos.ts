import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

import { resizeTo } from './measurements.ts';

// File ảnh tiến độ: bộ nhớ riêng của app (photos/<uuid>.jpg), không hiện trong thư viện ảnh của máy.

const photoDir = () => new Directory(Paths.document, 'photos');
export const photoFile = (name: string) => new File(Paths.document, 'photos', name);

// Chụp hoặc chọn ảnh rồi nén về cạnh dài 1080 px; trả uri tạm trong cache, null nếu bấm hủy.
export async function pickPhoto(source: 'camera' | 'library'): Promise<string | null> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Chưa có quyền camera', 'Cho Lite dùng camera trong Cài đặt của máy, hoặc chọn ảnh có sẵn.');
        return null;
      }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (res.canceled) return null;
    const { uri, width, height } = res.assets[0];
    const ctx = ImageManipulator.manipulate(uri);
    const size = resizeTo(width, height);
    if (size) ctx.resize(size);
    const out = await (await ctx.renderAsync()).saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
    return out.uri;
  } catch (e) {
    Alert.alert('Không lấy được ảnh', (e as Error).message);
    return null;
  }
}

// Chuyển ảnh tạm vào thư mục ảnh; trả tên file để ghi vào bảng progressPhotos.
export async function keepPhoto(tempUri: string): Promise<string> {
  const dir = photoDir();
  if (!dir.exists) dir.create({ intermediates: true });
  const name = `${randomUUID()}.jpg`;
  await new File(tempUri).move(photoFile(name));
  return name;
}

export function deletePhotoFile(name: string) {
  const f = photoFile(name);
  if (f.exists) f.delete();
}
