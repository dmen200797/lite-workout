import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Dimensions, Pressable, ScrollView, type ScrollViewInstance, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { G, Rect, Text as SvgText } from 'react-native-svg';

import { type ExerciseType, setTypes, type SetType } from '../db/catalog';
import { Button, colors, IconButton, num, RecordChips, Sheet, styles } from '../ui';
import { type Field, fieldPatch, fieldText, formatClock, formatKg, formatKm, type Key, parseClock, parseKg, pressKey } from '../workout/input';
import { confirmRemove } from '../workout/confirm';
import { restAlertWarning, setRestBarShown, syncWorkoutNotifications } from '../workout/notify';
import { workoutDate } from '../workout/history';
import { type PlateResult, plates, platesLabel, platesLines } from '../workout/plates';
import { previousLabel, rpeLabel } from '../workout/previous';
import { type Metric, recordParts } from '../workout/records';
import { noRest, restJustEnded, restRemaining } from '../workout/rest';
import { setMarks, toggleSet } from '../workout/sets';
import {
  activeWorkout,
  barKg,
  plateSet,
  addSet,
  exerciseTitle,
  deleteSet,
  finishWorkout,
  getWorkout,
  notificationSteps,
  restSecondsFor,
  type SetRow,
  setItemRest,
  setRest,
  shiftWorkoutRest,
  toggle,
  updateSet,
  recordBadges,
  useQuery,
  type Workout,
  workoutItems,
  type WorkoutItem,
} from '../workout/store';
import { workoutTotals } from '../workout/volume';

type Column = { field: Field; head: string } | null;
type Focus = { setId: string; field: Field; text: string; fresh: boolean };

// Hai cột nhập của từng loại bài; null là cột trống.
function columns(item: WorkoutItem): [Column, Column] {
  switch (item.exercise.type) {
    case 'bodyweight':
      return [{ field: 'kg', head: '+kg' }, { field: 'reps', head: 'Lần' }];
    case 'duration':
      return [null, { field: 'sec', head: 'Giây' }];
    case 'cardio':
      return [{ field: 'km', head: 'km' }, { field: 'clock', head: 'Phút:giây' }];
    default:
      return [{ field: 'kg', head: item.exercise.weightCount === 2 ? 'kg/quả' : 'kg' }, { field: 'reps', head: 'Lần' }];
  }
}

function cellText(field: Field, set: SetRow, type: ExerciseType): string {
  if (field === 'kg') return type === 'bodyweight' && (set.weightKg ?? 0) > 0 ? '+' + formatKg(set.weightKg) : formatKg(set.weightKg);
  if (field === 'km') return set.distanceM === null ? '' : formatKm(set.distanceM);
  if (field === 'clock') return set.durationSec === null ? '' : formatClock(set.durationSec);
  return fieldText(field, set);
}

