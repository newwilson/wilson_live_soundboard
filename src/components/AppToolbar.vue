<script setup lang="ts">
defineProps<{
  masterVolume: number;
  fullscreen: boolean;
  importing: boolean;
  activePadCount: 4 | 8 | 12 | 16;
  keyboardShortcutsLocked: boolean;
}>();

const emit = defineEmits<{
  import: [];
  openLayout: [];
  'update:volume': [value: number];
  stopAll: [];
  toggleFullscreen: [];
  toggleKeyboardShortcuts: [];
}>();
</script>

<template>
  <header class="toolbar panel">
    <div class="toolbar__title">
      <img class="toolbar__logo" src="/app-icon-header.png" alt="Live Soundboard icon" />
      <div class="toolbar__title-copy">
        <p class="eyebrow">Live Control</p>
        <h1>{{ activePadCount }}-Pad Live Soundboard</h1>
      </div>
    </div>

    <div class="toolbar__actions">
      <button class="toolbar-button toolbar-button--primary" :disabled="importing" @click="emit('import')">
        {{ importing ? '匯入中...' : '匯入音效' }}
      </button>

      <button class="toolbar-button" @click="emit('openLayout')">
        {{ activePadCount }} Pads
      </button>

      <button
        class="toolbar-button toolbar-button--with-keycap"
        :class="{ 'toolbar-button--warning': keyboardShortcutsLocked }"
        @click="emit('toggleKeyboardShortcuts')"
      >
        <span>{{ keyboardShortcutsLocked ? '開啟快捷鍵' : '鎖定快捷鍵' }}</span>
        <span v-if="!keyboardShortcutsLocked" class="toolbar-keycap" aria-label="快捷鍵 M">M</span>
      </button>

      <label class="volume-control">
        <span>音量 {{ Math.round(masterVolume * 100) }}%</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="masterVolume"
          @input="emit('update:volume', Number(($event.target as HTMLInputElement).value))"
        />
      </label>

      <button class="toolbar-button toolbar-button--with-keycap" @click="emit('stopAll')">
        <span>停止全部</span>
        <span v-if="!keyboardShortcutsLocked" class="toolbar-keycap" aria-label="快捷鍵 Space">Space</span>
      </button>
      <button class="toolbar-button" @click="emit('toggleFullscreen')">
        {{ fullscreen ? '離開全螢幕' : '全螢幕' }}
      </button>
    </div>
  </header>
</template>
