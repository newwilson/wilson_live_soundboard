<script setup lang="ts">
import type { PadAssignment, Sound } from '../types/models';
import { formatDuration } from '../utils/format';

defineProps<{
  pad: PadAssignment;
  assignedSound?: Sound;
}>();

const emit = defineEmits<{
  updateLabel: [value: string];
  updateColor: [value: string];
  updateBehavior: [value: PadAssignment['behaviorMode']];
  clear: [];
}>();
</script>

<template>
  <section class="panel inspector">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Pad 設定</p>
        <h2>Pad {{ pad.padId }}</h2>
      </div>
      <button class="ghost-button" @click="emit('clear')">清除綁定</button>
    </div>

    <div class="inspector__grid">
      <label>
        <span>顯示名稱</span>
        <input
          type="text"
          :value="pad.label"
          placeholder="未填寫則顯示音效名稱"
          @input="emit('updateLabel', ($event.target as HTMLInputElement).value)"
        />
      </label>

      <label>
        <span>Pad 顏色</span>
        <input type="color" :value="pad.color" @input="emit('updateColor', ($event.target as HTMLInputElement).value)" />
      </label>

      <label>
        <span>重複觸發行為</span>
        <select :value="pad.behaviorMode" @change="emit('updateBehavior', ($event.target as HTMLSelectElement).value as PadAssignment['behaviorMode'])">
          <option value="restart">重新播放</option>
          <option value="ignore">忽略重複觸發</option>
          <option value="toggle-stop">再按一次停止</option>
        </select>
      </label>
    </div>

    <div class="assigned-sound">
      <p class="eyebrow">目前綁定</p>
      <template v-if="assignedSound">
        <strong>{{ assignedSound.name }}</strong>
        <span>{{ assignedSound.originalFileName }}</span>
        <span>{{ formatDuration(assignedSound.duration) }}</span>
      </template>
      <span v-else class="muted">尚未綁定音效</span>
    </div>
  </section>
</template>
