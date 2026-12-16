import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';

import type { DriveFile } from '../workout/drive';
import { Button, colors, num, Row, Screen, Sheet, Stepper } from '../ui';
import { formatBackupAt } from '../workout/backup';
import { backupToDrive, confirmSignOut, driveBackupList, googleEmail, lastDriveBackup, restoreFromDrive, signInGoogle } from '../workout/backupDrive';
import { beforeRestoreFile, exportToFile, importFromFile, restoreBeforeImport } from '../workout/backupFile';
import { formatClock, formatKg } from '../workout/input';
import { barKg, defaultRest, setSetting, useQuery } from '../workout/store';

// Cài đặt mở từ bánh răng ở Hồ sơ.
export default function Settings() {
  const bar = useQuery(barKg);
  const rest = useQuery(defaultRest);
  const email = useQuery(googleEmail);
  const lastAt = useQuery(lastDriveBackup);
  const [editing, setEditing] = useState<'bar' | 'rest' | null>(null);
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
