import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import migrations from '../../drizzle/migrations';
import { db } from '../db';
import { seed } from '../db/seed';
import { Screen } from '../ui';

const tabs = [
  { name: 'index', label: 'Bắt đầu tập', icon: 'fitness_center' },
  { name: 'history', label: 'Lịch sử', icon: 'history' },
  { name: 'exercises', label: 'Bài tập', icon: 'list' },
  { name: 'settings', label: 'Cài đặt', icon: 'settings' },
] as const;

export default function Layout() {
  const { success, error } = useMigrations(db, migrations);
  const [seeded, setSeeded] = useState(false);
  const [seedError, setSeedError] = useState<Error>();

  useEffect(() => {
    if (!success) return;
    try {
      seed();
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
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />
      <NativeTabs backgroundColor="#000" indicatorColor="#2a2a2e" labelStyle={{ selected: { color: '#fff' } }}>
        {tabs.map((tab) => (
          <NativeTabs.Trigger key={tab.name} name={tab.name}>
            <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon md={tab.icon} />
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    </ThemeProvider>
  );
}
