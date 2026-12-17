import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, colors, styles } from '../ui';
import { batteryUnrestricted, notificationsGranted, requestNotifications } from '../workout/notify';
import { setSetting, startRoutine, startWorkout } from '../workout/store';

// Xin quyền lần đầu bắt đầu buổi tập (Q20). Quyền báo thức chính xác đã khai báo sẵn trong APK nên không có bước riêng.
export default function Permissions() {
  // start: bắt đầu buổi sau khi xin quyền; routineId: bắt đầu từ routine này.
  const { start, routineId } = useLocalSearchParams<{ start?: string; routineId?: string }>();
  const [granted, setGranted] = useState(false);
  const [battery, setBattery] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const check = () => {
        notificationsGranted().then(setGranted);
        setBattery(batteryUnrestricted());
      };
      check();
      const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
      return () => sub.remove();
    }, []),
  );

  const done = () => {
    setSetting('permissionsAsked', '1');
    if (start) {
      if (routineId) startRoutine(routineId);
      else startWorkout();
      router.replace('/workout');
    } else router.back();
  };

  return (
    <SafeAreaView style={[styles.screen, { paddingHorizontal: 16 }]} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ paddingTop: 24, gap: 12 }}>
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 26, fontWeight: '700' }}>
          Để đồng hồ nghỉ báo đúng giờ
        </Text>
        <Text style={{ color: colors.muted, fontSize: 15, marginBottom: 8 }}>Khi tắt màn hình, Lite cần hai quyền này để rung đúng lúc hết giờ nghỉ.</Text>
        <Step n={1} done={granted} title="Cho phép thông báo" body="Hiện buổi tập trên thanh thông báo và báo khi hết giờ nghỉ.">
          {granted ? (
            <Text style={{ color: colors.green, fontWeight: '600' }}>Đã cho phép</Text>
          ) : (
            <Button kind="primary" label="Cho phép thông báo" style={{ alignSelf: 'flex-start' }} onPress={() => requestNotifications().then(setGranted)} />
          )}
        </Step>
        <Step n={2} done={battery} title="Bỏ hạn chế pin cho Lite" body="Samsung hay cho app chạy nền vào chế độ ngủ, khiến báo nghỉ trễ.">
          <Text style={{ color: colors.text }}>1. Bấm nút bên dưới, chọn Pin{'\n'}2. Chọn Không hạn chế{'\n'}3. Quay lại Lite</Text>
          <Button kind="primary" label="Mở cài đặt pin của Lite" style={{ alignSelf: 'flex-start', marginTop: 8 }} onPress={() => Linking.openSettings()} />
        </Step>
      </ScrollView>
      <Button label={start ? 'Bắt đầu tập' : 'Xong'} onPress={done} />
      <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center', marginVertical: 8 }}>
        Bỏ qua cũng được, buổi tập vẫn ghi bình thường nhưng báo nghỉ có thể trễ.
      </Text>
    </SafeAreaView>
  );
}

function Step({ n, done, title, body, children }: { n: number; done?: boolean; title: string; body: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 16, backgroundColor: colors.surface, borderRadius: 14 }}>
      <View
        style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? colors.green : colors.accent }}
      >
        <Text style={{ color: colors.accentText, fontSize: 18, fontWeight: '700' }}>{done ? '✓' : n}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: colors.muted }}>{body}</Text>
        {children}
      </View>
    </View>
  );
}
