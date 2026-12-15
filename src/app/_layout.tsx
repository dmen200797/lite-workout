import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import migrations from '../../drizzle/migrations';
import { db } from '../db';
import { seed } from '../db/seed';
import { colors, Screen } from '../ui';
import { setupNotifications } from '../workout/notify';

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
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </ThemeProvider>
  );
}
