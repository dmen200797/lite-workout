import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Button, colors, IconButton, Row, Screen } from '../ui';
import { confirmRemove } from '../workout/confirm';
import { exerciseTitle, getWorkout, moveItem, useQuery, workoutItems } from '../workout/store';

// shortcut: đổi thứ tự bằng nút lên/xuống thay vì kéo thả như bản thiết kế, vì kéo thả cần thêm thư viện cử chỉ.
export default function Reorder() {
  const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
  const items = useQuery(() => {
    const w = getWorkout(workoutId);
    return w ? workoutItems(w) : [];
  }, [workoutId]);

  return (
    <Screen back title="Sắp xếp bài" right={<Button kind="ghost" label="Xong" onPress={() => router.back()} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }}>
        <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 8 }}>Bỏ bài sẽ xóa các set đã ghi của bài đó.</Text>
        {items.map((item, index) => (
          <Row
            key={item.id}
            title={exerciseTitle(item.exercise)}
            subtitle={`${item.sets.filter((s) => s.completed).length}/${item.sets.length} set đã xong`}
            right={
              <View style={{ flexDirection: 'row' }}>
                <IconButton label="Lên" glyph="↑" color={index === 0 ? colors.faint : colors.text} onPress={() => moveItem(items, index, -1)} />
                <IconButton
                  label="Xuống"
                  glyph="↓"
                  color={index === items.length - 1 ? colors.faint : colors.text}
                  onPress={() => moveItem(items, index, 1)}
                />
                <IconButton label="Bỏ bài" glyph="×" color={colors.red} onPress={() => confirmRemove(item)} />
              </View>
            }
          />
        ))}
      </ScrollView>
    </Screen>
  );
}