function useNow(ms: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

// Không có id: buổi đang tập. Có id: sửa buổi đã lưu, không đồng hồ và không thông báo.
export default function WorkoutScreen() {
  // set: nút "Mở set" trên thông báo mở tới set chưa đủ số.
  const { id, set } = useLocalSearchParams<{ id?: string; set?: string }>();
  const workout = useQuery(() => (id ? getWorkout(id) : activeWorkout()), [id]);
  if (!workout) return <NoWorkout />;
  return <ActiveWorkout workout={workout} openSetId={set} />;
}

function NoWorkout() {
  // Buổi vừa lưu hoặc hủy: quay về tab Tập.
  useEffect(() => {
    router.dismissTo('/');
  }, []);
  return null;
}

function ActiveWorkout({ workout, openSetId }: { workout: Workout; openSetId?: string }) {
  const items = useQuery(() => workoutItems(workout), [workout]);
  const badges = useQuery(() => recordBadges(workout, items), [workout, items]);
  const now = useNow(500);
  const [focus, setFocusState] = useState<Focus | null>(null);
  // Ô đang nhập mới nhất: bấm nhanh thì phím sau tới trước khi màn hình vẽ lại, đọc `focus` sẽ mất phím trước.
  const focusRef = useRef<Focus | null>(null);
  const setFocus = (next: Focus | null) => {
    focusRef.current = next;
    setFocusState(next);
  };
  const [typeFor, setTypeFor] = useState<(SetRow & { mark: string }) | null>(null);
  const [menuFor, setMenuFor] = useState<WorkoutItem | null>(null);
  const [restFor, setRestFor] = useState<WorkoutItem | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const editing = workout.status === 'done';

  // Thông báo thường trực: đặt lại khi nội dung đổi (chuỗi set, đồng hồ nghỉ) và khi mở buổi tập (kể cả sau khi máy khởi động lại).
  // So theo nội dung vì mọi lần ghi SQLite đều tạo workout và items mới, còn Android bỏ bớt cập nhật khi một app gửi quá khoảng 5 lần mỗi giây.
  const steps = useMemo(() => (editing ? [] : notificationSteps(items)), [items, editing]);
  const notificationKey = useMemo(
    () => JSON.stringify([workout.id, workout.name, workout.startedAt, workout.restEndsAt, steps]),
    [workout, steps],
  );
  useEffect(() => {
    if (!editing) syncWorkoutNotifications(workout, steps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notificationKey, editing]);

  useFocusEffect(
    useCallback(() => {
      if (editing) return;
      setRestBarShown(true);
      const check = () => restAlertWarning().then(setWarning);
      check();
      const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
      return () => {
        setRestBarShown(false);
        sub.remove();
      };
    }, [editing]),
  );

  // Hết giờ nghỉ khi đang ở màn này: rung và báo trên thanh nghỉ 3 giây (Q21).
  const left = restRemaining(workout, now);
  const lastLeft = useRef(left);
  const [doneFlashUntil, setDoneFlashUntil] = useState(0);
  useEffect(() => {
    if (restJustEnded(lastLeft.current, workout, now)) {
      Vibration.vibrate([0, 400, 200, 400]);
      setDoneFlashUntil(Date.now() + 3000);
    }
    lastLeft.current = left;
  }, [left, workout.restEndsAt]);

  const totals = workoutTotals(items);
  const elapsed = formatClock(Math.floor((now - workout.startedAt) / 1000));

  const find = (setId: string) => {
    for (const item of items) {
      const index = item.sets.findIndex((s) => s.id === setId);
      if (index >= 0) return { item, index, set: item.sets[index] };
    }
  };

  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  // Cuộn hàng đang nhập lên trên bàn phím số; pageY là vị trí chạm trên màn hình.
  const reveal = (pageY: number | undefined, keypad: number) => {
    const limit = Dimensions.get('window').height - keypad - 72;
    if (pageY !== undefined && pageY > limit) setTimeout(() => scrollRef.current?.scrollTo({ y: scrollY.current + pageY - limit }), 50);
  };
  const focusCell = (set: SetRow, field: Field, pageY?: number) => {
    setFocus({ setId: set.id, field, text: fieldText(field, set), fresh: true });
    const hit = find(set.id);
    reveal(pageY, keypadHeight(!!hit && showsPlates(hit.item, field)));
  };

  // "Mở set" trên thông báo: mở bàn phím số ở ô còn thiếu của set đó.
  // shortcut: không cuộn tới set (chỉ nhãn trên bàn phím số ghi bài và set), cuộn theo vị trí khi buổi dài hay bị khuất.
  useEffect(() => {
    const hit = openSetId ? find(openSetId) : undefined;
    if (!hit || hit.set.completed) return;
    const r = toggleSet({ set: hit.set, prev: hit.item.prev[hit.index], type: hit.item.exercise.type as ExerciseType, rest: noRest, now: 0, restSec: 0 });
    if ('missing' in r) focusCell(hit.set, r.missing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSetId]);

  const doToggle = (item: WorkoutItem, index: number, pageY?: number) => {
    const result = toggle(workout, item, index);
    if ('missing' in result) {
      // Ô thiếu số đang trống trong SQLite, còn item có thể là bản trước khi xóa số.
      focusCell({ ...item.sets[index], ...fieldPatch(result.missing, '') }, result.missing, pageY);
      return false;
    }
    return true;
  };

  const onKey = (key: Key) => {
    const focus = focusRef.current;
    if (!focus) return;
    const hit = find(focus.setId);
    if (!hit) return setFocus(null);
    const allowNegative = hit.item.exercise.type === 'bodyweight' && focus.field === 'kg';
    const text = pressKey(focus.text, key, { field: focus.field, fresh: focus.fresh, allowNegative });
    setFocus({ ...focus, text, fresh: false });
    updateSet(focus.setId, fieldPatch(focus.field, text));
  };

  const onNext = () => {
    const focus = focusRef.current;
    if (!focus) return;
    const hit = find(focus.setId);
    if (!hit) return setFocus(null);
    const [first, second] = columns(hit.item);
    if (first && second && focus.field === first.field) return focusCell(hit.set, second.field);
    if (hit.set.completed) return setFocus(null);
    if (doToggle(hit.item, hit.index)) setFocus(null);
  };

  const focusedItem = focus ? find(focus.setId) : undefined;
  const focusedPlates = !!focus && !!focusedItem && showsPlates(focusedItem.item, focus.field);
  const flash = doneFlashUntil > now;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 18, fontWeight: '700' }} numberOfLines={1}>
            {workout.name}
          </Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Text style={[{ color: colors.muted, fontSize: editing ? 13 : 16, fontWeight: '600' }, num]}>{editing ? workoutDate(workout.startedAt) : elapsed}</Text>
            <Text style={[{ color: colors.muted, fontSize: 13, alignSelf: 'center' }, num]}>{Math.round(totals.volume).toLocaleString('vi-VN')} kg</Text>
          </View>
        </View>
        {editing ? (
          <Button
            kind="primary"
            label="Xong"
            style={{ minHeight: 44 }}
            onPress={() => {
              if (!finishWorkout(workout, items)) return Alert.alert('Chưa có set nào xong', 'Đánh dấu xong ít nhất một set, hoặc xóa buổi ở màn chi tiết.');
              router.back();
            }}
          />
        ) : (
          <Button kind="primary" label="Kết thúc" style={{ minHeight: 44 }} onPress={() => router.push('/summary')} />
        )}
      </View>

      {warning && (
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.warnBg, paddingLeft: 16 }}>
          <Text style={{ flex: 1, color: colors.text, fontSize: 13 }}>{warning}</Text>
          <Button kind="ghost" label="Sửa" onPress={() => router.push('/permissions')} />
        </View>
      )}

      {(left > 0 || flash) && (
        <RestBar
          left={left}
          total={workout.restTotalSec ?? 1}
          done={flash && left === 0}
          onShift={(d) => {
            shiftWorkoutRest(workout, d);
          }}
          onSkip={() => {
            setRest(workout.id, noRest);
            setDoneFlashUntil(0);
          }}
        />
      )}

      <ScrollView
        ref={scrollRef}
        onScroll={(e) => (scrollY.current = e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={100}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: focus ? keypadHeight(focusedPlates) : 24, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        {items.length === 0 && (
          <Text style={{ color: colors.muted, padding: 16, textAlign: 'center' }}>Buổi tập chưa có bài nào. Thêm bài để bắt đầu ghi set.</Text>
        )}
        {items.map((item, i) => (
          <ExerciseBlock
            key={item.id}
            item={item}
            badges={badges[i]}
            showRest={!editing}
            focus={focus}
            onMenu={() => setMenuFor(item)}
            onRest={() => setRestFor(item)}
            onType={(set, mark) => setTypeFor({ ...set, mark })}
            onCell={focusCell}
            onToggle={(index, pageY) => {
              setFocus(null);
              doToggle(item, index, pageY);
            }}
            onFill={(set, prev) => {
              const [first, second] = columns(item);
              const patch = {};
              for (const c of [first, second]) if (c) Object.assign(patch, fieldPatch(c.field, fieldText(c.field, prev)));
              updateSet(set.id, patch);
            }}
          />
        ))}
        <Button label="Thêm bài tập" onPress={() => router.push({ pathname: '/add-exercise', params: { workoutId: workout.id } })} />
      </ScrollView>

      {focus && focusedItem && (
        <Keypad
          field={focus.field}
          label={`${exerciseTitle(focusedItem.item.exercise)}, set ${setMarks(focusedItem.item.sets.map((s) => s.setType))[focusedItem.index]}`}
          sign={focusedItem.item.exercise.type === 'bodyweight' && focus.field === 'kg'}
          nextLabel={columns(focusedItem.item)[0]?.field === focus.field ? 'Tiếp' : 'Xong'}
          plates={
            focusedPlates
              ? { result: parseKg(focus.text) === null ? null : plates(parseKg(focus.text)!, barKg(), plateSet()), bar: barKg() }
              : undefined
          }
          onKey={onKey}
          onNext={onNext}
          onHide={() => setFocus(null)}
        />
      )}

      <Sheet visible={!!typeFor} onClose={() => setTypeFor(null)} title={typeFor ? `Set ${typeFor.mark}` : undefined}>
        {(Object.keys(setTypes) as SetType[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => {
              updateSet(typeFor!.id, { setType: t });
              setTypeFor(null);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}
          >
            <Text style={[{ width: 28, fontSize: 18, fontWeight: '700', color: markColor(t) }, num]}>{t === 'normal' ? '1' : setMarks([t])[0]}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '500' }}>{setTypes[t]}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>{typeHints[t]}</Text>
            </View>
            {typeFor?.setType === t && <Text style={{ color: colors.accent, fontSize: 18 }}>✓</Text>}
          </Pressable>
        ))}
        <Text style={{ color: colors.muted, fontSize: 13, marginTop: 8 }}>RPE (mức gắng sức)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }}>
          {[...RPE_VALUES, null].map((v) => {
            const on = v !== null && typeFor?.rpe === v;
            return (
              <Pressable
                key={String(v)}
                onPress={() => {
                  updateSet(typeFor!.id, { rpe: v });
                  setTypeFor(null);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={v === null ? 'Xóa RPE' : `RPE ${formatKg(v)}`}
                style={{ minWidth: 48, height: 44, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.field }}
              >
                <Text style={[{ color: on ? colors.accentText : v === null ? colors.muted : colors.text, fontWeight: '600' }, num]}>{v === null ? 'Xóa' : formatKg(v)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Button
          kind="danger"
          label="Xóa set này"
          onPress={() => {
            deleteSet(typeFor!.id);
            if (focus?.setId === typeFor!.id) setFocus(null);
            setTypeFor(null);
          }}
        />
      </Sheet>

      <Sheet visible={!!menuFor} onClose={() => setMenuFor(null)} title={menuFor ? exerciseTitle(menuFor.exercise) : undefined}>
        {!editing && (
          <Button
            kind="ghost"
            label="Thời gian nghỉ"
            onPress={() => {
              setRestFor(menuFor);
              setMenuFor(null);
            }}
          />
        )}
        <Button
          kind="ghost"
          label="Sắp xếp bài"
          onPress={() => {
            setMenuFor(null);
            router.push({ pathname: '/reorder', params: { workoutId: workout.id } });
          }}
        />
        <Button
          kind="danger"
          label="Bỏ bài này"
          onPress={() => {
            const item = menuFor!;
            setMenuFor(null);
            confirmRemove(item, () => setFocus(null));
          }}
        />
      </Sheet>

      {restFor && <RestPicker item={restFor} onClose={() => setRestFor(null)} />}
    </SafeAreaView>
  );
}

const typeHints: Record<SetType, string> = {
  normal: 'Tính vào khối lượng',
  warmup: 'Không tính vào khối lượng',
  drop: 'Giảm mức tạ, tập tiếp không nghỉ',
  failure: 'Tập đến khi không đẩy thêm được',
};

const markColor = (t: SetType) => ({ normal: colors.text, warmup: colors.yellow, drop: '#7FADFF', failure: colors.red })[t];

function ExerciseBlock({
  item,
  badges,
  showRest,
  focus,
  onMenu,
  onRest,
  onType,
  onCell,
  onToggle,
  onFill,
}: {
  item: WorkoutItem;
  badges: Metric[][];
  showRest: boolean;
  focus: Focus | null;
  onMenu: () => void;
  onRest: () => void;
  onType: (set: SetRow, mark: string) => void;
  onCell: (set: SetRow, field: Field, pageY: number) => void;
  onToggle: (index: number, pageY: number) => void;
  onFill: (set: SetRow, prev: NonNullable<WorkoutItem['prev'][number]>) => void;
}) {
  const cols = columns(item);
  const marks = setMarks(item.sets.map((s) => s.setType));
  const type = item.exercise.type;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingTop: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.exercise, fontSize: 15, fontWeight: '600' }}>{exerciseTitle(item.exercise)}</Text>
          {showRest && (
            <Pressable onPress={onRest} hitSlop={8} accessibilityRole="button" accessibilityLabel="Đổi thời gian nghỉ">
              <Text style={[{ color: colors.muted, fontSize: 13 }, num]}>Nghỉ {formatClock(restSecondsFor(item))}</Text>
            </Pressable>
          )}
        </View>
        <IconButton label="Tùy chọn bài" glyph="⋮" color={colors.muted} onPress={onMenu} />
      </View>
      <View style={grid.row}>
        <Text style={[grid.head, grid.mark]}>Set</Text>
        <Text style={[grid.head, grid.prev]}>Lần trước</Text>
        <Text style={[grid.head, grid.cell]}>{cols[0]?.head ?? ''}</Text>
        <Text style={[grid.head, grid.cell]}>{cols[1]?.head ?? ''}</Text>
        <Text style={[grid.head, { width: 44 }]}>Xong</Text>
      </View>
      {item.sets.map((set, index) => {
        const prev = item.prev[index];
        return (
          <Fragment key={set.id}>
            <View style={[grid.row, { borderRadius: 8, backgroundColor: set.completed ? colors.doneRow : 'transparent' }]}>
              <Pressable style={grid.mark} onPress={() => onType(set, marks[index])} accessibilityLabel={`Set ${marks[index]}, ${setTypes[set.setType]}${set.rpe == null ? '' : `, RPE ${formatKg(set.rpe)}`}`}>
                <Text style={[{ color: markColor(set.setType), fontSize: 17, fontWeight: '700', textAlign: 'center' }, num]}>{marks[index]}</Text>
                {set.rpe != null && <Text style={[{ color: colors.muted, fontSize: 11, textAlign: 'center' }, num]}>{rpeLabel(set.rpe)}</Text>}
              </Pressable>
              <Pressable style={grid.prev} onPress={() => prev && onFill(set, prev)} disabled={!prev} accessibilityLabel="Điền theo lần trước">
                <Text style={[{ color: colors.muted, fontSize: 14, textAlign: 'center' }, num]} numberOfLines={1}>
                  {previousLabel(prev, type)}
                </Text>
              </Pressable>
              {cols.map((c, i) =>
                c ? (
                  <Pressable
                    key={i}
                    onPress={(e) => onCell(set, c.field, e.nativeEvent.pageY)}
                    style={[grid.cell, grid.input, focus?.setId === set.id && focus.field === c.field && { borderColor: colors.accent }]}
                  >
                    <Text style={[{ color: colors.text, fontSize: 18, fontWeight: '600' }, num]}>
                      {focus?.setId === set.id && focus.field === c.field
                        ? c.field === 'clock'
                          ? focus.text && formatClock(parseClock(focus.text)!)
                          : focus.text
                        : cellText(c.field, set, type)}
                    </Text>
                  </Pressable>
                ) : (
                  <View key={i} style={grid.cell} />
                ),
              )}
              <Pressable
                style={grid.check}
                onPress={(e) => onToggle(index, e.nativeEvent.pageY)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: set.completed }}
                accessibilityLabel="Đánh dấu hoàn thành set"
              >
                <View style={[grid.box, { backgroundColor: set.completed ? colors.green : colors.field }]}>
                  <Text style={{ color: set.completed ? colors.accentText : colors.muted, fontSize: 15, fontWeight: '800' }}>✓</Text>
                </View>
              </Pressable>
            </View>
            {badges[index]?.length > 0 && (
              <RecordChips parts={recordParts(badges[index], set, item.exercise)} style={{ marginLeft: 48, marginTop: 2, marginBottom: 6 }} />
            )}
          </Fragment>
        );
      })}
      <Button label="Thêm set" style={{ marginTop: 4, minHeight: 44, backgroundColor: colors.surface }} onPress={() => addSet(item)} />
    </View>
  );
}

const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

const KEYPAD_HEIGHT = 300; // chiều cao bàn phím số (dp), gồm thanh tiêu đề
const PLATE_ROW = 82; // hàng đòn đĩa trên bàn phím số, cao cố định để bàn phím không đổi cao khi gõ

// Ô kg của bài barbell có hàng đòn đĩa trên bàn phím số.
const showsPlates = (item: WorkoutItem, field: Field) => item.exercise.equipment === 'barbell' && field === 'kg';
const keypadHeight = (withPlates: boolean) => KEYPAD_HEIGHT + (withPlates ? PLATE_ROW : 0);

const grid = {
  row: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, paddingVertical: 2 },
  head: { color: colors.muted, fontSize: 12, textAlign: 'center' as const },
  mark: { width: 40 },
  prev: { flex: 1, minWidth: 0 },
  cell: { width: 72 },
  check: { width: 44, height: 44, alignItems: 'center' as const, justifyContent: 'center' as const },
  input: { height: 44, borderRadius: 8, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.field, alignItems: 'center' as const, justifyContent: 'center' as const },
  box: { width: 28, height: 28, borderRadius: 7, alignItems: 'center' as const, justifyContent: 'center' as const },
};

