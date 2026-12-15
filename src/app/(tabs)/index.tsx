import { router } from 'expo-router';
import { useEffect } from 'react';
import { Alert, Text, View } from 'react-native';

import { Button, colors, num, Screen } from '../../ui';
import { formatClock } from '../../workout/input';
import { clearWorkoutNotifications } from '../../workout/notify';
import { activeWorkout, cancelWorkout, getSetting, startWorkout, useQuery } from '../../workout/store';

let resumed = false;

export default function Start() {
  const active = useQuery(activeWorkout);

  // Mở lại app thì về đúng buổi đang dở.
  useEffect(() => {
    if (resumed) return;
    resumed = true;
    if (activeWorkout()) router.push('/workout');
  }, []);

  const begin = () => {
    if (!getSetting('permissionsAsked')) return router.push({ pathname: '/permissions', params: { start: '1' } });
    startWorkout();
    router.push('/workout');
  };

  // Mỗi lúc chỉ một buổi đang tập (Q10).
  const onStart = () => {
    if (!active) return begin();
    Alert.alert('Đang có buổi tập dở', active.name, [
      { text: 'Tiếp tục buổi đang dở', onPress: () => router.push('/workout') },
      {
        text: 'Hủy buổi cũ và bắt đầu mới',
        style: 'destructive',
        onPress: () => {
          cancelWorkout(active);
          clearWorkoutNotifications();
          begin();
        },
      },
    ]);
  };

  return (
    <Screen title="Bắt đầu tập">
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        {active && (
          <View style={{ backgroundColor: colors.surface, borderRadius: 14, padding: 16, gap: 8 }}>
            <Text style={{ color: colors.muted, fontSize: 13 }}>Buổi đang dở</Text>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{active.name}</Text>
            <Text style={[{ color: colors.muted }, num]}>Đã tập {formatClock(Math.floor((Date.now() - active.startedAt) / 1000))}</Text>
            <Button kind="primary" label="Tiếp tục" onPress={() => router.push('/workout')} />
          </View>
        )}
        <Button kind={active ? 'secondary' : 'primary'} label="Bắt đầu buổi trống" onPress={onStart} />
      </View>
    </Screen>
  );
}
