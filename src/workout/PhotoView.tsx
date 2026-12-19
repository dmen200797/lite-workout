import { Image, Text, View } from 'react-native';

import { colors } from '../ui';
import { photoFile } from './photos';

// Ảnh tiến độ khung 3:4. Ảnh có dòng mà chưa có file trên máy (vd. nhập từ file JSON) thì hiện ô xám.
export function Thumb({ fileName, uri, width }: { fileName?: string; uri?: string; width: number | `${number}%` }) {
  const file = fileName ? photoFile(fileName) : null;
  const src = uri ?? (file?.exists ? file.uri : null);
  const box = { width, aspectRatio: 3 / 4, borderRadius: 6 } as const;
  return src ? (
    <Image source={{ uri: src }} style={box} resizeMode="cover" />
  ) : (
    <View style={[box, { backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', padding: 4 }]}>
      {typeof width !== 'number' || width > 80 ? <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>Ảnh chưa có trên máy</Text> : null}
    </View>
  );
}
