import { type ReactNode, useLayoutEffect } from 'react';
import { Text, Vibration, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, styles } from './ui';
import { dropIndex, dropOffset, moved, shiftFor } from './workout/drag';

type Drag = { heights: SharedValue<number[]>; from: SharedValue<number>; to: SharedValue<number>; dy: SharedValue<number> };

const buzz = () => Vibration.vibrate(15);

// Danh sách đổi thứ tự bằng cách giữ nút ≡ rồi kéo; thả thì gọi onMove(from, to) một lần.
// shortcut: không tự cuộn khi kéo tới mép màn hình; thêm nếu danh sách thường dài hơn một màn.
export function DragList<T>({
  data,
  keyOf,
  onMove,
  renderItem,
  gap = 0,
}: {
  data: T[];
  keyOf: (item: T) => string;
  onMove: (from: number, to: number) => void;
  // handle là nút ≡, đặt ở mép phải của hàng.
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode;
  gap?: number;
}) {
  const drag: Drag = {
    heights: useSharedValue<number[]>([]),
    from: useSharedValue(-1),
    to: useSharedValue(-1),
    dy: useSharedValue(0),
  };
  const order = data.map(keyOf).join('|');
  // Thứ tự mới đã hiện thì bỏ độ dịch của lần kéo trước.
  useLayoutEffect(() => {
    drag.heights.value = drag.heights.value.slice(0, data.length);
    drag.from.value = -1;
    drag.to.value = -1;
    drag.dy.value = 0;
  }, [order]); // eslint-disable-line react-hooks/exhaustive-deps
  const drop = (from: number, to: number) => {
    buzz();
    onMove(from, to);
  };
  const move = (from: number, to: number) => to >= 0 && to < data.length && onMove(from, to);
  return (
    <View>
      {data.map((item, index) => (
        <DragRow key={keyOf(item)} index={index} drag={drag} gap={gap} onDrop={drop} onStep={(d) => move(index, index + d)}>
          {(handle) => renderItem(item, index, handle)}
        </DragRow>
      ))}
    </View>
  );
}

function DragRow({
  index,
  drag,
  gap,
  onDrop,
  onStep,
  children,
}: {
  index: number;
  drag: Drag;
  gap: number;
  onDrop: (from: number, to: number) => void;
  onStep: (d: -1 | 1) => void;
  children: (handle: ReactNode) => ReactNode;
}) {
  const { heights, from, to, dy } = drag;
  const style = useAnimatedStyle(() => {
    const f = from.value;
    if (f < 0) return { transform: [{ translateY: 0 }], zIndex: 0, opacity: 1 };
    if (f === index) return { transform: [{ translateY: dy.value }], zIndex: 1, opacity: 0.9 };
    return { transform: [{ translateY: withTiming(shiftFor(index, f, to.value, heights.value[f]), { duration: 150 }) }], zIndex: 0, opacity: 1 };
  });
  const pan = usePanGesture({
    activateAfterLongPress: 200,
    onActivate: () => {
      'worklet';
      from.value = index;
      to.value = index;
      dy.value = 0;
      scheduleOnRN(buzz);
    },
    onUpdate: (e) => {
      'worklet';
      if (from.value !== index) return;
      dy.value = e.translationY;
      to.value = dropIndex(heights.value, index, e.translationY);
    },
    onDeactivate: () => {
      'worklet';
      if (from.value !== index) return;
      const t = to.value;
      dy.value = withTiming(dropOffset(heights.value, index, t), { duration: 120 }, () => {
        if (t === index) {
          from.value = -1;
          return;
        }
        heights.value = moved(heights.value, index, t);
        scheduleOnRN(onDrop, index, t);
      });
    },
  });
  const handle = (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityLabel="Kéo để đổi thứ tự"
        accessibilityActions={[
          { name: 'up', label: 'Chuyển lên' },
          { name: 'down', label: 'Chuyển xuống' },
        ]}
        onAccessibilityAction={(e) => onStep(e.nativeEvent.actionName === 'up' ? -1 : 1)}
        style={styles.icon}
      >
        <Text style={{ color: colors.muted, fontSize: 26, lineHeight: 30 }}>≡</Text>
      </View>
    </GestureDetector>
  );
  return (
    <Animated.View
      style={[{ paddingBottom: gap }, style]}
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        heights.modify((list) => {
          'worklet';
          list[index] = h;
          return list;
        });
      }}
    >
      {children(handle)}
    </Animated.View>
  );
}
