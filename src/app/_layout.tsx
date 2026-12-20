import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, Modal, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import migrations from '../../drizzle/migrations';
import { db } from '../db';
import { seed } from '../db/seed';
import { colors, Screen } from '../ui';
import { backupToDrive, usePhotoDownload } from '../workout/backupDrive';
import { addNotificationActionListener, dismissRestAlert, setupNotifications } from '../workout/notify';
import { notificationAction } from '../workout/store';
import { watchWeekWidget } from '../workout/weekWidget';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg } };

export default function Layout() {
  const { success, error } = useMigrations(db, migrations);
  const [seeded, setSeeded] = useState(false);
  const [seedError, setSeedError] = useState<Error>();

  useEffect(() => {
    if (!success) return;
    try {
      seed();
      setupNotifications();
      setSeeded(true);
    } catch (e) {
      setSeedError(e as Error);
    }
  }, [success]);

  // Sao lưu hằng ngày: kiểm tra mỗi lần mở hoặc quay lại app (chỉ tải lên khi đã quá 24 giờ và có thay đổi).
  useEffect(() => {
    if (!seeded) return;
    backupToDrive('daily');
    const sub = AppState.addEventListener('change', (state) => state === 'active' && backupToDrive('daily'));
    return () => sub.remove();
  }, [seeded]);

  // Widget tuần trên màn hình chính.
  useEffect(() => (seeded ? watchWeekWidget() : undefined), [seeded]);

  // Nút trên thông báo khi app đang chạy (dữ liệu chỉ ghi qua expo-sqlite).
  useEffect(() => {
    if (!seeded) return;
    const sub = addNotificationActionListener((e) => notificationAction(e.action, e.setId));
    const active = AppState.addEventListener('change', (state) => state === 'active' && dismissRestAlert());
    return () => {
      sub?.remove();
      active.remove();
    };
  }, [seeded]);

  const failure = error ?? seedError;
  if (failure) {
    return (
      <Screen title="Không mở được dữ liệu">
        <Text selectable style={{ color: '#fff' }}>{failure.message}</Text>
      </Screen>
    );
  }
  if (!seeded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
        <PhotoDownload />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

// Thanh tiến độ tải ảnh tiến độ sau khi khôi phục từ Google Drive.
function PhotoDownload() {
  const p = usePhotoDownload();
  return (
    <Modal visible={!!p} transparent statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 32 }}>
        <View style={{ backgroundColor: colors.surface, borderRadius: 14, padding: 20, gap: 12 }}>
          <Text style={{ color: colors.text, fontSize: 15 }}>{p ? `Đang tải ảnh tiến độ ${p.done}/${p.total}` : ''}</Text>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.field }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.accent, width: p ? `${(100 * p.done) / p.total}%` : 0 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
