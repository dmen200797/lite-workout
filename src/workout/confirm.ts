import { Alert } from 'react-native';

import { clearWorkoutNotifications } from './notify';
import { cancelWorkout, exerciseTitle, removeItem, type Workout, type WorkoutItem } from './store';

// Bỏ bài: chỉ hỏi khi bài đã có set xong (Q22).
export function confirmRemove(item: WorkoutItem, done?: () => void) {
  const remove = () => {
    removeItem(item);
    done?.();
  };
  if (!item.sets.some((s) => s.completed)) return remove();
  Alert.alert(`Bỏ ${exerciseTitle(item.exercise)}?`, 'Các set đã ghi của bài này sẽ bị xóa.', [
    { text: 'Không', style: 'cancel' },
    { text: 'Bỏ bài', style: 'destructive', onPress: remove },
  ]);
}

export function confirmCancel(workout: Workout, after?: () => void) {
  Alert.alert('Hủy buổi tập?', 'Mọi set đã ghi trong buổi này sẽ bị xóa.', [
    { text: 'Không', style: 'cancel' },
    {
      text: 'Hủy buổi',
      style: 'destructive',
      onPress: () => {
        cancelWorkout(workout);
        clearWorkoutNotifications();
        after?.();
      },
    },
  ]);
}
