<template>
  <section class="col-block">
    <h3 class="block-title">03 版本历史</h3>
    <ul v-loading="versionLoading" class="version-list">
      <li
        v-for="row in versions"
        :key="row.id"
        :class="['version-item', { 'is-active': selectedId === row.id }]"
        @click="emit('select', row)"
      >
        <span class="version-no">v{{ row.versionNo }}</span>
        <span class="version-meta">
          <el-tag :type="productionStatusTag[row.taskStatus || ''] || 'info'" size="small" effect="plain">
            {{ productionStatusText[row.taskStatus || ''] || row.taskStatus || '-' }}
          </el-tag>
          <el-tag v-if="row.taskStatus === 'succeeded'" :type="reviewTag[row.reviewStatus] || 'info'"
            size="small" effect="plain">
            {{ reviewText[row.reviewStatus] || row.reviewStatus }}
          </el-tag>
        </span>
        <span class="version-time">{{ timeText(row.createTime) }}</span>
      </li>
    </ul>
    <pagination
      v-show="versionTotal > 0"
      v-model:page="page"
      v-model:limit="limit"
      :total="versionTotal"
      small
      layout="prev, pager, next"
      @pagination="emit('pagination')"
    />
  </section>
</template>

<script setup name="VersionHistoryPanel" lang="ts">
import type { NewsVideoVersion } from '@/api/heron/newsWork/types';
import { utcText as timeText } from '../../shared/heron-time';
import { productionStatusTag, productionStatusText } from '../production/task-state';
import { reviewTag, reviewText } from './review-state';

defineProps<{
  versions: NewsVideoVersion[];
  selectedId?: string;
  versionLoading: boolean;
  versionTotal: number;
}>();
const page = defineModel<number>('page', { required: true });
const limit = defineModel<number>('limit', { required: true });
const emit = defineEmits<{ select: [row: NewsVideoVersion]; pagination: [] }>();
</script>

<style lang="scss" scoped>
.version-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 1px;
  max-height: 320px;
  overflow: auto;
}

.version-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color var(--app-duration-fast) var(--app-ease);

  &:hover {
    background: var(--app-accent-softer);
  }

  &.is-active {
    border-color: var(--app-accent-border);
    background: var(--app-accent-soft);
  }
}

.version-no {
  color: var(--app-text-title);
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-xs);
  font-weight: 600;
}

.version-meta {
  display: flex;
  gap: 4px;
}

.version-time {
  color: var(--app-text-faint);
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-2xs);
}
</style>
