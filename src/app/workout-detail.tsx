import { router, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';

import { Button, colors, num, RecordChips, Screen } from '../ui';
import { timeOfDay, workoutDate } from '../workout/history';
import { formatClock } from '../workout/input';
import { previousLabel } from '../workout/previous';
import { recordParts } from '../workout/records';
import { setMarks } from '../workout/sets';
import { deleteWorkout, exerciseTitle, getWorkout, recordBadges, saveAsRoutine, useQuery, type Workout, workoutItems } from '../workout/store';
import { workoutTotals } from '../workout/volume';

// Chi tiết một buổi đã lưu: sửa, xóa, lưu thành routine mới.
export default function WorkoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const workout = useQuery(() => getWorkout(id), [id]);
  if (!workout) return <Screen back title="Không tìm thấy buổi tập" />;
  return <Detail workout={workout} />;
}

function Detail({ workout }: { workout: Workout }) {
  // Chỉ hiện set đã xong; set chưa xong chỉ còn khi đang sửa dở.
  const items = useQuery(() => workoutItems(workout), [workout])
    .map((i) => ({ ...i, sets: i.sets.filter((s) => s.completed) }))
    .filter((i) => i.sets.length > 0);
  const totals = workoutTotals(items);
  // Huy hiệu so với các buổi bắt đầu trước buổi này, như lúc đang tập.
  const badges = recordBadges(workout, items);
  const end = workout.endedAt ?? workout.startedAt;

  const remove = () =>
    Alert.alert('Xóa buổi tập?', 'Buổi này và các set đã ghi sẽ bị xóa khỏi lịch sử.', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Xóa buổi',
        style: 'destructive',
        onPress: () => {
          deleteWorkout(workout.id);
          router.back();
        },
      },
    ]);

  const toRoutine = () => {
    const id = saveAsRoutine(workout, items);
    router.push({ pathname: '/routine-edit', params: { id } });
  };

  return (
    <Screen back title={workout.name} right={<Button kind="ghost" label="Sửa" onPress={() => router.push({ pathname: '/workout', params: { id: workout.id } })} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
        <Text style={[{ color: colors.muted }, num]}>
          {workoutDate(workout.startedAt)}, {timeOfDay(workout.startedAt)} đến {timeOfDay(end)}
        </Text>
        <View style={{ flexDirection: 'row', paddingVertical: 8 }}>
          <Stat value={formatClock(Math.floor((end - workout.startedAt) / 1000))} label="Thời lượng" />
          <Stat value={Math.round(totals.volume).toLocaleString('vi-VN')} label="Khối lượng (kg)" />
          <Stat value={String(totals.doneSets)} label="Set" />
        </View>
        {workout.notes ? <Text style={{ color: colors.text }}>{workout.notes}</Text> : null}
        {items.map((item, n) => {
          const marks = setMarks(item.sets.map((s) => s.setType));
          return (
            <View key={item.id} style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 14, gap: 4 }}>
              <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 4 }}>{exerciseTitle(item.exercise)}</Text>
              {item.sets.map((s, i) => (
                <View key={s.id}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 28, gap: 8 }}>
                    <Text style={[{ color: markColor[s.setType], width: 28, fontSize: 15, fontWeight: '700' }, num]}>{marks[i]}</Text>
                    <Text style={[{ color: colors.text, fontSize: 17, fontWeight: '600' }, num]}>{previousLabel(s, item.exercise.type)}</Text>
                  </View>
                  {badges[n][i].length > 0 && <RecordChips parts={recordParts(badges[n][i], s, item.exercise)} style={{ marginLeft: 36, marginBottom: 6 }} />}
                </View>
              ))}
            </View>
          );
        })}
        <Button label="Lưu thành routine mới" onPress={toRoutine} style={{ marginTop: 12 }} />
        <Button kind="danger" label="Xóa buổi tập" onPress={remove} />
      </ScrollView>
    </Screen>
  );
}

const markColor = { normal: colors.muted, warmup: colors.yellow, drop: '#7FADFF', failure: colors.red };

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[{ color: colors.text, fontSize: 24, fontWeight: '600' }, num]}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 13 }}>{label}</Text>
    </View>
  );
}
