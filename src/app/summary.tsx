import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';

import { Button, colors, num, Screen, styles } from '../ui';
import { formatClock } from '../workout/input';
import { confirmCancel } from '../workout/confirm';
import { clearWorkoutNotifications } from '../workout/notify';
import { activeWorkout, finishWorkout, updateWorkout, useQuery, type Workout, workoutItems } from '../workout/store';
import { workoutTotals } from '../workout/volume';

// Kết thúc buổi. Giai đoạn 2 chưa có kỷ lục và "Lưu thành routine mới".
export default function Summary() {
  const workout = useQuery(activeWorkout);
  if (!workout) return null;
  return <SummaryOf workout={workout} />;
}

function SummaryOf({ workout }: { workout: Workout }) {
  const items = useQuery(() => workoutItems(workout), [workout]);
  const [now] = useState(Date.now());
  const totals = workoutTotals(items);
  const home = () => router.dismissTo('/');

  const save = () => {
    if (!finishWorkout(workout, items)) {
      return Alert.alert('Chưa có set nào xong', 'Đánh dấu xong ít nhất một set để lưu, hoặc hủy buổi tập.');
    }
    clearWorkoutNotifications();
    home();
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
        <Text style={styles.label}>Ghi chú</Text>
        <TextInput
          defaultValue={workout.notes ?? ''}
          onChangeText={(notes) => updateWorkout(workout.id, { notes: notes || null })}
          multiline
          style={[styles.input, { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }]}
        />
        <Button kind="primary" label="Lưu buổi tập" onPress={save} style={{ marginTop: 32 }} />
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
