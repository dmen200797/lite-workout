import { router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';

import { muscles } from '../../db/catalog';
import { colors, IconButton, num, Screen, Segmented } from '../../ui';
import { durationLabel } from '../../workout/history';
import { formatKg } from '../../workout/input';
import { levelColors, MuscleMap, untrainedColor } from '../../workout/MuscleMap';
import { type Group, groupSets, muscleLevels, type Period, periodStats, periodWorkouts, weeklyStats } from '../../workout/profile';
import { exerciseTitle, profileWorkouts, useQuery } from '../../workout/store';

// Màu riêng của màn Hồ sơ theo bản thiết kế (nền xanh đậm).
const navy = { bg: '#020716', card: '#07102A', line: '#16213F', active: '#1B2C55', picked: '#14264D', muted: '#9AA6BF', bar: '#26365C', barNow: '#1E90FF', spoke: '#25324F', fill: '#0A3A72', number: '#3B9BFF' };

const periodTitle: Record<Exclude<Period, 'last'>, string> = { '7d': '7 ngày qua', '28d': '4 tuần qua' };

export default function Profile() {
  const all = useQuery(profileWorkouts);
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
          <Fan totals={groupSets(stats.exercises)} />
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

// Biểu đồ quạt: mỗi nhóm một cánh rộng 40°, bán kính theo số set so với nhóm nhiều nhất.
const fan: [Group, string, number][] = [
  ['back', 'Lưng', 120],
  ['legs', 'Chân', 60],
  ['chest', 'Ngực', 0],
  ['arms', 'Tay', -60],
  ['core', 'Core', -120],
  ['shoulders', 'Vai', 180],
];
const CX = 170;
const CY = 130;
const R = 92;
const point = (deg: number, r: number) => [CX + r * Math.cos((deg * Math.PI) / 180), CY - r * Math.sin((deg * Math.PI) / 180)];

function Fan({ totals }: { totals: Record<Group, number> }) {
  const top = Math.max(1, ...Object.values(totals));
  const label = fan.map(([g, name]) => `${name.toLowerCase()} ${formatKg(totals[g])}`).join(', ');
  return (
    <View accessible accessibilityLabel={`Số set theo nhóm cơ: ${label}`} style={{ width: '100%', aspectRatio: 340 / 260 }}>
      <Svg width="100%" height="100%" viewBox="0 0 340 260">
        {fan.map(([g, name, deg]) => {
          const r = (totals[g] / top) * R;
          const [x1, y1] = point(deg + 20, r);
          const [x2, y2] = point(deg - 20, r);
          const [sx, sy] = point(deg, R);
          const [lx, ly] = point(deg, 116);
          return (
            <G key={g}>
              <Line x1={CX} y1={CY} x2={sx} y2={sy} stroke={navy.spoke} />
              {r > 0 && <Path d={`M${CX} ${CY}L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`} fill={navy.fill} stroke={navy.barNow} strokeWidth={2.5} strokeLinejoin="round" />}
              <SvgText x={lx} y={ly - 2} textAnchor="middle" fontSize={13} fill={navy.muted}>
                {name}
              </SvgText>
              <SvgText x={lx} y={ly + 14} textAnchor="middle" fontSize={15} fontWeight="700" fill={colors.text}>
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
