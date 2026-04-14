<script setup lang="ts">
import { computed, ref } from 'vue';
import type { PadAssignment, Sound } from '../types/models';

const props = defineProps<{
  pad: PadAssignment;
  sound?: Sound;
  isPlaying: boolean;
  isSelected: boolean;
  showShortcutHint: boolean;
}>();

const emit = defineEmits<{
  trigger: [padId: number];
  configure: [padId: number];
}>();

const title = computed(() => props.pad.label || props.sound?.name || '未綁定');
const buttonRef = ref<HTMLButtonElement | null>(null);

const clickPad = () => {
  buttonRef.value?.click();
};

defineExpose({
  clickPad
});
</script>

<template>
  <button
    ref="buttonRef"
    class="sound-pad"
    :data-pad-id="pad.padId"
    :class="{ 'sound-pad--playing': isPlaying, 'sound-pad--selected': isSelected, 'sound-pad--empty': !sound }"
    :style="{ '--pad-color': pad.color }"
    @click="emit('trigger', pad.padId)"
  >
    <span class="sound-pad__badge">Pad {{ pad.padId }}</span>
    <strong class="sound-pad__title">{{ title }}</strong>
    <span class="sound-pad__subtitle">
      {{ sound ? sound.originalFileName : '請從音效庫指派音效' }}
    </span>
    <span class="sound-pad__status">
      {{ isPlaying ? '播放中' : sound ? '已綁定' : '空白' }}
    </span>
    <span v-if="showShortcutHint" class="sound-pad__keycap sound-pad__keycap--corner" :aria-label="`快捷鍵 ${pad.triggerKey}`">
      {{ pad.triggerKey }}
    </span>
    <span class="sound-pad__config" @click.stop="emit('configure', pad.padId)">設定</span>
  </button>
</template>
