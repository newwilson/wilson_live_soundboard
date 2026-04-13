<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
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

const toggleFullscreen = async () => {
  const next = await platformAdapter.toggleFullscreen();
  await store.updateFullscreenPreferred(next);
};

const onFullscreenChange = () => {
  void store.updateFullscreenPreferred(platformAdapter.isFullscreen());
};

useKeyboardShortcuts((padId) => {
  triggerPad(padId, 'keyboard');
});

onMounted(() => {
  void store.hydrate();
  document.addEventListener('fullscreenchange', onFullscreenChange);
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
      @import="importSounds"
      @open-layout="openLayoutModal"
      @update:volume="store.updateMasterVolume"
      @stop-all="store.stopAll"
      @toggle-fullscreen="toggleFullscreen"
    />

    <main v-if="!loading" class="dashboard">
      <section class="stage">
        <div class="pad-grid" :class="padGridClass">
          <SoundPad
            v-for="pad in visiblePads"
            :key="pad.padId"
            :pad="pad"
            :sound="pad.soundId ? soundMap.get(pad.soundId) : undefined"
            :is-playing="playingPadIds.has(pad.padId)"
            :is-selected="selectedPadId === pad.padId"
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
