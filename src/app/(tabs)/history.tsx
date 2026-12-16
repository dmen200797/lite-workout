import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { colors, IconButton, num, RecordChip, Screen, Segmented } from '../../ui';
import { durationLabel, shortDate, trainedDays } from '../../workout/history';
import { exerciseTitle, type HistoryEntry, historyEntries, useQuery } from '../../workout/store';

const weekHead = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default function History() {
  const entries = useQuery(historyEntries);
  const [view, setView] = useState<'list' | 'month'>('list');
  return (
    <Screen title="Lịch sử">
      <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
        <Segmented
          options={[
            ['list', 'Danh sách'],
            ['month', 'Lịch tháng'],
          ]}
          value={view}
          onChange={setView}
        />
      </View>
      {view === 'list' ? <List entries={entries} /> : <Month entries={entries} />}
    </Screen>
  );
}

function List({ entries }: { entries: HistoryEntry[] }) {
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
      {entries.length === 0 && <Text style={{ color: colors.muted }}>Chưa có buổi tập nào được lưu.</Text>}
      {entries.map((e) => (
        <EntryCard key={e.workout.id} entry={e} />
      ))}
    </ScrollView>
  );
}

function EntryCard({ entry: { workout, items, volume, doneSets, records } }: { entry: HistoryEntry }) {
  const sec = Math.floor(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/workout-detail', params: { id: workout.id } })}
      style={({ pressed }) => ({ backgroundColor: colors.surface, borderRadius: 12, padding: 14, gap: 8, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: '700' }} numberOfLines={1}>
          {workout.name}
        </Text>
        <Text style={[{ color: colors.muted, fontSize: 13 }, num]}>{shortDate(workout.startedAt)}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <Text style={[{ color: colors.text, fontSize: 16, fontWeight: '600' }, num]}>
          {durationLabel(sec)}, {Math.round(volume).toLocaleString('vi-VN')} kg, {doneSets} set
        </Text>
        {records > 0 && <RecordChip label="kỷ lục" value={String(records)} valueFirst />}
      </View>
      <Text style={{ color: colors.muted, fontSize: 13 }} numberOfLines={2}>
        {items.map((i) => `${i.doneSets} × ${exerciseTitle(i.exercise)}`).join(', ')}
      </Text>
    </Pressable>
  );
}

function Month({ entries }: { entries: HistoryEntry[] }) {
  const today = new Date();
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [day, setDay] = useState<number | null>(null);
  const days = trainedDays(entries.map((e) => e.workout.startedAt), month.y, month.m);
  const inMonth = entries.filter((e) => {
    const d = new Date(e.workout.startedAt);
    return d.getFullYear() === month.y && d.getMonth() === month.m && (day === null || d.getDate() === day);
  });
  const shift = (n: number) => {
    const d = new Date(month.y, month.m + n, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
    setDay(null);
  };
  // Tuần bắt đầu từ thứ Hai.
  const lead = (new Date(month.y, month.m, 1).getDay() + 6) % 7;
  const count = new Date(month.y, month.m + 1, 0).getDate();
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const isToday = (d: number) => month.y === today.getFullYear() && month.m === today.getMonth() && d === today.getDate();

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton label="Tháng trước" glyph="‹" onPress={() => shift(-1)} />
        <Text style={{ flex: 1, textAlign: 'center', color: colors.text, fontSize: 16, fontWeight: '700' }}>
          Tháng {month.m + 1}, {month.y}
        </Text>
        <IconButton label="Tháng sau" glyph="›" onPress={() => shift(1)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {weekHead.map((h) => (
          <Text key={h} style={{ width: `${100 / 7}%`, textAlign: 'center', color: colors.muted, fontSize: 12, paddingVertical: 4 }}>
            {h}
          </Text>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <View key={i} style={{ width: `${100 / 7}%`, height: 46 }} />;
          const selected = day === d;
          const future = new Date(month.y, month.m, d) > today;
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Ngày ${d}${isToday(d) ? ', hôm nay' : ''}${days.has(d) ? ', có tập' : ''}`}
              accessibilityState={{ selected }}
              onPress={() => setDay(selected ? null : d)}
              style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center', gap: 2 }}
            >
              {/* collapsable={false}: View nền trong suốt bị gộp mất trên Android; khi đổi sang có màu thì mất bo tròn, hiện hình vuông. */}
              <View collapsable={false} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.accent : 'transparent' }}>
                <Text
                  style={[
                    {
                      fontSize: 16,
                      color: selected ? colors.accentText : isToday(d) ? colors.accent : future ? colors.faint : colors.text,
                      fontWeight: selected || isToday(d) ? '700' : '500',
                    },
                    num,
                  ]}
                >
                  {d}
                </Text>
              </View>
              <View collapsable={false} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: days.has(d) ? colors.accent : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
      <Text style={{ color: colors.muted, fontSize: 13 }}>
        {day === null ? `${inMonth.length} buổi trong tháng này` : `${inMonth.length} buổi ngày ${day}/${month.m + 1}`}
      </Text>
      {inMonth.map((e) => (
        <EntryCard key={e.workout.id} entry={e} />
      ))}
    </ScrollView>
  );
}
