import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Screen } from '../ui';
import { ExerciseList } from '../workout/ExerciseList';
import { addExercises, addRoutineExercises, getWorkout } from '../workout/store';

// Chọn nhiều bài rồi thêm vào buổi tập (Q18) hoặc vào routine.
export default function AddExercise() {
  const { workoutId, routineId } = useLocalSearchParams<{ workoutId?: string; routineId?: string }>();
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const add = () => {
    const workout = workoutId ? getWorkout(workoutId) : undefined;
    if (workout) addExercises(workout, selected);
    if (routineId) addRoutineExercises(routineId, selected);
    router.back();
  };

  return (
    <Screen back title="Thêm bài tập" right={<Button kind="ghost" label="Tạo bài" onPress={() => router.push('/exercise-form')} />}>
      <ExerciseList selected={new Set(selected)} onPress={(e) => toggle(e.id)} />
      {selected.length > 0 && (
        <SafeAreaView edges={['bottom']} style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
          <View>
            <Button kind="primary" label={`Thêm ${selected.length} bài`} onPress={add} />
          </View>
        </SafeAreaView>
      )}
    </Screen>
  );
}
