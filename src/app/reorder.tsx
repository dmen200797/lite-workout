import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { DragList } from '../dragList';
import { Button, colors, IconButton, Row, Screen } from '../ui';
import { confirmRemove } from '../workout/confirm';
import { exerciseTitle, getWorkout, moveItem, useQuery, workoutItems } from '../workout/store';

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
        <DragList
          data={items}
          keyOf={(item) => item.id}
          onMove={(from, to) => moveItem(items, from, to)}
          renderItem={(item, _index, handle) => (
            <Row
              title={exerciseTitle(item.exercise)}
              subtitle={`${item.sets.filter((s) => s.completed).length}/${item.sets.length} set đã xong`}
              right={
                <View style={{ flexDirection: 'row' }}>
                  <IconButton label="Bỏ bài" glyph="×" color={colors.red} onPress={() => confirmRemove(item)} />
                  {handle}
                </View>
              }
            />
          )}
        />
      </ScrollView>
    </Screen>
  );
}
