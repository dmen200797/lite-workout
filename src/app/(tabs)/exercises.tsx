import { router } from 'expo-router';

import { Button, Screen } from '../../ui';
import { ExerciseList } from '../../workout/ExerciseList';

export default function Exercises() {
  return (
    <Screen title="Bài tập" right={<Button kind="ghost" label="Tạo bài" onPress={() => router.push('/exercise-form')} />}>
      <ExerciseList showHidden onPress={(e) => router.push({ pathname: '/exercise/[id]', params: { id: e.id } })} />
    </Screen>
  );
}
