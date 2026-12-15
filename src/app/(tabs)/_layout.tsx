import { NativeTabs } from 'expo-router/native-tabs';

const tabs = [
  { name: 'index', label: 'Bắt đầu tập', icon: 'fitness_center' },
  { name: 'history', label: 'Lịch sử', icon: 'history' },
  { name: 'exercises', label: 'Bài tập', icon: 'list' },
  { name: 'settings', label: 'Cài đặt', icon: 'settings' },
] as const;

export default function TabsLayout() {
  return (
    <NativeTabs backgroundColor="#000" indicatorColor="#2a2a2e" labelStyle={{ selected: { color: '#fff' } }}>
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md={tab.icon} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
