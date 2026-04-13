<script setup lang="ts">
import type { Sound } from '../types/models';
import { formatBytes, formatDuration } from '../utils/format';

defineProps<{
  sounds: Sound[];
  searchTerm: string;
  selectedPadId: number;
  previewingSoundId: string | null;
}>();

const emit = defineEmits<{
  'update:search': [value: string];
  assign: [soundId: string];
  preview: [soundId: string];
}>();
</script>

<template>
  <section class="panel library-panel">
    <div class="section-heading">
      <div>
        <p class="eyebrow">音效庫</p>
        <h2>指派到 Pad {{ selectedPadId }}</h2>
      </div>
    </div>

    <label class="search-box">
      <span>搜尋音效</span>
      <input
        type="search"
        placeholder="輸入音效名稱或檔名"
        :value="searchTerm"
        @input="emit('update:search', ($event.target as HTMLInputElement).value)"
      />
    </label>

    <div v-if="sounds.length === 0" class="empty-state">
      尚未匯入音效。可一次選多個本地音效檔。
    </div>

    <ul v-else class="library-list">
      <li v-for="sound in sounds" :key="sound.id" class="library-item">
        <div class="library-item__meta">
          <strong>{{ sound.name }}</strong>
          <p>{{ sound.originalFileName }}</p>
          <small>{{ formatDuration(sound.duration) }} / {{ formatBytes(sound.size) }}</small>
        </div>
        <div class="library-item__actions">
          <button class="ghost-button" @click="emit('preview', sound.id)">
            {{ previewingSoundId === sound.id ? '停止' : '試聽' }}
          </button>
          <button class="ghost-button" @click="emit('assign', sound.id)">指派</button>
        </div>
      </li>
    </ul>
  </section>
</template>
