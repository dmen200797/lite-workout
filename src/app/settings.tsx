import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import type { DriveFile } from '../workout/drive';
import { Button, colors, num, Row, Screen, Sheet, Stepper } from '../ui';
import { formatBackupAt } from '../workout/backup';
import { backupToDrive, confirmSignOut, driveBackupList, googleEmail, lastDriveBackup, restoreFromDrive, signInGoogle } from '../workout/backupDrive';
import { beforeRestoreFile, exportToFile, importFromFile, restoreBeforeImport } from '../workout/backupFile';
import { formatClock, formatKg } from '../workout/input';
import { MAX_PAIRS, PLATES, type PlateSet, plateSetSummary } from '../workout/plates';
import { barKg, defaultRest, plateSet, setSetting, useQuery } from '../workout/store';

// Cài đặt mở từ bánh răng ở Hồ sơ.
export default function Settings() {
  const bar = useQuery(barKg);
  const rest = useQuery(defaultRest);
  const plateSetNow = useQuery(plateSet);
  const email = useQuery(googleEmail);
  const lastAt = useQuery(lastDriveBackup);
  const [editing, setEditing] = useState<'bar' | 'rest' | 'plates' | null>(null);
  // Danh sách bản sao lưu trên Drive: 'loading' khi đang tải, null khi đóng.
  const [backups, setBackups] = useState<DriveFile[] | 'loading' | null>(null);
  const openBackups = async () => {
    setBackups('loading');
    setBackups(await driveBackupList());
  };
  return (
    <Screen back title="Cài đặt">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 8 }}>
          Tập luyện
        </Text>
        <Row title="Đòn barbell" onPress={() => setEditing('bar')} right={<Value text={`${formatKg(bar)} kg`} />} />
        <Row title="Bộ đĩa" subtitle="Số đĩa có để tính đĩa cho bài barbell" onPress={() => setEditing('plates')} right={<Value text={plateSetSummary(plateSetNow)} />} />
        <Row title="Thời gian nghỉ mặc định" onPress={() => setEditing('rest')} right={<Value text={formatClock(rest)} />} />
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 24 }}>
          Thông báo
        </Text>
        <Row title="Quyền thông báo và pin" subtitle="Để báo hết giờ nghỉ đúng lúc khi tắt màn hình" onPress={() => router.push('/permissions')} right={<Value text="" />} />
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 24 }}>
          Sao lưu Google Drive
        </Text>
        {email ? (
          <Row title={email} subtitle="Chạm để đăng xuất" onPress={() => confirmSignOut(email)} right={<Value text="" />} />
        ) : (
          <Row title="Đăng nhập Google" subtitle="Để tự sao lưu sau mỗi buổi tập" onPress={signInGoogle} right={<Value text="" />} />
        )}
        <Row
          title="Sao lưu ngay"
          subtitle={!email ? 'Cần đăng nhập Google' : lastAt ? `Gần nhất: ${formatBackupAt(lastAt)}` : 'Chưa sao lưu'}
          onPress={email ? () => backupToDrive('manual') : undefined}
          right={<Value text="" />}
        />
        <Row
          title="Khôi phục từ bản sao lưu"
          subtitle={email ? 'Chọn một trong 10 bản gần nhất' : 'Cần đăng nhập Google'}
          onPress={email ? openBackups : undefined}
          right={<Value text="" />}
        />
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 24 }}>
          Dữ liệu
        </Text>
        <Row title="Xuất file JSON" subtitle="Lưu toàn bộ dữ liệu ra thư mục trên máy" onPress={exportToFile} right={<Value text="" />} />
        <Row title="Nhập từ file JSON" subtitle="Thay toàn bộ dữ liệu trên máy" onPress={importFromFile} right={<Value text="" />} />
        {beforeRestoreFile().exists && (
          <Row title="Khôi phục dữ liệu trước lần nhập gần nhất" subtitle="Dùng khi lỡ nhập nhầm file" onPress={restoreBeforeImport} right={<Value text="" />} />
        )}
      </ScrollView>
      {backups !== null && (
        <Sheet visible onClose={() => setBackups(null)} title="Khôi phục từ bản sao lưu">
          {backups === 'loading' ? (
            <ActivityIndicator color={colors.text} style={{ marginVertical: 24 }} />
          ) : backups.length === 0 ? (
            <Text style={{ color: colors.muted, textAlign: 'center', marginVertical: 24 }}>Chưa có bản sao lưu nào trên Google Drive.</Text>
          ) : (
            <ScrollView style={{ maxHeight: 480 }}>
              {backups.map((f) => (
                <Row
                  key={f.id}
                  title={formatBackupAt(Date.parse(f.createdTime))}
                  subtitle={f.name}
                  onPress={() => {
                    setBackups(null);
                    restoreFromDrive(f.id);
                  }}
                  right={<Value text="" />}
                />
              ))}
            </ScrollView>
          )}
        </Sheet>
      )}
      {editing === 'bar' && (
        <Edit title="Đòn barbell" note="Dùng cho công cụ tính đĩa." initial={bar} step={2.5} min={2.5} format={(v) => `${formatKg(v)} kg`} onSave={(v) => setSetting('barKg', String(v))} onClose={() => setEditing(null)} />
      )}
      {editing === 'plates' && <PlatesEdit initial={plateSetNow} onClose={() => setEditing(null)} />}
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

// Mỗi cỡ đĩa một dòng: số cặp, 0 là tắt.
function PlatesEdit({ initial, onClose }: { initial: PlateSet; onClose: () => void }) {
  const [set, setSet] = useState(initial);
  const change = (key: string, d: number) => setSet((s) => ({ ...s, [key]: Math.min(MAX_PAIRS, Math.max(0, s[key] + d)) }));
  return (
    <Sheet visible onClose={onClose} title="Bộ đĩa">
      <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 4 }}>Số cặp mỗi cỡ. Công cụ tính đĩa chỉ dùng đĩa đang có.</Text>
      <ScrollView style={{ maxHeight: 480 }}>
        {PLATES.map((p) => {
          const key = String(p);
          const n = set[key];
          return (
            <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 }}>
              <Text style={[{ flex: 1, color: colors.text, fontSize: 17, fontWeight: '600' }, num]}>{formatKg(p)} kg</Text>
              <Button label="−" onPress={() => change(key, -1)} disabled={n === 0} style={{ minWidth: 56 }} />
              <Text style={[{ color: n ? colors.text : colors.muted, fontSize: 17, fontWeight: '600', minWidth: 72, textAlign: 'center' }, num]}>{n ? `${n} cặp` : 'Tắt'}</Text>
              <Button label="+" onPress={() => change(key, 1)} disabled={n === MAX_PAIRS} style={{ minWidth: 56 }} />
            </View>
          );
        })}
      </ScrollView>
      <Button
        kind="primary"
        label="Lưu"
        style={{ marginTop: 8 }}
        onPress={() => {
          setSetting('plates', JSON.stringify(set));
          onClose();
        }}
      />
    </Sheet>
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
