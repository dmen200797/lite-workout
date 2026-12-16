import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { Button, colors, num, Row, Screen, Sheet, Stepper } from '../ui';
import { beforeRestoreFile, exportToFile, importFromFile, restoreBeforeImport } from '../workout/backupFile';
import { formatClock, formatKg } from '../workout/input';
import { barKg, defaultRest, setSetting, useQuery } from '../workout/store';

// Cài đặt mở từ bánh răng ở Hồ sơ. Sao lưu Google Drive thêm ở v0.7.
export default function Settings() {
  const bar = useQuery(barKg);
  const rest = useQuery(defaultRest);
  const [editing, setEditing] = useState<'bar' | 'rest' | null>(null);
  return (
    <Screen back title="Cài đặt">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 8 }}>
          Tập luyện
        </Text>
        <Row title="Đòn barbell" onPress={() => setEditing('bar')} right={<Value text={`${formatKg(bar)} kg`} />} />
        <Row title="Thời gian nghỉ mặc định" onPress={() => setEditing('rest')} right={<Value text={formatClock(rest)} />} />
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 24 }}>
          Thông báo
        </Text>
        <Row title="Quyền thông báo và pin" subtitle="Để báo hết giờ nghỉ đúng lúc khi tắt màn hình" onPress={() => router.push('/permissions')} right={<Value text="" />} />
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 24 }}>
          Dữ liệu
        </Text>
        <Row title="Xuất file JSON" subtitle="Lưu toàn bộ dữ liệu ra thư mục trên máy" onPress={exportToFile} right={<Value text="" />} />
        <Row title="Nhập từ file JSON" subtitle="Thay toàn bộ dữ liệu trên máy" onPress={importFromFile} right={<Value text="" />} />
        {beforeRestoreFile().exists && (
          <Row title="Khôi phục dữ liệu trước lần nhập gần nhất" subtitle="Dùng khi lỡ nhập nhầm file" onPress={restoreBeforeImport} right={<Value text="" />} />
        )}
      </ScrollView>
      {editing === 'bar' && (
        <Edit title="Đòn barbell" note="Dùng cho công cụ tính đĩa." initial={bar} step={2.5} min={2.5} format={(v) => `${formatKg(v)} kg`} onSave={(v) => setSetting('barKg', String(v))} onClose={() => setEditing(null)} />
      )}
      {editing === 'rest' && (
        <Edit
          title="Thời gian nghỉ mặc định"
          note="Áp dụng cho bài chưa đặt thời gian nghỉ riêng."
          initial={rest}
          step={15}
          min={0}
          format={formatClock}
          onSave={(v) => setSetting('restSeconds', String(v))}
          onClose={() => setEditing(null)}
        />
      )}
    </Screen>
  );
}

function Value({ text }: { text: string }) {
  return (
    <Text style={[{ color: colors.muted, fontSize: 17, fontWeight: '600' }, num]}>
      {text} <Text style={{ fontSize: 20 }}>›</Text>
    </Text>
  );
}

function Edit(p: { title: string; note: string; initial: number; step: number; min: number; format: (v: number) => string; onSave: (v: number) => void; onClose: () => void }) {
  const [value, setValue] = useState(p.initial);
  return (
    <Sheet visible onClose={p.onClose} title={p.title}>
      <Stepper label={p.note} value={p.format(value)} onMinus={() => setValue((v) => Math.max(p.min, v - p.step))} onPlus={() => setValue((v) => v + p.step)} />
      <Button
        kind="primary"
        label="Lưu"
        onPress={() => {
          p.onSave(value);
          p.onClose();
        }}
      />
    </Sheet>
  );
}
