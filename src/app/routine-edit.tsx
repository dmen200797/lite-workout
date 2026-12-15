import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { Button, colors, IconButton, num, Row, Screen, Sheet, styles } from '../ui';
import { formatClock } from '../workout/input';
import { resolveRestSeconds } from '../workout/rest';
import {
  defaultRest,
  deleteRoutine,
  exerciseTitle,
  getRoutine,
  moveRoutineRow,
  removeRoutineRow,
  routineRows,
  type RoutineRow,
  updateRoutine,
  updateRoutineRow,
  useQuery,
} from '../workout/store';

// Sửa routine: mọi thay đổi ghi ngay xuống SQLite, "Xong" chỉ đóng màn.
export default function RoutineEdit() {
  const { id, new: isNew } = useLocalSearchParams<{ id: string; new?: string }>();
  const routine = useQuery(() => getRoutine(id), [id]);
  const rows = useQuery(() => routineRows(id), [id]);
  const [editing, setEditing] = useState<RoutineRow | null>(null);

  // Routine mới tạo mà rời màn khi chưa thêm bài nào thì bỏ luôn.
  useEffect(
    () => () => {
      if (isNew && routineRows(id).length === 0) deleteRoutine(id);
    },
    [id, isNew],
  );

  if (!routine) return <Screen back title="Không tìm thấy routine" />;

  return (
    <Screen back title={isNew ? 'Routine mới' : 'Sửa routine'} right={<Button kind="ghost" label="Xong" onPress={() => router.back()} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Tên routine</Text>
        <TextInput
          defaultValue={routine.name}
          selectTextOnFocus={!!isNew}
          onChangeText={(name) => name.trim() && updateRoutine(id, { name: name.trim() })}
          style={styles.input}
        />
        <Text style={styles.label}>Ghi chú</Text>
        <TextInput
          defaultValue={routine.notes ?? ''}
          onChangeText={(notes) => updateRoutine(id, { notes: notes || null })}
          multiline
          style={[styles.input, { minHeight: 72, textAlignVertical: 'top', paddingTop: 12 }]}
        />
        <Text style={[styles.label, { marginTop: 24 }]}>Bài tập</Text>
        {rows.map((row, index) => (
          <Row
            key={row.id}
            title={exerciseTitle(row.exercise)}
            subtitle={`${row.targetSets} set, nghỉ ${formatClock(resolveRestSeconds([row.restSeconds, row.exercise.restSeconds], defaultRest()))}`}
            onPress={() => setEditing(row)}
            right={
              <View style={{ flexDirection: 'row' }}>
                <IconButton label="Lên" glyph="↑" color={index === 0 ? colors.faint : colors.text} onPress={() => moveRoutineRow(rows, index, -1)} />
                <IconButton label="Xuống" glyph="↓" color={index === rows.length - 1 ? colors.faint : colors.text} onPress={() => moveRoutineRow(rows, index, 1)} />
                <IconButton label="Bỏ bài" glyph="×" color={colors.red} onPress={() => removeRoutineRow(row.id)} />
              </View>
            }
          />
        ))}
        <Button label="Thêm bài tập" style={{ marginTop: 16 }} onPress={() => router.push({ pathname: '/add-exercise', params: { routineId: id } })} />
      </ScrollView>
      {editing && <RowEditor row={editing} onClose={() => setEditing(null)} />}
    </Screen>
  );
}

// Số set dự kiến và thời gian nghỉ riêng của một bài trong routine.
function RowEditor({ row, onClose }: { row: RoutineRow; onClose: () => void }) {
  const [sets, setSets] = useState(row.targetSets);
  const [rest, setRest] = useState<number | null>(row.restSeconds);
  const fallback = resolveRestSeconds([row.exercise.restSeconds], defaultRest());
  const shown = rest ?? fallback;
  return (
    <Sheet visible onClose={onClose} title={exerciseTitle(row.exercise)}>
      <Stepper label="Số set dự kiến" value={String(sets)} onMinus={() => setSets((n) => Math.max(1, n - 1))} onPlus={() => setSets((n) => n + 1)} />
      <Stepper label="Nghỉ sau mỗi set" value={formatClock(shown)} onMinus={() => setRest(Math.max(0, shown - 15))} onPlus={() => setRest(shown + 15)} />
      <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center', marginBottom: 8 }}>
        {rest === null ? 'Đang theo thời gian nghỉ của bài tập.' : 'Thời gian nghỉ riêng trong routine này.'}
      </Text>
      {rest !== null && <Button kind="ghost" label="Theo thời gian nghỉ của bài tập" onPress={() => setRest(null)} />}
      <Button
        kind="primary"
        label="Lưu"
        onPress={() => {
          updateRoutineRow(row.id, { targetSets: sets, restSeconds: rest });
          onClose();
        }}
      />
    </Sheet>
  );
}

function Stepper({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={{ paddingVertical: 8 }}>
      <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Button label="−" onPress={onMinus} style={{ minWidth: 56 }} />
        <Text style={[{ color: colors.text, fontSize: 30, fontWeight: '600', minWidth: 90, textAlign: 'center' }, num]}>{value}</Text>
        <Button label="+" onPress={onPlus} style={{ minWidth: 56 }} />
      </View>
    </View>
  );
}
