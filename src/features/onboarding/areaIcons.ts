import type React from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { FocusArea } from './model';

export const areaIcons: Record<FocusArea, React.ComponentProps<typeof Ionicons>['name']> = {
  vocabulary: 'text-outline',
  grammar: 'library-outline',
  listening: 'headset-outline',
  speaking: 'mic-outline',
  pronunciation: 'volume-high-outline',
  writing: 'create-outline',
  expressions: 'chatbubbles-outline',
};