function RestBar({ left, total, done, onShift, onSkip }: { left: number; total: number; done: boolean; onShift: (d: number) => void; onSkip: () => void }) {
  return (
    <View style={{ backgroundColor: colors.surface }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${Math.min(100, (left / total) * 100)}%`, backgroundColor: '#16294B' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: done ? colors.green : colors.text, fontSize: 13 }}>{done ? 'Hết giờ nghỉ' : 'Đang nghỉ'}</Text>
          <Text style={[{ color: colors.text, fontSize: 30, fontWeight: '600', lineHeight: 34 }, num]}>{formatClock(left)}</Text>
        </View>
        {!done && (
          <>
            <Button label="−15" style={{ minHeight: 44, paddingHorizontal: 12 }} onPress={() => onShift(-15)} />
            <Button label="+15" style={{ minHeight: 44, paddingHorizontal: 12 }} onPress={() => onShift(15)} />
            <Button kind="ghost" label="Bỏ qua" style={{ paddingHorizontal: 8 }} onPress={onSkip} />
          </>
        )}
      </View>
    </View>
  );
}

function Keypad({
  field,
  label,
  sign,
  nextLabel,
  plates,
  onKey,
  onNext,
  onHide,
}: {
  field: Field;
  label: string;
  sign: boolean;
  nextLabel: string;
  plates?: { result: PlateResult | null; bar: number };
  onKey: (k: Key) => void;
  onNext: () => void;
  onHide: () => void;
}) {
  const step = { kg: '2,5', km: '0,5', clock: '1:00', reps: '1', sec: '1' }[field];
  const decimal = field === 'kg' || field === 'km';
  const left: Key | null = sign ? '±' : field === 'clock' ? '00' : decimal ? ',' : null;
  const middle: Key | null = sign ? ',' : null;
  const k = (key: Key, text: string = key, small = false) => ({ key, text, small });
  const keys = [
    k('1'), k('2'), k('3'), k('down', '−' + step, true),
    k('4'), k('5'), k('6'), k('up', '+' + step, true),
    k('7'), k('8'), k('9'), k('del', 'Xóa', true),
  ];
  return (
    <View style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 8, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 8 }}>
        <Text style={{ flex: 1, color: colors.muted, fontSize: 13 }} numberOfLines={1}>
          {label}
        </Text>
        <Button kind="ghost" label="Ẩn" onPress={onHide} style={{ minHeight: 44 }} />
      </View>
      {plates &&
        (plates.result ? (
          <PlateBar result={plates.result} bar={plates.bar} />
        ) : (
          <View style={{ height: PLATE_ROW, justifyContent: 'center', paddingLeft: 8 }}>
            <Text style={{ color: colors.muted, fontSize: 13 }}>Nhập tổng kg để xem cách xếp đĩa</Text>
          </View>
        ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {keys.map((x) => (
          <KeyButton key={x.key} text={x.text} small={x.small} onPress={() => onKey(x.key)} />
        ))}
        <KeyButton text={left ?? ''} small={left === '00'} accent={left === '±'} onPress={() => left && onKey(left)} />
        <KeyButton text="0" onPress={() => onKey('0')} />
        <KeyButton text={middle ?? ''} onPress={() => middle && onKey(middle)} />
        <KeyButton text={nextLabel} primary onPress={onNext} />
      </View>
    </View>
  );
}

// Màu đĩa chuẩn thi đấu, chiều cao và bề dày theo bản thiết kế (nới bề dày để ghi được số kg).
const PLATE_LOOK: Record<string, { fill: string; ink: string; h: number; w: number }> = {
  '25': { fill: '#E5484D', ink: '#FFFFFF', h: 72, w: 20 },
  '20': { fill: '#3B82F6', ink: '#FFFFFF', h: 72, w: 18 },
  '15': { fill: '#F5C518', ink: '#04101F', h: 62, w: 17 },
  '10': { fill: '#35B579', ink: '#FFFFFF', h: 52, w: 16 },
  '5': { fill: '#F2F3F5', ink: '#04101F', h: 40, w: 14 },
  '2.5': { fill: '#E5484D', ink: '#FFFFFF', h: 32, w: 13 },
  '1.25': { fill: '#9CA3AF', ink: '#04101F', h: 26, w: 12 },
  '0.5': { fill: '#9CA3AF', ink: '#04101F', h: 22, w: 12 },
};
const PLATE_H = 76;
const PLATE_GAP = 2;
const SHAFT_W = 16;
const STOP_W = 6;
const SLEEVE_W = 20;

// Một bên đòn và đĩa trên bàn phím khi nhập kg bài barbell.
function PlateBar({ result, bar }: { result: PlateResult; bar: number }) {
  const lines = platesLines(result, bar);
  const list = result.status === 'plates' ? result.perSide : [];
  // Nhiều đĩa quá thì thu hẹp đĩa cho vừa chỗ; chữ bên trái giữ khoảng 140 px.
  const room = Dimensions.get('window').width - 16 - 8 - 140 - SHAFT_W - STOP_W - SLEEVE_W;
  const natural = list.reduce((sum, p) => sum + PLATE_LOOK[String(p)].w + PLATE_GAP, 0);
  const scale = natural > room ? room / natural : 1;
  let x = SHAFT_W + STOP_W;
  const drawn = list.map((p) => {
    const look = PLATE_LOOK[String(p)];
    const w = look.w * scale;
    const item = { p, look, x: x + PLATE_GAP * scale, w };
    x += (look.w + PLATE_GAP) * scale;
    return item;
  });
  const width = x + SLEEVE_W;
  const mid = PLATE_H / 2;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingBottom: 6, height: PLATE_ROW }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        {lines.map((line, i) => (
          <Text key={line} style={[{ color: i === 0 ? colors.muted : colors.yellow, fontSize: 13, fontWeight: i === 0 ? '400' : '600' }, num]}>
            {line}
          </Text>
        ))}
      </View>
      {result.status !== 'belowBar' && (
        <View accessible accessibilityLabel={platesLabel(result) || lines[0]}>
          <Svg width={width} height={PLATE_H}>
            <Rect x={0} y={mid - 4} width={SHAFT_W} height={8} fill="#6B7280" />
            <Rect x={SHAFT_W} y={mid - 12} width={STOP_W} height={24} fill="#9CA3AF" />
            {drawn.map(({ p, look, x: px, w }, i) => (
              <G key={i}>
                <Rect x={px} y={mid - look.h / 2} width={w} height={look.h} rx={2} fill={look.fill} />
                {w >= 12 && (
                  <SvgText
                    x={px + w / 2}
                    y={mid + 3.5}
                    transform={`rotate(-90, ${px + w / 2}, ${mid})`}
                    textAnchor="middle"
                    fontSize={look.h < 35 ? 9 : 11}
                    fontWeight="700"
                    fill={look.ink}
                  >
                    {formatKg(p)}
                  </SvgText>
                )}
              </G>
            ))}
            <Rect x={x} y={mid - 4} width={SLEEVE_W} height={8} fill="#6B7280" />
          </Svg>
        </View>
      )}
    </View>
  );
}

function KeyButton({ text, onPress, small, primary, accent }: { text: string; onPress: () => void; small?: boolean; primary?: boolean; accent?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!text}
      accessibilityRole="button"
      accessibilityLabel={text === '±' ? 'Đổi dấu cộng trừ' : text}
      style={({ pressed }) => ({
        width: '23.5%',
        minHeight: 52,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? colors.accent : small || accent ? colors.raised : text ? colors.field : 'transparent',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={[{ color: primary ? colors.accentText : accent ? colors.yellow : colors.text, fontSize: primary ? 17 : small ? 15 : 24, fontWeight: '600' }, num]}>
        {text}
      </Text>
    </Pressable>
  );
}

function RestPicker({ item, onClose }: { item: WorkoutItem; onClose: () => void }) {
  const [sec, setSec] = useState(restSecondsFor(item));
  return (
    <Sheet visible onClose={onClose} title={`Nghỉ sau mỗi set ${exerciseTitle(item.exercise)}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 12 }}>
        <Button label="−15" onPress={() => setSec((s) => Math.max(0, s - 15))} />
        <Text style={[{ color: colors.text, fontSize: 30, fontWeight: '600', minWidth: 90, textAlign: 'center' }, num]}>{formatClock(sec)}</Text>
        <Button label="+15" onPress={() => setSec((s) => s + 15)} />
      </View>
      <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center', marginBottom: 8 }}>Chỉ áp dụng cho buổi này.</Text>
      <Button
        kind="primary"
        label="Lưu"
        onPress={() => {
          setItemRest(item, sec);
          onClose();
        }}
      />
    </Sheet>
  );
}
