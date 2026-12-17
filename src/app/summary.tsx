import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';

import { Button, colors, Medal, navy, num, Screen, styles } from '../ui';
import { formatClock } from '../workout/input';
import { MuscleMap } from '../workout/MuscleMap';
import { muscleLevels } from '../workout/profile';
import { confirmCancel } from '../workout/confirm';
import { recordParts } from '../workout/records';
import { backupToDrive } from '../workout/backupDrive';
import { clearWorkoutNotifications } from '../workout/notify';
import { finishPlan } from '../workout/sets';
import {
  activeWorkout,
  exerciseTitle,
  finishWorkout,
  getRoutine,
  recordBadges,
  replaceRoutineItems,
  routineUpdateFor,
  saveAsRoutine,
  updateWorkout,
  useQuery,
  type Workout,
  workoutItems,
} from '../workout/store';
import { workoutTotals } from '../workout/volume';

// Kết thúc buổi: thời lượng, khối lượng, số set, bài và nhóm cơ đã tập, kỷ lục mới; lưu hoặc hủy.
export default function Summary() {
  const workout = useQuery(activeWorkout);
  if (!workout) return null;
  return <SummaryOf workout={workout} />;
}

function SummaryOf({ workout }: { workout: Workout }) {
  const items = useQuery(() => workoutItems(workout), [workout]);
  const [now] = useState(Date.now());
  const totals = workoutTotals(items);
  // Bài theo thứ tự đã tập, số set không tính khởi động (như màn Hồ sơ).
  const done = items.map((i) => ({ exercise: i.exercise, sets: i.sets.filter((s) => s.completed && s.setType !== 'warmup').length })).filter((e) => e.sets > 0);
  const badges = useQuery(() => recordBadges(workout, items), [workout, items]);
  const records = items.flatMap((item, i) =>
    item.sets.flatMap((set, j) => recordParts(badges[i][j], set, item.exercise).map(([label, value]) => ({ key: set.id + label, title: exerciseTitle(item.exercise), label, value }))),
  );
  const home = () => router.dismissTo('/');

  const commit = (after?: () => void) => {
    after?.();
    finishWorkout(workout, items);
    clearWorkoutNotifications();
    home();
    backupToDrive('workout');
  };

  // Buổi từ routine mà lệch khỏi routine thì hỏi cập nhật routine như Hevy (hỏi trước khi lưu, vì lưu xong màn này đóng).
  const save = (asRoutine = false) => {
    if (!finishPlan(items.flatMap((i) => i.sets)).canSave) {
      return Alert.alert('Chưa có set nào xong', 'Đánh dấu xong ít nhất một set để lưu, hoặc hủy buổi tập.');
    }
    if (asRoutine) return commit(() => saveAsRoutine(workout, items));
    const update = routineUpdateFor(workout, items);
    if (!update) return commit();
    Alert.alert(`Cập nhật routine «${getRoutine(workout.routineId!)!.name}»?`, 'Buổi này khác routine về bài, số set hoặc thời gian nghỉ. Cập nhật để lần sau bắt đầu theo buổi này.', [
      { text: 'Giữ nguyên', onPress: () => commit() },
      { text: 'Cập nhật', onPress: () => commit(() => replaceRoutineItems(workout.routineId!, update)) },
    ]);
  };

  return (
    <Screen back title="Kết thúc buổi">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Tên buổi tập</Text>
        <TextInput defaultValue={workout.name} onChangeText={(name) => name.trim() && updateWorkout(workout.id, { name: name.trim() })} style={styles.input} />
        <View style={{ flexDirection: 'row', paddingVertical: 20 }}>
          <Stat value={formatClock(Math.floor((now - workout.startedAt) / 1000))} label="Thời lượng" />
          <Stat value={Math.round(totals.volume).toLocaleString('vi-VN')} label="Khối lượng (kg)" />
          <Stat value={String(totals.doneSets)} label="Set" />
        </View>
        {done.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 12, backgroundColor: navy.card, borderColor: navy.line, borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 20 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700', marginBottom: 4 }}>{workout.name}</Text>
              {done.map(({ exercise, sets }, n) => (
                <Text key={n} style={{ color: colors.text, fontSize: 15 }}>
                  <Text style={[{ color: navy.number, fontWeight: '700' }, num]}>{sets}× </Text>
                  {exerciseTitle(exercise)}
                </Text>
              ))}
            </View>
            <MuscleMap levels={muscleLevels(done)} width={64} gap={8} vertical />
          </View>
        )}
        {done.length > 0 && (
          <Text style={{ color: navy.muted, fontSize: 11, textAlign: 'center', marginTop: -12, marginBottom: 20 }}>Mô hình cơ: Z-Anatomy và BodyParts3D, CC BY-SA 4.0. Đã dựng thành ảnh.</Text>
        )}
        {records.length > 0 && (
          <View style={{ backgroundColor: colors.warnCard, borderColor: colors.warnLine, borderWidth: 1, borderRadius: 12, padding: 14, gap: 8, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Medal size={28} />
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>{records.length} kỷ lục mới</Text>
            </View>
            {records.map((r) => (
              <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10, borderTopWidth: 1, borderTopColor: colors.warnBg, paddingTop: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '500' }}>{r.title}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>{r.label}</Text>
                </View>
                <Text style={[{ color: colors.yellow, fontSize: 20, fontWeight: '600' }, num]}>{r.value}</Text>
              </View>
            ))}
          </View>
        )}
        <Text style={styles.label}>Ghi chú</Text>
        <TextInput
          defaultValue={workout.notes ?? ''}
          onChangeText={(notes) => updateWorkout(workout.id, { notes: notes || null })}
          multiline
          style={[styles.input, { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }]}
        />
        <Button kind="primary" label="Lưu buổi tập" onPress={() => save()} style={{ marginTop: 32 }} />
        <Button label="Lưu thành routine mới" onPress={() => save(true)} style={{ marginTop: 8 }} />
        <Button kind="danger" label="Hủy buổi tập" onPress={() => confirmCancel(workout, home)} style={{ marginTop: 8 }} />
      </ScrollView>
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[{ color: colors.text, fontSize: 28, fontWeight: '600' }, num]}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 13 }}>{label}</Text>
    </View>
  );
}
