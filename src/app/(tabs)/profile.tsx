import { router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';

import { muscles } from '../../db/catalog';
import { colors, IconButton, LineChart, navy, num, Screen, Segmented } from '../../ui';
import { formatBackupAt } from '../../workout/backup';
import { lastDriveBackup } from '../../workout/backupDrive';
import { durationLabel } from '../../workout/history';
import { formatKg } from '../../workout/input';
import { levelColors, MuscleMap, untrainedColor } from '../../workout/MuscleMap';
import { type Group, groupSets, muscleLevels, type Period, periodStats, periodWorkouts, weeklyStats } from '../../workout/profile';
import { dateLabel, measureChart, measureText } from '../../workout/measurements';
import { exerciseTitle, measurementList, profileWorkouts, useQuery, useTabQuery } from '../../workout/store';


const periodTitle: Record<Exclude<Period, 'last'>, string> = { '7d': '7 ngày qua', '28d': '4 tuần qua' };

export default function Profile() {
  const all = useTabQuery(() => profileWorkouts());
  const backupAt = useQuery(lastDriveBackup);
  const [period, setPeriod] = useState<Period>('last');
  const [picked, setPicked] = useState<string | null>(null);
  // Tab vẫn nằm trong bộ nhớ khi rời đi; lấy lại giờ khi quay lại tab, mở lại app hoặc dữ liệu đổi để kỳ 7 ngày và tuần hiện tại không cũ.
  const [now, setNow] = useState(Date.now);
  useEffect(() => setNow(Date.now()), [all]);
  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const sub = AppState.addEventListener('change', (state) => state === 'active' && setNow(Date.now()));
      return () => sub.remove();
    }, []),
  );
  const inPeriod = periodWorkouts(all, period, now);
  const stats = periodStats(inPeriod);
  const chosen = stats.exercises.find((e) => e.exercise.id === picked);
  const levels = muscleLevels(chosen ? [{ exercise: chosen.exercise, sets: 1 }] : stats.exercises);
  const title = chosen ? exerciseTitle(chosen.exercise) : period === 'last' ? (inPeriod[0]?.name ?? 'Chưa có buổi tập') : periodTitle[period];
  const weeks = weeklyStats(all, now);
  const body = useQuery(measurementList);
  const weight = measureChart(body, 'weightKg', 'all', now).points;
  const recent = measureChart(body, 'weightKg', '3m', now).points;

  return (
    <Screen title="Hồ sơ" bg={navy.bg} right={<IconButton label="Cài đặt" glyph={'⚙︎'} onPress={() => router.push('/settings')} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 32, gap: 12 }}>
        <Segmented
          options={[
            ['last', 'Buổi gần nhất'],
            ['7d', '7 ngày'],
            ['28d', '4 tuần'],
          ]}
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setPicked(null);
          }}
          bg={navy.card}
          activeBg={navy.active}
        />
        <Card>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' }} numberOfLines={2}>
            {title}
          </Text>
          <MuscleMap levels={levels} width={150} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
            {(
              [
                [untrainedColor, 'Chưa tập'],
                [levelColors[1], 'Ít'],
                [levelColors[2], 'Vừa'],
                [levelColors[3], 'Nhiều'],
                [levelColors[4], 'Nhiều nhất'],
              ] as const
            ).map(([c, label]) => (
              <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: c }} />
                <Text style={{ color: navy.muted, fontSize: 12 }}>{label}</Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <Stat label="Thời lượng" value={durationLabel(stats.durationSec)} />
            <Stat label="Khối lượng" value={`${Math.round(stats.volume).toLocaleString('vi-VN')} kg`} />
            <Stat label="Set" value={String(stats.sets)} />
          </View>
        </Card>
        <Card>
          <Heading>Số set theo nhóm cơ</Heading>
          <Radar totals={groupSets(stats.exercises)} />
        </Card>
        <Card gap={0}>
          <Heading>Bài đã tập</Heading>
          <Text style={{ color: navy.muted, fontSize: 12, marginTop: 4, marginBottom: 4 }}>
            {stats.exercises.length ? 'Chạm một bài để chỉ xem nhóm cơ của bài đó.' : 'Chưa có bài nào trong khoảng này.'}
          </Text>
          {stats.exercises.map(({ exercise, sets }) => {
            const on = exercise.id === picked;
            return (
              <Pressable
                key={exercise.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setPicked(on ? null : exercise.id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 76, paddingVertical: 4, paddingHorizontal: 6, borderRadius: 10, backgroundColor: on ? navy.picked : 'transparent' }}
              >
                <Text style={[{ color: navy.number, fontSize: 20, fontWeight: '700', width: 40 }, num]}>{sets}×</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500' }}>{exerciseTitle(exercise)}</Text>
                  <Text style={{ color: navy.muted, fontSize: 12 }}>{[exercise.primaryMuscle, ...exercise.secondaryMuscles].map((m) => muscles[m]).join(', ')}</Text>
                </View>
                <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                  <MuscleMap levels={muscleLevels([{ exercise, sets: 1 }])} width={32} gap={2} />
                </View>
              </Pressable>
            );
          })}
        </Card>
        <Card>
          <Heading>Số buổi mỗi tuần</Heading>
          <Bars values={weeks.map((w) => ({ start: w.weekStart, value: w.sessions, label: String(w.sessions) }))} />
        </Card>
        <Card>
          <Heading>Khối lượng mỗi tuần (tấn)</Heading>
          <Bars values={weeks.map((w) => ({ start: w.weekStart, value: w.volume, label: formatKg(Math.round(w.volume / 100) / 10) }))} />
        </Card>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(body.length ? '/measurements' : '/measurement-edit')}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Card>
            <Heading>Chỉ số cơ thể</Heading>
            {weight.length ? (
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={[{ color: colors.text, fontSize: 28, fontWeight: '700' }, num]}>{measureText('weightKg', weight.at(-1)!.value)}</Text>
                <Text style={{ color: navy.muted, fontSize: 13 }}>{dateLabel(weight.at(-1)!.date)}</Text>
              </View>
            ) : (
              <Text style={{ color: navy.muted, fontSize: 13 }}>{body.length ? 'Chưa ghi cân nặng. Chạm để xem các lần ghi.' : 'Chưa ghi chỉ số cơ thể. Chạm để ghi lần đầu.'}</Text>
            )}
            {recent.length > 1 && <LineChart values={recent.map((p) => p.value)} height={60} color={navy.barNow} />}
          </Card>
        </Pressable>
        <Text style={{ color: navy.muted, fontSize: 13, textAlign: 'center' }}>
          {backupAt ? `Sao lưu gần nhất: ${formatBackupAt(backupAt)}` : 'Chưa sao lưu lên Google Drive'}
        </Text>
        <Text style={{ color: navy.muted, fontSize: 11, textAlign: 'center' }}>Mô hình cơ: Z-Anatomy và BodyParts3D, CC BY-SA 4.0. Đã dựng thành ảnh.</Text>
      </ScrollView>
    </Screen>
  );
}

