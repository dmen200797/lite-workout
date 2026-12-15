import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Modal, Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
};

// shortcut: font hệ thống thay vì Barlow Semi Condensed/Be Vietnam Pro của bản thiết kế; nạp font khi cần đúng thiết kế hơn.
export const num: TextStyle = { fontVariant: ['tabular-nums'] };

export function Screen({ title, children, back, right }: { title: string; children?: ReactNode; back?: boolean; right?: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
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

export function Row({ title, subtitle, onPress, right }: { title: string; subtitle?: string; onPress?: () => void; right?: ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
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
