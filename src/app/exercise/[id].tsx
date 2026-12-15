import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { equipment, muscles } from '../../db/catalog';
import { Button, colors, num, Screen, styles } from '../../ui';
import { previousLabel } from '../../workout/previous';
import { setMarks } from '../../workout/sets';
import { exerciseTitle, getExercise, pastWorkouts, setExerciseHidden, useQuery } from '../../workout/store';

// Chi tiết bài. Giai đoạn 2 chỉ có danh sách các lần tập; kỷ lục và biểu đồ ở giai đoạn 4.
export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = useQuery(() => getExercise(id), [id]);
  const history = useQuery(() => pastWorkouts([id]).get(id) ?? [], [id]);
  if (!exercise) return <Screen back title="Không tìm thấy bài" />;

  const secondary = exercise.secondaryMuscles.map((m) => muscles[m]).join(', ');
  return (
    <Screen
      back
      title={exerciseTitle(exercise)}
      right={exercise.source === 'user' && <Button kind="ghost" label="Sửa" onPress={() => router.push({ pathname: '/exercise-form', params: { id } })} />}
    >
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 4 }}>
        <Text style={{ color: colors.muted }}>
          {equipment[exercise.equipment]}, {muscles[exercise.primaryMuscle]}
          {secondary ? `, phụ: ${secondary}` : ''}
        </Text>
        <Button
          kind="secondary"
          style={{ alignSelf: 'flex-start', marginTop: 12, minHeight: 40 }}
          label={exercise.isHidden ? 'Hiện lại trong thư viện' : 'Ẩn khỏi thư viện'}
          onPress={() => setExerciseHidden(id, !exercise.isHidden)}
        />
        <Text style={[styles.label, { marginTop: 24 }]}>Các lần tập</Text>
        {history.length === 0 && <Text style={{ color: colors.muted }}>Chưa tập bài này lần nào.</Text>}
        {history.map((w) => {
          const marks = setMarks(w.sets.map((s) => s.setType));
          return (
          <View key={w.endedAt} style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 8, gap: 4 }}>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{new Date(w.endedAt).toLocaleDateString('vi-VN')}</Text>
            {w.sets.map((s, i) => (
              <Text key={i} style={[{ color: colors.muted }, num]}>
                {marks[i]}. {previousLabel(s, exercise.type)}
              </Text>
            ))}
          </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
