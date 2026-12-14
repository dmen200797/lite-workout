import { and, asc, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { FlatList, Text, View } from 'react-native';

import { db } from '../db';
import { equipment, muscles } from '../db/catalog';
import { exercises } from '../db/schema';
import { Screen } from '../ui';

export default function Exercises() {
  const { data } = useLiveQuery(
    db
      .select()
      .from(exercises)
      .where(and(isNull(exercises.deletedAt), eq(exercises.isHidden, false)))
      .orderBy(asc(exercises.name), asc(exercises.equipment)),
  );

  return (
    <Screen title={`Bài tập (${data.length})`}>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={{ paddingVertical: 10 }}>
            <Text style={{ color: '#fff', fontSize: 16 }}>
              {item.name} ({equipment[item.equipment]})
            </Text>
            <Text style={{ color: '#8e8e93' }}>{muscles[item.primaryMuscle]}</Text>
          </View>
        )}
      />
    </Screen>
  );
}
