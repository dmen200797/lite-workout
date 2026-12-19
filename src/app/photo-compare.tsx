import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { colors, num, Row, Screen, Segmented, Sheet } from '../ui';
import { type Angle, ANGLES, dateLabel, measureText } from '../workout/measurements';
import { Thumb } from '../workout/PhotoView';
import { type Measurement, measurementList, useQuery } from '../workout/store';

// So sánh ảnh hai lần ghi cùng một góc, đặt cạnh nhau. Mặc định lần có ảnh cũ nhất và mới nhất.
export default function PhotoCompare() {
  const entries = useQuery(() => measurementList().filter((e) => e.photos.length > 0));
  const [angle, setAngle] = useState<Angle>('front');
  const [ids, setIds] = useState<[string | undefined, string | undefined]>([entries.at(-1)?.id, entries[0]?.id]);
  const [choosing, setChoosing] = useState<0 | 1 | null>(null);
  const side = (i: 0 | 1) => entries.find((e) => e.id === ids[i]) ?? (i === 0 ? entries.at(-1) : entries[0]);

  return (
    <Screen back title="So sánh ảnh">
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <Segmented options={ANGLES.map(({ angle: a, label }) => [a, label] as [Angle, string])} value={angle} onChange={setAngle} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {([0, 1] as const).map((i) => (
            <Side key={i} entry={side(i)} angle={angle} onChoose={() => setChoosing(i)} />
          ))}
        </View>
      </View>
      <Sheet visible={choosing !== null} onClose={() => setChoosing(null)} title="Chọn lần ghi">
        <ScrollView style={{ maxHeight: 480 }}>
          {entries.map((e) => (
            <Row
              key={e.id}
              title={dateLabel(e.date)}
              subtitle={ANGLES.filter(({ angle: a }) => e.photos.some((p) => p.angle === a))
                .map(({ label }) => label)
                .join(', ')}
              onPress={() => {
                setIds((cur) => (choosing === 0 ? [e.id, cur[1]] : [cur[0], e.id]));
                setChoosing(null);
              }}
            />
          ))}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

function Side({ entry, angle, onChoose }: { entry: Measurement | undefined; angle: Angle; onChoose: () => void }) {
  const photo = entry?.photos.find((p) => p.angle === angle);
  return (
    <View style={{ flex: 1, gap: 6 }}>
      {photo ? (
        <Thumb fileName={photo.fileName} width="100%" />
      ) : (
        <View style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 6, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.muted, fontSize: 13 }}>Không có ảnh góc này</Text>
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Đổi lần ghi" onPress={onChoose} style={{ alignItems: 'center', paddingVertical: 6 }}>
        <Text style={{ color: colors.accent, fontWeight: '600' }}>{entry ? dateLabel(entry.date) : 'Chọn lần ghi'} ▾</Text>
        {entry?.weightKg != null && <Text style={[{ color: colors.muted, fontSize: 13 }, num]}>{measureText('weightKg', entry.weightKg)}</Text>}
      </Pressable>
    </View>
  );
}
