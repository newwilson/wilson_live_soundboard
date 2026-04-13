<script setup lang="ts">
import type { PlaybackItem, RecentHistory } from '../types/models';
import { formatClockTime } from '../utils/format';

defineProps<{
  playbackItems: PlaybackItem[];
  recentHistory: RecentHistory[];
}>();
</script>

<template>
  <section class="panel side-stack">
    <div class="playback-block">
      <div class="section-heading">
        <div>
          <p class="eyebrow">播放中</p>
          <h2>Active</h2>
        </div>
      </div>

      <div v-if="playbackItems.length === 0" class="empty-state">目前沒有播放中的音效</div>
      <ul v-else class="activity-list">
        <li v-for="item in playbackItems" :key="item.id">
          <strong>Pad {{ item.padId }}</strong>
          <span>{{ item.soundName }}</span>
          <small>{{ formatClockTime(item.startedAt) }} / {{ item.sourceTrigger }}</small>
        </li>
      </ul>
    </div>

    <div class="history-block">
      <div class="section-heading">
        <div>
          <p class="eyebrow">最近觸發</p>
          <h2>History</h2>
        </div>
      </div>

      <div v-if="recentHistory.length === 0" class="empty-state">尚無觸發紀錄</div>
      <ul v-else class="activity-list">
        <li v-for="item in recentHistory" :key="item.id">
          <strong>Pad {{ item.padId }}</strong>
          <span>{{ item.soundName }}</span>
          <small>{{ formatClockTime(item.playedAt) }} / {{ item.triggerSource }}</small>
        </li>
      </ul>
    </div>
  </section>
</template>
