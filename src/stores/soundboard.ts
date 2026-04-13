import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { DEFAULT_SETTINGS, MAX_HISTORY_ITEMS, createDefaultPads } from '../constants';
import { storageService } from '../services/storage/storageService';
import { soundLibraryService } from '../services/soundLibrary/soundLibraryService';
import { audioPlaybackService } from '../services/audio/audioPlaybackService';
import type { AppSettings, PadAssignment, PlaybackItem, RecentHistory, Sound, TriggerSource } from '../types/models';
import { createId } from '../utils/id';

export const useSoundboardStore = defineStore('soundboard', () => {
  const sounds = ref<Sound[]>([]);
  const pads = ref<PadAssignment[]>(createDefaultPads());
  const settings = ref<AppSettings>(DEFAULT_SETTINGS);
  const recentHistory = ref<RecentHistory[]>([]);
  const playbackItems = ref<PlaybackItem[]>([]);
  const loading = ref(true);
  const importErrors = ref<Array<{ fileName: string; reason: string }>>([]);
  const lastError = ref<string>('');
  const selectedPadId = ref<number>(1);
  const searchTerm = ref('');
  const fullscreen = ref(false);
  const previewingSoundId = ref<string | null>(null);

  let unsubscriber: (() => void) | null = null;
  let previewUnsubscriber: (() => void) | null = null;

  const selectedPad = computed(() => pads.value.find((pad) => pad.padId === selectedPadId.value) ?? pads.value[0]);
  const visiblePads = computed(() => pads.value.filter((pad) => pad.padId <= settings.value.activePadCount));
  const filteredSounds = computed(() => {
    const keyword = searchTerm.value.trim().toLowerCase();
    if (!keyword) {
      return sounds.value;
    }
    return sounds.value.filter((sound) => {
      return (
        sound.name.toLowerCase().includes(keyword) ||
        sound.originalFileName.toLowerCase().includes(keyword)
      );
    });
  });

  const playingPadIds = computed(() => new Set(playbackItems.value.map((item) => item.padId)));

  const hydrate = async () => {
    loading.value = true;
    try {
      const [storedSounds, storedPads, storedSettings, storedHistory] = await Promise.all([
        storageService.getSounds(),
        storageService.getPadAssignments(),
        storageService.getSettings(),
        storageService.getRecentHistory()
      ]);

      sounds.value = storedSounds;
      pads.value = storedPads;
      settings.value = storedSettings;
      recentHistory.value = storedHistory;

      audioPlaybackService.setMasterVolume(storedSettings.masterVolume);
      unsubscriber = audioPlaybackService.subscribe((items) => {
        playbackItems.value = items;
      });
      previewUnsubscriber = audioPlaybackService.subscribePreview((soundId) => {
        previewingSoundId.value = soundId;
      });
    } catch (error) {
      lastError.value = error instanceof Error ? error.message : 'Failed to initialize application';
    } finally {
      loading.value = false;
    }
  };

  const importSoundFiles = async (files: File[]) => {
    importErrors.value = [];
    lastError.value = '';
    try {
      const result = await soundLibraryService.importFiles(files);
      if (result.sounds.length > 0) {
        sounds.value = await storageService.getSounds();
      }
      importErrors.value = result.errors;
    } catch (error) {
      lastError.value = error instanceof Error ? error.message : 'Sound import failed';
    }
  };

  const assignSoundToPad = async (padId: number, soundId: string | null) => {
    const updated = pads.value.map((pad) =>
      pad.padId === padId
        ? {
            ...pad,
            soundId,
            updatedAt: new Date().toISOString()
          }
        : pad
    );

    pads.value = updated;
    await storageService.savePadAssignments(updated);
  };

  const updatePad = async (padId: number, patch: Partial<PadAssignment>) => {
    pads.value = pads.value.map((pad) =>
      pad.padId === padId
        ? {
            ...pad,
            ...patch,
            updatedAt: new Date().toISOString()
          }
        : pad
    );
    await storageService.savePadAssignments(pads.value);
  };

  const clearPad = async (padId: number) => {
    await updatePad(padId, { soundId: null, label: '' });
  };

  const updateMasterVolume = async (value: number) => {
    settings.value = {
      ...settings.value,
      masterVolume: value,
      lastUpdatedAt: new Date().toISOString()
    };
    audioPlaybackService.setMasterVolume(value);
    await storageService.saveSettings(settings.value);
  };

  const updateFullscreenPreferred = async (value: boolean) => {
    settings.value = {
      ...settings.value,
      fullscreenPreferred: value,
      lastUpdatedAt: new Date().toISOString()
    };
    fullscreen.value = value;
    await storageService.saveSettings(settings.value);
  };

  const updateKeyboardShortcutsLocked = async (value: boolean) => {
    settings.value = {
      ...settings.value,
      keyboardShortcutsLocked: value,
      lastUpdatedAt: new Date().toISOString()
    };
    await storageService.saveSettings(settings.value);
  };

  const updateActivePadCount = async (value: AppSettings['activePadCount']) => {
    settings.value = {
      ...settings.value,
      activePadCount: value,
      lastUpdatedAt: new Date().toISOString()
    };
    if (selectedPadId.value > value) {
      selectedPadId.value = 1;
    }
    await storageService.saveSettings(settings.value);
  };

  const triggerPad = async (padId: number, sourceTrigger: TriggerSource) => {
    const pad = pads.value.find((item) => item.padId === padId);
    if (!pad?.soundId) {
      return;
    }
    const sound = sounds.value.find((item) => item.id === pad.soundId);
    if (!sound) {
      lastError.value = `Pad ${padId} 綁定的音效不存在`;
      return;
    }

    try {
      await audioPlaybackService.play({ sound, pad, sourceTrigger });
      const historyEntry: RecentHistory = {
        id: createId('history'),
        soundId: sound.id,
        soundName: sound.name,
        padId,
        playedAt: new Date().toISOString(),
        triggerSource: sourceTrigger
      };
      recentHistory.value = [historyEntry, ...recentHistory.value].slice(0, MAX_HISTORY_ITEMS);
      await storageService.saveRecentHistory(recentHistory.value);
    } catch (error) {
      lastError.value = error instanceof Error ? error.message : 'Playback failed';
    }
  };

  const stopAll = () => {
    audioPlaybackService.stopAll();
  };

  const previewSound = async (soundId: string) => {
    const sound = sounds.value.find((item) => item.id === soundId);
    if (!sound) {
      lastError.value = '找不到要預覽的音效';
      return;
    }

    try {
      await audioPlaybackService.preview(sound);
    } catch (error) {
      lastError.value = error instanceof Error ? error.message : 'Preview failed';
    }
  };

  const dispose = () => {
    unsubscriber?.();
    previewUnsubscriber?.();
    unsubscriber = null;
    previewUnsubscriber = null;
  };

  return {
    sounds,
    pads,
    settings,
    recentHistory,
    playbackItems,
    loading,
    importErrors,
    lastError,
    selectedPadId,
    selectedPad,
    visiblePads,
    searchTerm,
    filteredSounds,
    playingPadIds,
    fullscreen,
    previewingSoundId,
    hydrate,
    importSoundFiles,
    assignSoundToPad,
    updatePad,
    clearPad,
    updateMasterVolume,
    updateActivePadCount,
    updateFullscreenPreferred,
    updateKeyboardShortcutsLocked,
    triggerPad,
    previewSound,
    stopAll,
    dispose
  };
});
