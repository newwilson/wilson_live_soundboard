export type TriggerSource = 'mouse' | 'keyboard' | 'system';
export type PlaybackStatus = 'playing' | 'stopped' | 'error';
export type PadBehaviorMode = 'restart' | 'ignore' | 'toggle-stop';

export interface Sound {
  id: string;
  name: string;
  originalFileName: string;
  format: string;
  size: number;
  duration: number;
  source: {
    kind: 'indexeddb';
    blobKey: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PadAssignment {
  padId: number;
  soundId: string | null;
  label: string;
  color: string;
  triggerKey: string;
  behaviorMode: PadBehaviorMode;
  updatedAt: string;
}

export interface PlaybackItem {
  id: string;
  soundId: string;
  padId: number;
  startedAt: string;
  status: PlaybackStatus;
  sourceTrigger: TriggerSource;
  soundName: string;
}

export interface RecentHistory {
  id: string;
  soundId: string;
  soundName: string;
  padId: number;
  playedAt: string;
  triggerSource: TriggerSource;
}

export interface AppSettings {
  masterVolume: number;
  activePadCount: 4 | 8 | 12 | 16;
  fullscreenPreferred: boolean;
  keyboardShortcutsLocked: boolean;
  lastUpdatedAt: string;
}

export interface ImportedSoundFile {
  file: File;
  duration: number;
}

export interface SoundImportResult {
  sounds: Sound[];
  errors: Array<{
    fileName: string;
    reason: string;
  }>;
}
