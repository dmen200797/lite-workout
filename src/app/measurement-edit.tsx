import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Button, colors, Screen, Sheet, styles } from '../ui';
import { type Angle, ANGLES, dateKey, dateLabel, formatMeasure, type MeasureKey, MEASURES, type MeasureValues, parseMeasure } from '../workout/measurements';
import { deletePhotoFile, keepPhoto, pickPhoto } from '../workout/photos';
import { Thumb } from '../workout/PhotoView';
import { deleteMeasurement, getMeasurement, saveMeasurement } from '../workout/store';

// Ảnh của một góc trên màn sửa: ảnh đã lưu (id, tên file) hoặc ảnh vừa chụp/chọn (uri tạm), null là trống.
type Slot = { id: string; fileName: string } | { uri: string } | null;

// Ghi mới hoặc sửa một lần đo. Khác màn đang tập: chỉ ghi xuống SQLite khi bấm Lưu.
export default function MeasurementEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [saved] = useState(() => (id ? getMeasurement(id) : undefined));
  const [date, setDate] = useState(saved?.date ?? dateKey(Date.now()));
  const [texts, setTexts] = useState<Record<MeasureKey, string>>(
    () => Object.fromEntries(MEASURES.map((m) => [m.key, saved?.[m.key] != null ? formatMeasure(saved[m.key]!) : ''])) as Record<MeasureKey, string>,
  );
  const [slots, setSlots] = useState<Record<Angle, Slot>>(() => {
    const p = (a: Angle) => saved?.photos.find((x) => x.angle === a);
    return Object.fromEntries(ANGLES.map(({ angle }) => [angle, p(angle) ? { id: p(angle)!.id, fileName: p(angle)!.fileName } : null])) as Record<Angle, Slot>;
  });
  const [dirty, setDirty] = useState(false);
  const [menuFor, setMenuFor] = useState<Angle | null>(null);
  const [saving, setSaving] = useState(false);

  const parsed = MEASURES.map((m) => [m.key, parseMeasure(texts[m.key], m.key)] as const);
  const invalid = parsed.some(([, v]) => v === 'invalid');
  const empty = parsed.every(([, v]) => v === null) && ANGLES.every(({ angle }) => !slots[angle]);

  const allowLeave = usePreventRemove(dirty && !saving, ({ repeat }) =>
    Alert.alert('Bỏ thay đổi?', 'Các số và ảnh vừa nhập chưa được lưu.', [
      { text: 'Ở lại', style: 'cancel' },
      { text: 'Bỏ', style: 'destructive', onPress: repeat },
    ]),
  );

  // Tắt chặn rời màn rồi mới quay lại: trạng thái chặn chỉ đổi sau lần vẽ lại.
  const leave = () => {
    allowLeave();
    setTimeout(() => router.back(), 0);
  };

  if (id && !saved) return <Screen back title="Không tìm thấy lần ghi" />;

  const edit = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setDirty(true);
  };
  const setSlot = (angle: Angle, slot: Slot) => edit(setSlots)((s) => ({ ...s, [angle]: slot }));

  const pick = async (angle: Angle, source: 'camera' | 'library') => {
    setMenuFor(null);
    const uri = await pickPhoto(source);
    if (uri) setSlot(angle, { uri });
  };

  const save = async () => {
    setSaving(true);
    try {
      const old = saved?.photos ?? [];
      const addPhotos: { angle: Angle; fileName: string }[] = [];
      for (const { angle } of ANGLES) {
        const s = slots[angle];
        if (s && 'uri' in s) addPhotos.push({ angle, fileName: await keepPhoto(s.uri) });
      }
      // Ảnh cũ không còn ở ô nào (bỏ hoặc thay ảnh mới) thì xóa mềm.
      const kept = new Set(ANGLES.map(({ angle }) => slots[angle]).flatMap((s) => (s && 'id' in s ? [s.id] : [])));
      const removed = old.filter((p) => !kept.has(p.id));
      const values = Object.fromEntries(parsed.map(([k, v]) => [k, v === 'invalid' ? null : v])) as MeasureValues;
      saveMeasurement({ id, date, values, addPhotos, removePhotoIds: removed.map((p) => p.id) });
      removed.forEach((p) => deletePhotoFile(p.fileName));
      leave();
    } catch (e) {
      setSaving(false);
      Alert.alert('Không lưu được', (e as Error).message);
    }
  };

  const remove = () =>
    Alert.alert(`Xóa lần ghi ngày ${dateLabel(date)}?`, 'Số đo và ảnh của lần này sẽ bị xóa.', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => {
          deleteMeasurement(id!).forEach(deletePhotoFile);
          leave();
        },
      },
    ]);

  const pickDate = () => {
    const [y, m, d] = date.split('-').map(Number);
    DateTimePickerAndroid.open({
      value: new Date(y, m - 1, d),
      mode: 'date',
      maximumDate: new Date(),
      onChange: (e, picked) => e.type === 'set' && picked && edit(setDate)(dateKey(picked)),
    });
  };

  return (
    <Screen back title={id ? 'Sửa chỉ số' : 'Ghi chỉ số'} right={<Button kind="ghost" label="Lưu" disabled={invalid || empty || saving} onPress={save} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Ngày</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Ngày ${dateLabel(date)}, chạm để đổi`} onPress={pickDate} style={[styles.input, { justifyContent: 'center' }]}>
          <Text style={{ color: colors.text, fontSize: 15 }}>{dateLabel(date)}</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>
          {MEASURES.map((m) => {
            const bad = parseMeasure(texts[m.key], m.key) === 'invalid';
            return (
              <View key={m.key} style={{ flexGrow: 1, flexBasis: '40%' }}>
                <Text style={styles.label}>
                  {m.label} ({m.unit})
                </Text>
                <TextInput
                  value={texts[m.key]}
                  onChangeText={(t) => edit(setTexts)((s) => ({ ...s, [m.key]: t }))}
                  keyboardType="decimal-pad"
                  accessibilityLabel={`${m.label}, ${m.unit}`}
                  style={[styles.input, bad && { borderWidth: 1, borderColor: colors.red }]}
                />
              </View>
            );
          })}
        </View>
        <Text style={[styles.label, { marginTop: 24 }]}>Ảnh tiến độ</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {ANGLES.map(({ angle, label }) => {
            const s = slots[angle];
            return (
              <Pressable key={angle} accessibilityRole="button" accessibilityLabel={`Ảnh ${label}`} onPress={() => setMenuFor(angle)} style={{ flex: 1, gap: 4 }}>
                {s ? (
                  <Thumb fileName={'fileName' in s ? s.fileName : undefined} uri={'uri' in s ? s.uri : undefined} width="100%" />
                ) : (
                  <View style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: colors.muted, fontSize: 28 }}>+</Text>
                  </View>
                )}
                <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={{ color: colors.muted, fontSize: 13, marginTop: 8 }}>Ảnh chỉ lưu trong app, không hiện trong thư viện ảnh của máy.</Text>
        {id && <Button kind="danger" label="Xóa lần ghi" style={{ marginTop: 24 }} onPress={remove} />}
      </ScrollView>
      <Sheet visible={!!menuFor} onClose={() => setMenuFor(null)} title={menuFor ? `Ảnh ${ANGLES.find((a) => a.angle === menuFor)!.label}` : undefined}>
        {menuFor && (
          <>
            <Button kind="ghost" label="Chụp ảnh" onPress={() => pick(menuFor, 'camera')} />
            <Button kind="ghost" label="Chọn từ máy" onPress={() => pick(menuFor, 'library')} />
            {slots[menuFor] && (
              <Button
                kind="danger"
                label="Bỏ ảnh"
                onPress={() => {
                  setSlot(menuFor, null);
                  setMenuFor(null);
                }}
              />
            )}
          </>
        )}
      </Sheet>
    </Screen>
  );
}
