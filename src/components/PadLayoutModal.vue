<script setup lang="ts">
import type { AppSettings } from '../types/models';

defineProps<{
  open: boolean;
  activePadCount: AppSettings['activePadCount'];
  hasHiddenAssignments: (count: AppSettings['activePadCount']) => boolean;
}>();

const emit = defineEmits<{
  close: [];
  select: [count: AppSettings['activePadCount']];
}>();

const options: AppSettings['activePadCount'][] = [4, 8, 12, 16];
</script>

<template>
  <teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <section class="layout-modal panel">
        <div class="modal-header">
          <div>
            <p class="eyebrow">版面設定</p>
            <h2>選擇顯示的 Pad 數量</h2>
          </div>
          <button class="ghost-button" @click="emit('close')">關閉</button>
        </div>

        <div class="layout-options">
          <button
            v-for="count in options"
            :key="count"
            class="layout-option"
            :class="{ 'layout-option--active': activePadCount === count }"
            @click="emit('select', count)"
          >
            <strong>{{ count }} Pads</strong>
            <span>{{ count === 4 ? '2 x 2' : count === 8 ? '4 x 2' : count === 12 ? '4 x 3' : '4 x 4' }}</span>
            <small v-if="hasHiddenAssignments(count)">縮減後會隱藏部分已綁定 pad</small>
          </button>
        </div>
      </section>
    </div>
  </teleport>
</template>
