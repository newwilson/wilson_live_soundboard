<script setup lang="ts">
import type { PadAssignment, Sound } from '../types/models';
import PadInspector from './PadInspector.vue';
import SoundLibraryPanel from './SoundLibraryPanel.vue';

defineProps<{
  open: boolean;
  pad: PadAssignment;
  assignedSound?: Sound;
  sounds: Sound[];
  searchTerm: string;
  previewingSoundId: string | null;
}>();

const emit = defineEmits<{
  close: [];
  updateLabel: [value: string];
  updateColor: [value: string];
  updateBehavior: [value: PadAssignment['behaviorMode']];
  clear: [];
  'update:search': [value: string];
  assign: [soundId: string];
  preview: [soundId: string];
}>();
</script>

<template>
  <teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <section class="modal-shell panel">
        <div class="modal-header">
          <div>
            <p class="eyebrow">Pad 編輯</p>
            <h2>Pad {{ pad.padId }} 設定與音效指派</h2>
          </div>
          <button class="ghost-button" @click="emit('close')">關閉</button>
        </div>

        <div class="modal-content">
          <PadInspector
            :pad="pad"
            :assigned-sound="assignedSound"
            @update-label="emit('updateLabel', $event)"
            @update-color="emit('updateColor', $event)"
            @update-behavior="emit('updateBehavior', $event)"
            @clear="emit('clear')"
          />

          <SoundLibraryPanel
            :sounds="sounds"
            :search-term="searchTerm"
            :selected-pad-id="pad.padId"
            :previewing-sound-id="previewingSoundId"
            @update:search="emit('update:search', $event)"
            @assign="emit('assign', $event)"
            @preview="emit('preview', $event)"
          />
        </div>
      </section>
    </div>
  </teleport>
</template>
