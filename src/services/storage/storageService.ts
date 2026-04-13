import { DEFAULT_SETTINGS, createDefaultPads } from '../../constants';
import type { AppSettings, PadAssignment, RecentHistory, Sound } from '../../types/models';
import { db, type PersistedSettingsRecord, type PersistedSoundBlob } from './db';

export interface StorageService {
  getSounds(): Promise<Sound[]>;
  saveSounds(sounds: Sound[]): Promise<void>;
  saveSoundBlob(id: string, blob: Blob): Promise<void>;
  getSoundBlob(id: string): Promise<Blob | null>;
  getPadAssignments(): Promise<PadAssignment[]>;
  savePadAssignments(pads: PadAssignment[]): Promise<void>;
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
  getRecentHistory(): Promise<RecentHistory[]>;
  saveRecentHistory(history: RecentHistory[]): Promise<void>;
}

class IndexedDbStorageService implements StorageService {
  private normalizeSound(sound: Sound): Sound {
    return {
      ...sound,
      source: {
        ...sound.source
      }
    };
  }

  private normalizePad(pad: PadAssignment): PadAssignment {
    return {
      ...pad
    };
  }

  private normalizeSettings(settings: AppSettings): AppSettings {
    return {
      ...settings
    };
  }

  private normalizeHistoryItem(item: RecentHistory): RecentHistory {
    return {
      ...item
    };
  }

  async getSounds(): Promise<Sound[]> {
    const sounds = await db.getAll<Sound>('sounds');
    return sounds.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async saveSounds(sounds: Sound[]): Promise<void> {
    await db.putMany('sounds', sounds.map((sound) => this.normalizeSound(sound)));
  }

  async saveSoundBlob(id: string, blob: Blob): Promise<void> {
    const record: PersistedSoundBlob = { id, blob };
    await db.put('soundBlobs', record);
  }

  async getSoundBlob(id: string): Promise<Blob | null> {
    const record = await db.getByKey<PersistedSoundBlob>('soundBlobs', id);
    return record?.blob ?? null;
  }

  async getPadAssignments(): Promise<PadAssignment[]> {
    const pads = await db.getAll<PadAssignment>('padAssignments');
    if (pads.length === 0) {
      const defaults = createDefaultPads();
      await this.savePadAssignments(defaults);
      return defaults;
    }

    const storedById = new Map(pads.map((pad) => [pad.padId, pad]));
    const mergedPads = createDefaultPads().map((defaultPad) => {
      const storedPad = storedById.get(defaultPad.padId);
      return storedPad
        ? {
            ...storedPad,
            ...defaultPad,
            soundId: storedPad.soundId,
            label: storedPad.label,
            color: storedPad.color,
            behaviorMode: storedPad.behaviorMode ?? defaultPad.behaviorMode,
            updatedAt: storedPad.updatedAt ?? defaultPad.updatedAt
          }
        : defaultPad;
    });

    const requiresMigration =
      mergedPads.length !== pads.length ||
      mergedPads.some((pad, index) => {
        const storedPad = pads[index];
        return !storedPad || storedPad.triggerKey !== pad.triggerKey;
      });

    if (requiresMigration) {
      await this.savePadAssignments(mergedPads);
    }

    return mergedPads.sort((a, b) => a.padId - b.padId);
  }

  async savePadAssignments(pads: PadAssignment[]): Promise<void> {
    await db.putMany('padAssignments', pads.map((pad) => this.normalizePad(pad)));
  }

  async getSettings(): Promise<AppSettings> {
    const record = await db.getByKey<PersistedSettingsRecord>('settings', 'app');
    return {
      ...DEFAULT_SETTINGS,
      ...(record?.value ?? {})
    };
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    const record: PersistedSettingsRecord = { id: 'app', value: this.normalizeSettings(settings) };
    await db.put('settings', record);
  }

  async getRecentHistory(): Promise<RecentHistory[]> {
    const history = await db.getAll<RecentHistory>('recentHistory');
    return history.sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  }

  async saveRecentHistory(history: RecentHistory[]): Promise<void> {
    await Promise.all((await db.getAll<RecentHistory>('recentHistory')).map((item) => db.delete('recentHistory', item.id)));
    await db.putMany('recentHistory', history.map((item) => this.normalizeHistoryItem(item)));
  }
}

export const storageService: StorageService = new IndexedDbStorageService();
