import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, Text, View } from 'react-native';

import { equipment, muscles } from '../../db/catalog';
import { Button, Chip, colors, num, Screen } from '../../ui';
import { previousLabel } from '../../workout/previous';
import { chartPoints, type ChartRange, exerciseRecords, formatMetric, type Metric, metricLabels, metricsFor } from '../../workout/records';
import { setMarks } from '../../workout/sets';
import { exerciseTitle, getExercise, pastWorkouts, setExerciseHidden, useQuery } from '../../workout/store';

const dayMonth = (t: number) => `${new Date(t).getDate()}/${new Date(t).getMonth() + 1}`;
const ranges: [ChartRange, string][] = [
  ['3m', '3 tháng'],
  ['1y', '1 năm'],
  ['all', 'Tất cả'],
];

// Chi tiết bài: biểu đồ, kỷ lục và các lần tập.
export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = useQuery(() => getExercise(id), [id]);
  const history = useQuery(() => pastWorkouts([id]).get(id) ?? [], [id]);
  const [tab, setTab] = useState<'chart' | 'records' | 'history'>('chart');
  const [picked, setMetric] = useState<Metric | null>(null);
  const [range, setRange] = useState<ChartRange>('3m');
  const bars = useRef<ScrollViewInstance>(null);
  if (!exercise) return <Screen back title="Không tìm thấy bài" />;

  const secondary = exercise.secondaryMuscles.map((m) => muscles[m]).join(', ');
  const metrics = metricsFor[exercise.type];
  const metric = picked ?? metrics[0];
  const chart = chartPoints(history, exercise, metric, range, Date.now());
  const max = Math.max(...chart.points.map((p) => p.value));
  const last = chart.points.at(-1);
  const empty = <Text style={{ color: colors.muted }}>Chưa tập bài này lần nào.</Text>;

  return (
    <Screen
      back
      title={exerciseTitle(exercise)}
      right={exercise.source === 'user' && <Button kind="ghost" label="Sửa" onPress={() => router.push({ pathname: '/exercise-form', params: { id } })} />}
    >
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
        <Text style={{ color: colors.muted }}>
          {equipment[exercise.equipment]}, {muscles[exercise.primaryMuscle]}
          {secondary ? `, phụ: ${secondary}` : ''}
        </Text>
        {/* shortcut: dùng Chip thay cho thanh chọn liền khối của bản thiết kế. */}
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Chip label="Biểu đồ" active={tab === 'chart'} onPress={() => setTab('chart')} />
          <Chip label="Kỷ lục" active={tab === 'records'} onPress={() => setTab('records')} />
          <Chip label="Lịch sử" active={tab === 'history'} onPress={() => setTab('history')} />
        </View>

        {tab === 'chart' && (
          <>
            {metrics.length > 1 && (
              <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
                {metrics.map((m) => (
                  <Chip key={m} label={metricLabels[m]} active={m === metric} onPress={() => setMetric(m)} />
                ))}
              </ScrollView>
            )}
            <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 14, gap: 8 }}>
              {!last ? (
                <Text style={{ color: colors.muted }}>Chưa có số liệu trong khoảng này.</Text>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.muted, fontSize: 13 }}>{metricLabels[metric]}, buổi gần nhất</Text>
                      <Text style={[{ color: colors.text, fontSize: 36, fontWeight: '600' }, num]}>{formatMetric(metric, last.value)}</Text>
                    </View>
                    {chart.delta !== null && chart.delta !== 0 && (
                      <Text style={[{ fontSize: 18, fontWeight: '600', color: chart.delta > 0 ? colors.green : colors.red }, num]}>
                        {chart.delta > 0 ? '+' : '−'}
                        {formatMetric(metric, Math.abs(chart.delta)).replace('+', '')}
                      </Text>
                    )}
                  </View>
                  <ScrollView horizontal ref={bars} onContentSizeChange={() => bars.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ gap: 6, alignItems: 'flex-end' }}>
                    {chart.points.map((p, i) => {
                      const latest = i === chart.points.length - 1;
                      return (
                        <View key={p.endedAt} style={{ width: 40, alignItems: 'center', gap: 4 }}>
                          <Text style={[{ fontSize: 11, fontWeight: '600', color: latest ? colors.text : colors.muted }, num]}>
                            {formatMetric(metric, p.value).replace(/ (kg|km|lần)$/, '')}
                          </Text>
                          <View style={{ width: '100%', height: Math.max(4, (180 * p.value) / max), backgroundColor: latest ? colors.accent : '#3A4452', borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
                          <Text style={{ color: colors.muted, fontSize: 11 }}>{dayMonth(p.endedAt)}</Text>
                        </View>
                      );
                    })}
                  </ScrollView>
                </>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {ranges.map(([r, label]) => (
                <Chip key={r} label={label} active={r === range} onPress={() => setRange(r)} />
              ))}
            </View>
          </>
        )}

        {tab === 'records' &&
          (history.length === 0 ? (
            empty
          ) : (
            <>
              {exerciseRecords(history, exercise).map((r) => (
                <View key={r.metric} style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ color: colors.text }}>{r.metric === 'oneRm' ? '1RM ước tính (Epley)' : r.metric === 'bestVolume' ? 'Khối lượng lớn nhất một set' : metricLabels[r.metric]}</Text>
                    <Text style={[{ color: colors.muted, fontSize: 13 }, num]}>
                      {previousLabel(r.set, exercise.type)}, {dayMonth(r.endedAt)}
                    </Text>
                  </View>
                  <Text style={[{ color: colors.text, fontSize: 20, fontWeight: '600' }, num]}>{formatMetric(r.metric, r.value)}</Text>
                </View>
              ))}
              <Text style={{ color: colors.muted, fontSize: 13 }}>Set khởi động không tính vào kỷ lục.</Text>
            </>
          ))}

        {tab === 'history' && (
          <>
            {history.length === 0 && empty}
            {history.map((w) => {
              const marks = setMarks(w.sets.map((s) => s.setType));
              return (
                <View key={w.endedAt} style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 14, gap: 4 }}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{new Date(w.endedAt).toLocaleDateString('vi-VN')}</Text>
                  {w.sets.map((s, i) => (
                    <Text key={i} style={[{ color: colors.muted }, num]}>
                      {marks[i]}. {previousLabel(s, exercise.type)}
                    </Text>
                  ))}
                </View>
              );
            })}
          </>
        )}

        <Button
          kind="secondary"
          style={{ alignSelf: 'flex-start', marginTop: 12, minHeight: 40 }}
          label={exercise.isHidden ? 'Hiện lại trong thư viện' : 'Ẩn khỏi thư viện'}
          onPress={() => setExerciseHidden(id, !exercise.isHidden)}
        />
      </ScrollView>
    </Screen>
  );
}
