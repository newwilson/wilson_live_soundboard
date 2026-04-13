import type { AppSettings, PadAssignment, PadBehaviorMode } from './types/models';

export const PAD_COUNT = 16;
export const PAD_LAYOUT_OPTIONS = [4, 8, 12, 16] as const;
export const MAX_HISTORY_ITEMS = 24;
export const DEFAULT_BEHAVIOR_MODE: PadBehaviorMode = 'restart';
export const DEFAULT_PAD_COLORS = [
  '#e85d75',
  '#f08c3f',
  '#f3c969',
  '#65c18c',
  '#2ea8e5',
  '#6078ea',
  '#a66cff',
  '#d96ec1',
  '#f56b6b',
  '#f09b4b',
  '#f1d36b',
  '#77c989',
  '#36b8c8',
  '#4f8df5',
  '#845ef7',
  '#d977b6'
];

export const DEFAULT_SETTINGS: AppSettings = {
  masterVolume: 0.85,
  activePadCount: 8,
  fullscreenPreferred: false,
  keyboardShortcutsLocked: false,
  lastUpdatedAt: new Date().toISOString()
};

const PAD_TRIGGER_KEYS = ['1', '2', '3', '4', 'Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V'] as const;

export const createDefaultPads = (): PadAssignment[] =>
  Array.from({ length: PAD_COUNT }, (_, index) => ({
    padId: index + 1,
    soundId: null,
    label: '',
    color: DEFAULT_PAD_COLORS[index] ?? '#6078ea',
    triggerKey: PAD_TRIGGER_KEYS[index] ?? '',
    behaviorMode: DEFAULT_BEHAVIOR_MODE,
    updatedAt: new Date().toISOString()
  }));
