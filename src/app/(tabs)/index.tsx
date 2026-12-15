import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { Button, colors, IconButton, num, Screen, Sheet } from '../../ui';
import { daysAgo } from '../../workout/history';
import { formatClock } from '../../workout/input';
import { clearWorkoutNotifications } from '../../workout/notify';
import {
  activeWorkout,
  cancelWorkout,
  createRoutine,
  deleteRoutine,
  duplicateRoutine,
  exerciseTitle,
  getSetting,
  moveRoutine,
  routineList,
  type RoutineSummary,
  startRoutine,
  startWorkout,
  useQuery,
} from '../../workout/store';

let resumed = false;

export default function Start() {
  const active = useQuery(activeWorkout);
  const routines = useQuery(routineList);
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const menu = menuFor === null ? undefined : routines[menuFor];

  // Mở lại app thì về đúng buổi đang dở.
  useEffect(() => {
    if (resumed) return;
    resumed = true;
    if (activeWorkout()) router.push('/workout');
  }, []);

  const begin = (routineId?: string) => {
    if (!getSetting('permissionsAsked')) return router.push({ pathname: '/permissions', params: { start: '1', routineId } });
    if (routineId) startRoutine(routineId);
    else startWorkout();
    router.push('/workout');
  };

  // Mỗi lúc chỉ một buổi đang tập (Q10).
  const onStart = (routineId?: string) => {
    if (!active) return begin(routineId);
    Alert.alert('Đang có buổi tập dở', active.name, [
      { text: 'Tiếp tục buổi đang dở', onPress: () => router.push('/workout') },
      {
        text: 'Hủy buổi cũ và bắt đầu mới',
        style: 'destructive',
        onPress: () => {
          cancelWorkout(active);
          clearWorkoutNotifications();
          begin(routineId);
        },
      },
    ]);
  };

  const edit = (id: string, isNew = false) => router.push({ pathname: '/routine-edit', params: { id, new: isNew ? '1' : undefined } });

  const confirmDelete = (r: RoutineSummary) =>
    Alert.alert(`Xóa routine ${r.name}?`, 'Các buổi đã tập theo routine này vẫn còn trong lịch sử.', [
      { text: 'Không', style: 'cancel' },
      { text: 'Xóa routine', style: 'destructive', onPress: () => deleteRoutine(r.id) },
    ]);

  const close = (fn: () => void) => () => {
    setMenuFor(null);
    fn();
  };

  return (
    <Screen title="Bắt đầu tập">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
        {active && (
          <View style={{ backgroundColor: colors.surface, borderRadius: 14, padding: 16, gap: 8 }}>
            <Text style={{ color: colors.muted, fontSize: 13 }}>Buổi đang dở</Text>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{active.name}</Text>
            <Text style={[{ color: colors.muted }, num]}>Đã tập {formatClock(Math.floor((Date.now() - active.startedAt) / 1000))}</Text>
            <Button kind="primary" label="Tiếp tục" onPress={() => router.push('/workout')} />
          </View>
        )}
        <Button kind={active ? 'secondary' : 'primary'} label="Bắt đầu buổi trống" onPress={() => onStart()} />

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
          <Text accessibilityRole="header" style={{ flex: 1, color: colors.text, fontSize: 20, fontWeight: '700' }}>
            Routine
          </Text>
          <Button kind="ghost" label="Tạo routine" onPress={() => edit(createRoutine('Routine mới'), true)} />
        </View>
        {routines.length === 0 && <Text style={{ color: colors.muted }}>Chưa có routine. Tạo routine, hoặc lưu một buổi đã tập thành routine ở màn kết thúc buổi.</Text>}
        {routines.map((r, index) => (
          <View key={r.id} style={{ backgroundColor: colors.surface, borderRadius: 14, padding: 16, paddingRight: 4, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, color: colors.text, fontSize: 17, fontWeight: '600' }} numberOfLines={1}>
                {r.name}
              </Text>
              <IconButton label={`Tùy chọn routine ${r.name}`} glyph="⋮" color={colors.muted} onPress={() => setMenuFor(index)} />
            </View>
            <View style={{ paddingRight: 12, gap: 6 }}>
              <Text style={{ color: colors.muted, fontSize: 13 }} numberOfLines={2}>
                {r.exercises.map(exerciseTitle).join(', ') || 'Chưa có bài nào'}
              </Text>
              <Text style={{ color: colors.faint, fontSize: 13 }}>{r.lastAt ? `Tập lần cuối ${daysAgo(r.lastAt)}` : 'Chưa tập lần nào'}</Text>
              <Button kind="primary" label="Bắt đầu" disabled={r.exercises.length === 0} onPress={() => onStart(r.id)} />
            </View>
          </View>
        ))}
      </ScrollView>

      <Sheet visible={!!menu} onClose={() => setMenuFor(null)} title={menu?.name}>
        {menu && (
          <>
            <Button kind="ghost" label="Sửa routine" onPress={close(() => edit(menu.id))} />
            <Button kind="ghost" label="Nhân bản" onPress={close(() => duplicateRoutine(menu.id))} />
            {/* shortcut: đổi thứ tự routine bằng nút lên/xuống thay vì kéo thả, như màn Sắp xếp bài. */}
            {menuFor! > 0 && <Button kind="ghost" label="Chuyển lên" onPress={close(() => moveRoutine(routines, menuFor!, -1))} />}
            {menuFor! < routines.length - 1 && <Button kind="ghost" label="Chuyển xuống" onPress={close(() => moveRoutine(routines, menuFor!, 1))} />}
            <Button kind="danger" label="Xóa routine" onPress={close(() => confirmDelete(menu))} />
          </>
        )}
      </Sheet>
    </Screen>
  );
}
