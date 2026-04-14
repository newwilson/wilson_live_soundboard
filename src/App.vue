<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, watchEffect, type ComponentPublicInstance } from 'vue';
import { storeToRefs } from 'pinia';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import AppToolbar from './components/AppToolbar.vue';
import SoundPad from './components/SoundPad.vue';
import PlaybackPanel from './components/PlaybackPanel.vue';
import PadConfigModal from './components/PadConfigModal.vue';
import PadLayoutModal from './components/PadLayoutModal.vue';
import { useSoundboardStore } from './stores/soundboard';
import { platformAdapter } from './services/platform/platformAdapter';
import { useKeyboardShortcuts } from './services/keyboard/keyboardShortcutService';

const store = useSoundboardStore();
const { sounds, settings, playbackItems, recentHistory, loading, importErrors, lastError, selectedPad, selectedPadId, filteredSounds, searchTerm, playingPadIds, fullscreen, previewingSoundId, visiblePads, pads } =
  storeToRefs(store);
const importing = ref(false);
const configModalOpen = ref(false);
const layoutModalOpen = ref(false);
const editableContextActive = ref(false);
type SoundPadExposed = ComponentPublicInstance & { clickPad: () => void };
const padRefs = new Map<number, SoundPadExposed>();
let unlistenGlobalShortcut: UnlistenFn | null = null;

const soundMap = computed(() => new Map(sounds.value.map((sound) => [sound.id, sound])));

const importSounds = async () => {
  importing.value = true;
  try {
    const files = await platformAdapter.pickAudioFiles();
    if (files.length > 0) {
      await store.importSoundFiles(files);
    }
  } finally {
    importing.value = false;
  }
};

const triggerPad = (padId: number, source: 'mouse' | 'keyboard') => {
  void store.triggerPad(padId, source);
};

const isSoundPadExposed = (value: Element | ComponentPublicInstance | null): value is SoundPadExposed => {
  return value !== null && 'clickPad' in value;
};

const bindPadRef = (padId: number) => (instance: Element | ComponentPublicInstance | null) => {
  if (isSoundPadExposed(instance)) {
    padRefs.set(padId, instance);
    return;
  }

  padRefs.delete(padId);
};

const triggerPadClick = (padId: number) => {
  padRefs.get(padId)?.clickPad();
};

const isEditableContext = () => {
  return editableContextActive.value;
};

const isShortcutBlocked = () => {
  return configModalOpen.value || layoutModalOpen.value || isEditableContext();
};

const isTauriApp = () => '__TAURI_INTERNALS__' in window;

const refreshEditableContext = () => {
  const activeElement = document.activeElement;
  if (!(activeElement instanceof HTMLElement)) {
    editableContextActive.value = false;
    return;
  }

  editableContextActive.value =
    activeElement instanceof HTMLInputElement ||
    activeElement instanceof HTMLTextAreaElement ||
    activeElement.isContentEditable ||
    activeElement.closest('[contenteditable="true"]') !== null;
};

type GlobalShortcutPayload = { type: 'pad'; pad_id: number } | { type: 'panic' } | { type: 'toggle_lock' };

const handleGlobalShortcut = (payload: GlobalShortcutPayload) => {
  if (isShortcutBlocked()) {
    return;
  }

  if (settings.value.keyboardShortcutsLocked) {
    return;
  }

  if (payload.type === 'panic') {
    store.stopAll();
    return;
  }

  if (payload.type === 'toggle_lock') {
    toggleKeyboardShortcuts();
    return;
  }

  triggerPadClick(payload.pad_id);
};

const toggleKeyboardShortcuts = () => {
  void store.updateKeyboardShortcutsLocked(!settings.value.keyboardShortcutsLocked);
};

useKeyboardShortcuts({
  isAvailable: () => !isTauriApp(),
  isLocked: () => settings.value.keyboardShortcutsLocked,
  isDisabled: isShortcutBlocked,
  triggerPad: triggerPadClick,
  triggerPanic: () => store.stopAll(),
  toggleLocked: toggleKeyboardShortcuts
});

watchEffect(() => {
  if (!isTauriApp()) {
    return;
  }

  const enabled = !settings.value.keyboardShortcutsLocked && !isShortcutBlocked();
  void invoke('set_global_shortcuts_enabled', { enabled });
});

const openPadConfig = (padId: number) => {
  selectedPadId.value = padId;
  configModalOpen.value = true;
};

const closePadConfig = () => {
  configModalOpen.value = false;
};

const hasHiddenAssignments = (count: 4 | 8 | 12 | 16) => {
  return pads.value.some((pad) => pad.padId > count && pad.soundId);
};

