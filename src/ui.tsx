import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Image, Modal, Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { linePoints } from './workout/measurements';

// Màu theo bản thiết kế (màu đĩa tạ thi đấu trên nền tối).
export const colors = {
  bg: '#000000',
  surface: '#16181C',
  field: '#23262C',
  raised: '#2E3238',
  line: '#2E3238',
  text: '#F2F3F5',
  muted: '#A2A8B1',
  faint: '#5A606A',
  accent: '#4C8DFF',
  accentText: '#04101F',
  exercise: '#8AB4FF',
  green: '#35B579',
  doneRow: '#10281D',
  yellow: '#F5C518',
  red: '#FF6B6F',
  warnBg: '#2A2410',
  warnLine: '#5C4710',
  warnText: '#D9C27A',
  warnCard: '#1A1810',
};

// shortcut: font hệ thống thay vì Barlow Semi Condensed/Be Vietnam Pro của bản thiết kế; nạp font khi cần đúng thiết kế hơn.
// Màu xanh đậm của màn Hồ sơ và thẻ thống kê buổi, theo bản thiết kế.
export const navy = { bg: '#020716', card: '#07102A', line: '#16213F', active: '#1B2C55', picked: '#14264D', muted: '#9AA6BF', bar: '#26365C', barNow: '#1E90FF', spoke: '#25324F', fill: '#0A3A72', number: '#3B9BFF' };

export const num: TextStyle = { fontVariant: ['tabular-nums'] };

export function Screen({ title, children, back, right, bg }: { title: string; children?: ReactNode; back?: boolean; right?: ReactNode; bg?: string }) {
  return (
    <SafeAreaView style={[styles.screen, bg !== undefined && { backgroundColor: bg }]} edges={['top']}>
      <View style={styles.header}>
        {back && <IconButton label="Quay lại" glyph="‹" onPress={() => router.back()} />}
        <Text accessibilityRole="header" style={[styles.title, back && { fontSize: 20 }]} numberOfLines={1}>
          {title}
        </Text>
        {right}
      </View>
      {children}
    </SafeAreaView>
  );
}

export function Button({
  label,
  onPress,
  kind = 'secondary',
  style,
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const bg = { primary: colors.accent, secondary: colors.field, ghost: 'transparent', danger: 'transparent' }[kind];
  const fg = { primary: colors.accentText, secondary: colors.text, ghost: colors.accent, danger: colors.red }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }, style]}
    >
      <Text style={{ color: fg, fontSize: 15, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ label, glyph, onPress, color = colors.text }: { label: string; glyph: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={styles.icon}>
      <Text style={{ color, fontSize: 26, lineHeight: 30 }}>{glyph}</Text>
    </Pressable>
  );
}

// Biểu đồ đường, trục dọc từ nhỏ nhất đến lớn nhất; điểm cuối tô màu nhấn.
export function LineChart({ values, height, color = colors.accent }: { values: number[]; height: number; color?: string }) {
  const [width, setWidth] = useState(0);
  const pts = width ? linePoints(values, width, height) : [];
  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} importantForAccessibility="no-hide-descendants">
      {width > 0 && (
        <Svg width={width} height={height}>
          <Polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={color} strokeWidth={2} />
          {pts.map((p, i) => (
            <Circle key={i} cx={p.x} cy={p.y} r={i === pts.length - 1 ? 4 : 2.5} fill={i === pts.length - 1 ? color : '#3A4452'} />
          ))}
        </Svg>
      )}
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && { borderColor: colors.accent, backgroundColor: '#15284A' }]}
    >
      <Text style={{ color: colors.text, fontSize: 13, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}

// Thanh chọn liền khối, ví dụ Danh sách / Lịch tháng.
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  bg = colors.surface,
  activeBg = colors.field,
}: {
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
  bg?: string;
  activeBg?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: bg, borderRadius: 10, padding: 3 }}>
      {options.map(([v, label]) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: v === value }}
          onPress={() => onChange(v)}
          style={{ flex: 1, minHeight: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: v === value ? activeBg : 'transparent' }}
        >
          <Text style={{ color: v === value ? colors.text : colors.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// Huy chương kỷ lục: ảnh nét trắng, tô vàng bằng tintColor.
export function Medal({ size = 20 }: { size?: number }) {
  return <Image source={require('../assets/medal.png')} style={{ width: size, height: size, tintColor: colors.yellow }} accessibilityElementsHidden importantForAccessibility="no" />;
}

// Viên kỷ lục: huy chương, tên chỉ số nhỏ, giá trị to. valueFirst cho dạng "2 kỷ lục".
export function RecordChip({ label, value, valueFirst }: { label: string; value: string; valueFirst?: boolean }) {
  const l = <Text style={{ color: colors.warnText, fontSize: 12, fontWeight: '500' }}>{label}</Text>;
  const v = <Text style={[{ color: colors.yellow, fontSize: 15, fontWeight: '700' }, num]}>{value}</Text>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 26, paddingLeft: 4, paddingRight: 10, borderRadius: 999, backgroundColor: colors.warnBg, borderWidth: 1, borderColor: colors.warnLine }}>
      <Medal />
      {valueFirst ? v : l}
      {valueFirst ? l : v}
    </View>
  );
}

// Các viên kỷ lục của một set, xuống dòng khi hết chỗ.
export function RecordChips({ parts, style }: { parts: [string, string][]; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, style]}>
      {parts.map(([label, value]) => (
        <RecordChip key={label} label={label} value={value} />
      ))}
    </View>
  );
}

// Bảng trượt từ dưới lên; chạm nền tối để đóng.
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Đóng" />
      <View style={styles.sheet}>
        {title && <Text style={styles.sheetTitle}>{title}</Text>}
        {children}
      </View>
    </Modal>
  );
}

export function Row({ title, subtitle, onPress, left, right }: { title: string; subtitle?: string; onPress?: () => void; left?: ReactNode; right?: ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '500' }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: colors.muted, fontSize: 13 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

// Chỉnh một giá trị bằng nút − và +, dùng trong bảng trượt.
export function Stepper({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={{ paddingVertical: 8 }}>
      <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Button label="−" onPress={onMinus} style={{ minWidth: 56 }} />
        <Text style={[{ color: colors.text, fontSize: 30, fontWeight: '600', minWidth: 90, textAlign: 'center' }, num]}>{value}</Text>
        <Button label="+" onPress={onPlus} style={{ minWidth: 56 }} />
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 16, gap: 4 },
  title: { flex: 1, color: colors.text, fontSize: 26, fontWeight: '700', marginVertical: 12 },
  button: { minHeight: 48, borderRadius: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 32, gap: 4 },
  sheetTitle: { color: colors.text, fontSize: 17, fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  input: { backgroundColor: colors.surface, borderRadius: 10, minHeight: 48, paddingHorizontal: 12, color: colors.text, fontSize: 15 },
  label: { color: colors.muted, fontSize: 13, marginTop: 12, marginBottom: 6 },
});
