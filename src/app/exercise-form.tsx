import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { type Equipment, equipment, type ExerciseType, exerciseTypes, type Muscle, muscles } from '../db/catalog';
import { Button, Chip, colors, num, Screen, Sheet, styles } from '../ui';
import { formatClock } from '../workout/input';
import { defaultRest, deleteExercise, type ExerciseInput, exerciseHasSets, getExercise, saveExercise } from '../workout/store';

type Picker = 'equipment' | 'type' | 'primary' | 'secondary' | null;

// Thêm hoặc sửa bài tự tạo và bài nhập. Bài đã có set thì khóa loại bài và số quả tạ (Q15).
// Bài nhập (free-exercise-db) chỉ sửa nhóm cơ, số quả và nghỉ; không xóa vì seed sẽ chèn lại.
export default function ExerciseForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [initial] = useState(() => (id ? getExercise(id) : undefined));
  const locked = !!id && exerciseHasSets(id);
  const imported = initial?.source === 'import';
  const importedNote = 'Bài từ bộ dữ liệu free-exercise-db chỉ sửa được nhóm cơ, số quả và thời gian nghỉ.';
  const [form, setForm] = useState<ExerciseInput>(
    initial ?? { name: '', equipment: 'dumbbell', type: 'weightReps', primaryMuscle: 'chest', secondaryMuscles: [], weightCount: 1, restSeconds: null },
  );
  const [pick, setPick] = useState<Picker>(null);
  const set = (patch: Partial<ExerciseInput>) => setForm((f) => ({ ...f, ...patch }));
  const rest = form.restSeconds ?? defaultRest();
  const twoWeights = form.equipment === 'dumbbell' || form.equipment === 'kettlebell';

  const save = () => {
    const name = form.name.trim();
    if (!name) return Alert.alert('Chưa có tên bài', 'Nhập tên bài tiếng Anh, ví dụ Landmine Press.');
    saveExercise(id, { ...form, name, weightCount: twoWeights ? form.weightCount : 1 });
    router.back();
  };
  const remove = () =>
    Alert.alert('Xóa bài này?', 'Bài biến khỏi thư viện, lịch sử các buổi cũ vẫn giữ.', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Xóa bài',
        style: 'destructive',
        onPress: () => {
          deleteExercise(id!);
          router.dismissTo('/exercises');
        },
      },
    ]);

  const options: Record<Exclude<Picker, null>, Record<string, string>> = { equipment, type: exerciseTypes, primary: muscles, secondary: muscles };
  const choose = (key: string) => {
    if (pick === 'equipment') set({ equipment: key as Equipment });
    if (pick === 'type') set({ type: key as ExerciseType });
    if (pick === 'primary') set({ primaryMuscle: key as Muscle, secondaryMuscles: form.secondaryMuscles.filter((m) => m !== key) });
    if (pick === 'secondary') {
      const m = key as Muscle;
      set({ secondaryMuscles: form.secondaryMuscles.includes(m) ? form.secondaryMuscles.filter((x) => x !== m) : [...form.secondaryMuscles, m] });
      return; // chọn nhiều, giữ bảng mở
    }
    setPick(null);
  };

  return (
    <Screen back title={id ? 'Sửa bài tập' : 'Bài tập mới'} right={<Button kind="ghost" label="Lưu" onPress={save} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Tên bài (tiếng Anh)</Text>
        <TextInput
          value={form.name}
          onChangeText={(name) => set({ name })}
          editable={!imported}
          style={[styles.input, imported && { opacity: 0.5 }]}
          placeholder="Landmine Press"
          placeholderTextColor={colors.faint}
        />
        <Field label="Dụng cụ" value={equipment[form.equipment]} onPress={() => setPick('equipment')} locked={imported && importedNote} />
        <Field
          label="Loại bài"
          value={exerciseTypes[form.type]}
          onPress={() => setPick('type')}
          locked={(imported && importedNote) || (locked && 'Bài đã có set; đổi loại sẽ làm các set cũ hiển thị sai.')}
        />
        <Field label="Nhóm cơ chính" value={muscles[form.primaryMuscle]} onPress={() => setPick('primary')} />
        <Field
          label="Nhóm cơ phụ"
          value={form.secondaryMuscles.map((m) => muscles[m]).join(', ') || 'Không có'}
          onPress={() => setPick('secondary')}
        />
        {twoWeights && (
          <>
            <Text style={styles.label}>Số quả tạ dùng cùng lúc</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([1, 2] as const).map((n) => (
                <Chip key={n} label={`${n} quả`} active={form.weightCount === n} onPress={() => !locked && set({ weightCount: n })} />
              ))}
            </View>
            <Text style={{ color: colors.muted, fontSize: 13, marginTop: 6 }}>
              {locked ? 'Đã có set nên không đổi được, để khối lượng các buổi cũ không bị tính lại.' : `Khối lượng set = kg một quả × ${form.weightCount} × số lần`}
            </Text>
          </>
        )}
        <Text style={styles.label}>Thời gian nghỉ mặc định</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Button label="−15" onPress={() => set({ restSeconds: Math.max(0, rest - 15) })} />
          <Text style={[{ color: colors.text, fontSize: 20, fontWeight: '600', minWidth: 64, textAlign: 'center' }, num]}>{formatClock(rest)}</Text>
          <Button label="+15" onPress={() => set({ restSeconds: rest + 15 })} />
        </View>
        {imported && <Text style={{ color: colors.muted, fontSize: 13, marginTop: 24 }}>{importedNote}</Text>}
        {id && !imported && <Button kind="danger" label="Xóa bài này" onPress={remove} style={{ marginTop: 32 }} />}
      </ScrollView>
      <Sheet visible={pick !== null} onClose={() => setPick(null)} title={pick === 'secondary' ? 'Nhóm cơ phụ (chọn nhiều)' : undefined}>
        <ScrollView style={{ maxHeight: 440 }}>
          {pick &&
            Object.entries(options[pick])
              .filter(([key]) => pick !== 'secondary' || key !== form.primaryMuscle)
              .map(([key, label]) => {
                const on =
                  pick === 'secondary'
                    ? form.secondaryMuscles.includes(key as Muscle)
                    : key === { equipment: form.equipment, type: form.type, primary: form.primaryMuscle }[pick];
                return (
                  <Pressable key={key} onPress={() => choose(key)} style={{ minHeight: 48, justifyContent: 'center' }}>
                    <Text style={{ color: on ? colors.accent : colors.text, fontSize: 15 }}>
                      {on && pick === 'secondary' ? '✓ ' : ''}
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
        </ScrollView>
        {pick === 'secondary' && <Button kind="primary" label="Xong" onPress={() => setPick(null)} />}
      </Sheet>
    </Screen>
  );
}

// locked: lý do không đổi được, hiện khi chạm.
function Field({ label, value, onPress, locked }: { label: string; value: string; onPress: () => void; locked?: string | false }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={locked ? () => Alert.alert(`Không đổi được ${label.toLowerCase()}`, locked) : onPress}
        style={[styles.input, { justifyContent: 'center', opacity: locked ? 0.5 : 1 }]}
      >
        <Text style={{ color: colors.text, fontSize: 15 }}>{value}</Text>
      </Pressable>
    </>
  );
}
