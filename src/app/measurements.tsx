import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button, Chip, colors, LineChart, num, Screen } from '../ui';
import { dateLabel, entrySummary, type MeasureKey, MEASURES, measureChart, measureText } from '../workout/measurements';
import { Thumb } from '../workout/PhotoView';
import type { ChartRange } from '../workout/records';
import { measurementList, useQuery } from '../workout/store';

const ranges: [ChartRange, string][] = [
  ['3m', '3 tháng'],
  ['1y', '1 năm'],
  ['all', 'Tất cả'],
];

// Chỉ số cơ thể: biểu đồ từng chỉ số và danh sách các lần ghi, mới nhất trước.
export default function Measurements() {
  const entries = useQuery(measurementList);
  const [picked, setPicked] = useState<MeasureKey | null>(null);
  const [range, setRange] = useState<ChartRange>('3m');
  const withData = MEASURES.filter((m) => entries.some((e) => e[m.key] !== null));
  const key = picked ?? withData[0]?.key ?? 'weightKg';
  const label = MEASURES.find((m) => m.key === key)!.label;
  const chart = measureChart(entries, key, range, Date.now());
  const last = chart.points.at(-1);
  const withPhotos = entries.filter((e) => e.photos.length > 0);

  return (
    <Screen back title="Chỉ số cơ thể" right={<Button kind="ghost" label="Ghi mới" onPress={() => router.push('/measurement-edit')} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
        {entries.length === 0 && <Text style={{ color: colors.muted }}>Chưa ghi lần nào. Chạm "Ghi mới" để ghi cân nặng, số đo hoặc ảnh tiến độ.</Text>}
        {withData.length > 1 && (
          <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
            {withData.map((m) => (
              <Chip key={m.key} label={m.label} active={m.key === key} onPress={() => setPicked(m.key)} />
            ))}
          </ScrollView>
        )}
        {withData.length > 0 && (
          <>
            <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 14, gap: 8 }}>
              {!last ? (
                <Text style={{ color: colors.muted }}>Chưa có số liệu trong khoảng này.</Text>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.muted, fontSize: 13 }}>{label}, lần gần nhất</Text>
                      <Text style={[{ color: colors.text, fontSize: 36, fontWeight: '600' }, num]}>{measureText(key, last.value)}</Text>
                    </View>
                    {chart.delta !== null && chart.delta !== 0 && (
                      <Text style={[{ fontSize: 18, fontWeight: '600', color: colors.muted }, num]}>
                        {chart.delta > 0 ? '+' : '−'}
                        {measureText(key, Math.abs(chart.delta))}
                      </Text>
                    )}
                  </View>
                  {chart.points.length > 1 && (
                    <>
                      <LineChart values={chart.points.map((p) => p.value)} height={160} />
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ color: colors.muted, fontSize: 11 }}>{dateLabel(chart.points[0].date)}</Text>
                        <Text style={{ color: colors.muted, fontSize: 11 }}>{dateLabel(last.date)}</Text>
                      </View>
                    </>
                  )}
                </>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {ranges.map(([r, l]) => (
                <Chip key={r} label={l} active={r === range} onPress={() => setRange(r)} />
              ))}
            </View>
          </>
        )}
        {withPhotos.length >= 2 && <Button label="So sánh ảnh" onPress={() => router.push('/photo-compare')} />}
        {entries.map((e) => (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/measurement-edit', params: { id: e.id } })}
            style={({ pressed }) => ({ backgroundColor: colors.surface, borderRadius: 12, padding: 14, gap: 6, opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ color: colors.text, fontWeight: '600' }}>{dateLabel(e.date)}</Text>
            {entrySummary(e) !== '' && <Text style={[{ color: colors.muted }, num]}>{entrySummary(e)}</Text>}
            {e.photos.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {e.photos.map((p) => (
                  <Thumb key={p.id} fileName={p.fileName} width={56} />
                ))}
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