const openLayoutModal = () => {
  layoutModalOpen.value = true;
};

const closeLayoutModal = () => {
  layoutModalOpen.value = false;
};

const selectPadLayout = async (count: 4 | 8 | 12 | 16) => {
  if (count < settings.value.activePadCount && hasHiddenAssignments(count)) {
    const confirmed = window.confirm(`Pad ${count + 1} 之後有已綁定音效，縮減後會先隱藏這些 pad。要繼續嗎？`);
    if (!confirmed) {
      return;
    }
  }

  await store.updateActivePadCount(count);
  layoutModalOpen.value = false;
};

const padGridClass = computed(() => `pad-grid--${settings.value.activePadCount}`);
const showShortcutHints = computed(() => !settings.value.keyboardShortcutsLocked);

const toggleFullscreen = async () => {
  const next = await platformAdapter.toggleFullscreen();
  await store.updateFullscreenPreferred(next);
};

const onFullscreenChange = () => {
  void store.updateFullscreenPreferred(platformAdapter.isFullscreen());
};

onMounted(() => {
  void store.hydrate();
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('focusin', refreshEditableContext);
  document.addEventListener('focusout', refreshEditableContext);
  refreshEditableContext();
  if (isTauriApp()) {
    void listen<GlobalShortcutPayload>('global-shortcut-trigger', (event) => {
      handleGlobalShortcut(event.payload);
    }).then((unlisten) => {
      unlistenGlobalShortcut = unlisten;
    });
  }
});

watch(
  () => settings.value.activePadCount,
  (count) => {
    document.title = `${count}-Pad Live Soundboard`;
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange);
  document.removeEventListener('focusin', refreshEditableContext);
  document.removeEventListener('focusout', refreshEditableContext);
  unlistenGlobalShortcut?.();
  unlistenGlobalShortcut = null;
  store.dispose();
});
</script>

<template>
  <div class="app-shell">
    <AppToolbar
      :master-volume="settings.masterVolume"
      :fullscreen="fullscreen"
      :importing="importing"
      :active-pad-count="settings.activePadCount"
      :keyboard-shortcuts-locked="settings.keyboardShortcutsLocked"
      @import="importSounds"
      @open-layout="openLayoutModal"
      @update:volume="store.updateMasterVolume"
      @stop-all="store.stopAll"
      @toggle-fullscreen="toggleFullscreen"
      @toggle-keyboard-shortcuts="toggleKeyboardShortcuts"
    />

    <main v-if="!loading" class="dashboard">
      <section class="stage">
        <div class="pad-grid" :class="padGridClass">
          <SoundPad
            v-for="pad in visiblePads"
            :key="pad.padId"
            :ref="bindPadRef(pad.padId)"
            :pad="pad"
            :sound="pad.soundId ? soundMap.get(pad.soundId) : undefined"
            :is-playing="playingPadIds.has(pad.padId)"
            :is-selected="selectedPadId === pad.padId"
            :show-shortcut-hint="showShortcutHints"
            @trigger="triggerPad($event, 'mouse')"
            @configure="openPadConfig"
          />
        </div>

        <div class="alerts">
          <p v-if="lastError" class="alert alert--error">{{ lastError }}</p>
          <p v-for="error in importErrors" :key="`${error.fileName}-${error.reason}`" class="alert alert--warning">
            {{ error.fileName }}: {{ error.reason }}
          </p>
        </div>
      </section>

      <aside class="status-column">
        <PlaybackPanel :playback-items="playbackItems" :recent-history="recentHistory" />
      </aside>
    </main>

    <div v-else class="loading-screen panel">載入中，正在還原音效台資料...</div>

    <PadConfigModal
      :open="configModalOpen"
      :pad="selectedPad"
      :assigned-sound="selectedPad.soundId ? soundMap.get(selectedPad.soundId) : undefined"
      :sounds="filteredSounds"
      :search-term="searchTerm"
      :previewing-sound-id="previewingSoundId"
      @close="closePadConfig"
      @update-label="store.updatePad(selectedPad.padId, { label: $event })"
      @update-color="store.updatePad(selectedPad.padId, { color: $event })"
      @update-behavior="store.updatePad(selectedPad.padId, { behaviorMode: $event })"
      @clear="store.clearPad(selectedPad.padId)"
      @update:search="searchTerm = $event"
      @preview="store.previewSound($event)"
      @assign="store.assignSoundToPad(selectedPad.padId, $event)"
    />

    <PadLayoutModal
      :open="layoutModalOpen"
      :active-pad-count="settings.activePadCount"
      :has-hidden-assignments="hasHiddenAssignments"
      @close="closeLayoutModal"
      @select="selectPadLayout"
    />
  </div>
</template>
