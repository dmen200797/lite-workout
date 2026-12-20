import { Image, type ImageStyle, View } from 'react-native';

import type { Muscle } from '../db/catalog';
import type { Level } from './profile';

// Hình người mặt trước và sau, tô nhóm cơ theo mức. App không có hòa trộn multiply nên chồng ba lớp ảnh (xem assets/muscles/README.md).

const images = {
  front: {
    body: require('../../assets/muscles/front-body.png'),
    shade: require('../../assets/muscles/front-shade.png'),
    muscles: {
      chest: require('../../assets/muscles/front-chest.png'),
      shoulders: require('../../assets/muscles/front-shoulders.png'),
      biceps: require('../../assets/muscles/front-biceps.png'),
      triceps: require('../../assets/muscles/front-triceps.png'),
      forearms: require('../../assets/muscles/front-forearms.png'),
      abs: require('../../assets/muscles/front-abs.png'),
      back: require('../../assets/muscles/front-back.png'),
      traps: require('../../assets/muscles/front-traps.png'),
      lowerBack: require('../../assets/muscles/front-lowerBack.png'),
      quads: require('../../assets/muscles/front-quads.png'),
      hamstrings: require('../../assets/muscles/front-hamstrings.png'),
      glutes: require('../../assets/muscles/front-glutes.png'),
      abductors: require('../../assets/muscles/front-abductors.png'),
      adductors: require('../../assets/muscles/front-adductors.png'),
      calves: require('../../assets/muscles/front-calves.png'),
    } as Partial<Record<Muscle, number>>,
  },
  back: {
    body: require('../../assets/muscles/back-body.png'),
    shade: require('../../assets/muscles/back-shade.png'),
    muscles: {
      shoulders: require('../../assets/muscles/back-shoulders.png'),
      biceps: require('../../assets/muscles/back-biceps.png'),
      triceps: require('../../assets/muscles/back-triceps.png'),
      forearms: require('../../assets/muscles/back-forearms.png'),
      abs: require('../../assets/muscles/back-abs.png'),
      back: require('../../assets/muscles/back-back.png'),
      traps: require('../../assets/muscles/back-traps.png'),
      lowerBack: require('../../assets/muscles/back-lowerBack.png'),
      quads: require('../../assets/muscles/back-quads.png'),
      hamstrings: require('../../assets/muscles/back-hamstrings.png'),
      glutes: require('../../assets/muscles/back-glutes.png'),
      abductors: require('../../assets/muscles/back-abductors.png'),
      adductors: require('../../assets/muscles/back-adductors.png'),
      calves: require('../../assets/muscles/back-calves.png'),
    } as Partial<Record<Muscle, number>>,
  },
};

export const levelColors: Record<Level, string> = { 1: '#A9D0FF', 2: '#6AAEFF', 3: '#2F86F5', 4: '#0B5BD0' };
export const untrainedColor = '#D5DAE4';
const skin = '#E8ECF6';

export function MuscleMap({ levels, width, gap = 8, vertical }: { levels: Partial<Record<Muscle, Level>>; width: number; gap?: number; vertical?: boolean }) {
  return (
    <View style={{ flexDirection: vertical ? 'column' : 'row', justifyContent: 'center', gap }}>
      <Figure view="front" levels={levels} width={width} />
      <Figure view="back" levels={levels} width={width} />
    </View>
  );
}

const backMuscles: Muscle[] = ['back', 'lowerBack', 'traps', 'triceps', 'hamstrings', 'glutes', 'calves'];

// Một mặt có nhóm cơ chính, cho hình nhỏ của bài không có hình động tác. Cardio và toàn thân: mặt trước, không tô.
export function MuscleFigure({ muscle, height }: { muscle: Muscle; height: number }) {
  return <Figure view={backMuscles.includes(muscle) ? 'back' : 'front'} levels={{ [muscle]: 4 }} width={height / 2.2} decorative />;
}

function Figure({ view, levels, width, decorative }: { view: 'front' | 'back'; levels: Partial<Record<Muscle, Level>>; width: number; decorative?: boolean }) {
  const img = images[view];
  const layer: ImageStyle = { position: 'absolute', left: 0, top: 0, width, height: width * 2.2 };
  return (
    <View
      accessible={!decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      accessibilityLabel={view === 'front' ? 'Nhóm cơ mặt trước' : 'Nhóm cơ mặt sau'}
      style={{ width, height: width * 2.2 }}
    >
      <Image source={img.body} style={[layer, { tintColor: skin }]} />
      {(Object.entries(levels) as [Muscle, Level][]).map(([m, level]) =>
        img.muscles[m] === undefined ? null : <Image key={m} source={img.muscles[m]} style={[layer, { tintColor: levelColors[level] }]} />,
      )}
      <Image source={img.shade} style={layer} />
    </View>
  );
}
