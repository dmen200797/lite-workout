import { useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { type Equipment, equipment, type Muscle, muscles } from '../db/catalog';
import { exerciseImagesOf } from '../db/freeExerciseData';
import { Chip, colors, Row, Sheet, styles } from '../ui';
import { filterExercises, type LibraryFilters } from './library.ts';
import { MuscleFigure } from './MuscleMap';
import { allExercises, type Exercise, useQuery } from './store';

export const exerciseSubtitle = (e: Exercise) => `${muscles[e.primaryMuscle]}, ${equipment[e.equipment]}`;

// Danh sách bài có tìm kiếm và lọc, dùng cho tab Bài tập và màn thêm bài vào buổi.
export function ExerciseList({
  onPress,
  selected,
  showHidden,
}: {
  onPress: (e: Exercise) => void;
  selected?: Set<string>;
  showHidden?: boolean;
}) {
  const list = useQuery(allExercises);
  const [filters, setFilters] = useState<LibraryFilters>({ query: '', muscle: null, equipment: null });
  const [picker, setPicker] = useState<'muscle' | 'equipment' | null>(null);
  const { visible, hidden } = filterExercises(list, filters);
  const data: (Exercise | 'hidden')[] = showHidden && hidden.length ? [...visible, 'hidden', ...hidden] : visible;

  const options = picker === 'muscle' ? muscles : equipment;
  const choose = (key: string | null) => {
    setFilters((f) => (picker === 'muscle' ? { ...f, muscle: key as Muscle | null } : { ...f, equipment: key as Equipment | null }));
    setPicker(null);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, gap: 8 }}>
        <TextInput
          accessibilityLabel="Tìm theo tên bài"
          placeholder="Tìm theo tên bài"
          placeholderTextColor={colors.muted}
          value={filters.query}
          onChangeText={(query) => setFilters((f) => ({ ...f, query }))}
          style={styles.input}
        />
        <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 8 }}>
          <Chip label={filters.muscle ? `Nhóm cơ: ${muscles[filters.muscle]}` : 'Nhóm cơ'} active={!!filters.muscle} onPress={() => setPicker('muscle')} />
          <Chip
            label={filters.equipment ? `Dụng cụ: ${equipment[filters.equipment]}` : 'Dụng cụ'}
            active={!!filters.equipment}
            onPress={() => setPicker('equipment')}
          />
        </View>
      </View>
      <FlatList
        data={data}
        keyExtractor={(item) => (item === 'hidden' ? 'hidden' : item.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 96 }}
        ListFooterComponent={data.length ? <Text style={{ color: colors.faint, fontSize: 12, paddingVertical: 16 }}>Hình và hướng dẫn: free-exercise-db</Text> : undefined}
        ListEmptyComponent={<Text style={{ color: colors.muted, paddingVertical: 24 }}>Không có bài nào khớp. Thử bỏ bớt bộ lọc.</Text>}
        renderItem={({ item }) =>
          item === 'hidden' ? (
            <Text style={[styles.label, { marginTop: 24 }]}>Đã ẩn</Text>
          ) : (
            <Row
              title={item.name}
              subtitle={exerciseSubtitle(item)}
              onPress={() => onPress(item)}
              left={<ExerciseThumb exercise={item} />}
              right={selected && <Check on={selected.has(item.id)} />}
            />
          )
        }
      />
      <Sheet visible={picker !== null} onClose={() => setPicker(null)} title={picker === 'muscle' ? 'Nhóm cơ' : 'Dụng cụ'}>
        <ScrollView style={{ maxHeight: 420 }}>
          {[['', 'Tất cả'] as const, ...Object.entries(options)].map(([key, label]) => (
            <Pressable key={key} onPress={() => choose(key || null)} style={{ minHeight: 48, justifyContent: 'center' }}>
              <Text style={{ color: (picker === 'muscle' ? filters.muscle : filters.equipment) === (key || null) ? colors.accent : colors.text, fontSize: 15 }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}

// Hình nhỏ 40 px đầu dòng: tư thế đầu của bài, không có thì hình nhóm cơ chính.
function ExerciseThumb({ exercise }: { exercise: Exercise }) {
  const [first] = exerciseImagesOf(exercise);
  return (
    <View style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
      {first ? (
        <Image source={first} resizeMethod="resize" style={{ width: 40, height: 40 }} importantForAccessibility="no" />
      ) : (
        <MuscleFigure muscle={exercise.primaryMuscle} height={36} />
      )}
    </View>
  );
}

// Vòng chọn 24 px, vùng chạm do cả hàng đảm nhận.
export function Check({ on }: { on: boolean }) {
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: on ? 0 : 1.5,
        borderColor: colors.faint,
        backgroundColor: on ? colors.accent : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {on && <Text style={{ color: colors.accentText, fontSize: 14, fontWeight: '800' }}>✓</Text>}
    </View>
  );
}