function Card({ children, gap = 12 }: { children: ReactNode; gap?: number }) {
  return <View style={{ backgroundColor: navy.card, borderWidth: 1, borderColor: navy.line, borderRadius: 20, padding: 16, gap }}>{children}</View>;
}

function Heading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
      {children}
    </Text>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: navy.muted, fontSize: 13 }}>{label}</Text>
      <Text style={[{ color: colors.text, fontSize: 22, fontWeight: '700' }, num]}>{value}</Text>
    </View>
  );
}

// Biểu đồ mạng nhện: lưới lục giác 5 vòng, mỗi đỉnh một nhóm; đỉnh xa tâm nhất là nhóm nhiều set nhất.
const axes: [Group, string, number][] = [
  ['back', 'Lưng', 120],
  ['chest', 'Ngực', 60],
  ['core', 'Core', 0],
  ['shoulders', 'Vai', -60],
  ['arms', 'Tay', -120],
  ['legs', 'Chân', 180],
];
const CX = 170;
const CY = 130;
const R = 92;
const point = (deg: number, r: number) => [CX + r * Math.cos((deg * Math.PI) / 180), CY - r * Math.sin((deg * Math.PI) / 180)];
const polygon = (r: (deg: number) => number) => axes.map(([, , deg], i) => `${i ? 'L' : 'M'}${point(deg, r(deg)).join(' ')}`).join('') + 'Z';

function Radar({ totals }: { totals: Record<Group, number> }) {
  const top = Math.max(1, ...Object.values(totals));
  const label = axes.map(([g, name]) => `${name.toLowerCase()} ${formatKg(totals[g])}`).join(', ');
  const value = new Map(axes.map(([g, , deg]) => [deg, (totals[g] / top) * R]));
  return (
    <View accessible accessibilityLabel={`Số set theo nhóm cơ: ${label}`} style={{ width: '100%', aspectRatio: 340 / 260 }}>
      <Svg width="100%" height="100%" viewBox="0 0 340 260">
        {[1, 2, 3, 4, 5].map((ring) => (
          <Path key={ring} d={polygon(() => (R * ring) / 5)} fill="none" stroke={navy.spoke} strokeWidth={1.5} />
        ))}
        {axes.map(([g, , deg]) => {
          const [x, y] = point(deg, R);
          return <Line key={g} x1={CX} y1={CY} x2={x} y2={y} stroke={navy.spoke} strokeWidth={1.5} />;
        })}
        <Path d={polygon((deg) => value.get(deg)!)} fill={navy.barNow} fillOpacity={0.3} stroke={navy.barNow} strokeWidth={2.5} strokeLinejoin="round" />
        {axes.map(([g, name, deg]) => {
          const [x, y] = point(deg, R + 22);
          const anchor = deg === 0 ? 'start' : deg === 180 ? 'end' : 'middle';
          const dx = deg === 0 ? -6 : deg === 180 ? 6 : 0;
          return (
            <G key={g}>
              <SvgText x={x + dx} y={y - 2} textAnchor={anchor} fontSize={13} fill={navy.muted}>
                {name}
              </SvgText>
              <SvgText x={x + dx} y={y + 14} textAnchor={anchor} fontSize={14} fontWeight="700" fill={colors.text}>
                {formatKg(totals[g])}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

// 6 cột theo tuần; cột cuối (tuần này) tô sáng.
function Bars({ values }: { values: { start: number; value: number; label: string }[] }) {
  const top = Math.max(...values.map((v) => v.value));
  const day = (t: number) => `${new Date(t).getDate()}/${new Date(t).getMonth() + 1}`;
  return (
    <View accessible accessibilityLabel={values.map((v) => `tuần ${day(v.start)}: ${v.label}`).join(', ')} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      {values.map((v, i) => (
        <View key={v.start} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <Text style={[{ color: navy.muted, fontSize: 12 }, num]}>{v.label}</Text>
          <View
            style={{
              alignSelf: 'stretch',
              height: top > 0 ? Math.max(2, (v.value / top) * 80) : 2,
              backgroundColor: i === values.length - 1 ? navy.barNow : navy.bar,
              borderTopLeftRadius: 4,
              borderTopRightRadius: 4,
            }}
          />
          <Text style={{ color: navy.muted, fontSize: 11 }}>{day(v.start)}</Text>
        </View>
      ))}
    </View>
  );
}
