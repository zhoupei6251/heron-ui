<template>
  <section class="col-block">
    <h3 class="block-title">
      04 画面预览
      <span v-if="selected" class="block-hint">v{{ selected.versionNo }}</span>
    </h3>
    <template v-if="selected">
      <div class="preview-bar">
        <el-button size="small" :loading="previewLoading" @click="emit('preview', 'contact_sheet')">
          九宫格
        </el-button>
        <el-button size="small" :loading="previewLoading" @click="emit('preview', 'mp4')">成片</el-button>
        <el-button v-if="hasOpening" size="small" :loading="previewLoading" @click="emit('preview', 'opening_preview')">
          开头试片
        </el-button>
        <el-button size="small" link type="primary" @click="emit('download')"
          :disabled="selected.reviewStatus !== 'approved'">
          正式下载
        </el-button>
      </div>
      <slot />
      <CreativeVersionPanel
        v-if="selected.creative"
        :key="selected.id"
        :data="selected.creative"
        :can-seek="canSeek"
        :playhead-ms="playheadMs"
        @seek="emit('seek', $event)"
      />
      <div v-else-if="reviewSegments.length" class="segment-review" aria-label="逐段审片">
        <h4>逐段审片 <span class="block-hint">点击时间定位，暂停核对画面</span></h4>
        <p v-if="subtitleLoading" class="muted" role="status">正在读取实际口播字幕…</p>
        <p v-else-if="subtitleError" class="muted" role="status">{{ subtitleError }}</p>
        <p class="muted">字幕仅展示完整落在本段内的句子；跨段句子请播放前后片段核对。</p>
        <ol class="segment-list">
          <li v-for="segment in reviewSegments" :key="segment.id"
            :class="{ 'is-current': playheadMs >= segment.startMs && playheadMs < segment.endMs }">
            <div class="segment-heading">
              <el-button size="small" :disabled="!canSeek"
                :aria-label="`定位${segment.label}，${timelineTime(segment.startMs)}`" @click="emit('seek', segment.startMs)">
                {{ segment.label }} · {{ timelineTime(segment.startMs) }} — {{ timelineTime(segment.endMs) }}
              </el-button>
              <el-button v-if="selected.reviewStatus === 'pending' && selected.taskStatus === 'succeeded'"
                v-hasPermi="['heron:newsWork:review']" size="small" link type="warning" @click="emit('note', segment)">
                标记问题
              </el-button>
            </div>
            <p class="segment-text">{{ segment.text || (subtitleLoading ? '正在读取口播…' : '本段暂无可显示的完整字幕，请播放核对。') }}</p>
          </li>
        </ol>
      </div>
      <p v-else class="muted segment-empty">此版本没有可用的实测分段时间，请用成片播放器审片。</p>
    </template>
    <p v-else class="muted">先在左边选一个版本。</p>
  </section>
</template>

<script setup name="PreviewPanel" lang="ts">
import type { NewsVideoVersion } from '@/api/heron/newsWork/types';
import CreativeVersionPanel from './CreativeVersionPanel.vue';
import { timelineTime, type ReviewSegment } from './review-timeline';

defineProps<{
  selected?: NewsVideoVersion;
  previewLoading: boolean;
  hasOpening: boolean;
  canSeek: boolean;
  playheadMs: number;
  reviewSegments: ReviewSegment[];
  subtitleLoading: boolean;
  subtitleError: string;
}>();
const emit = defineEmits<{
  preview: [kind: string];
  download: [];
  seek: [timeMs: number];
  note: [segment: ReviewSegment];
}>();
</script>

<style lang="scss" scoped>
.preview-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.segment-review {
  margin-top: 16px;

  h4 {
    margin: 0 0 8px;
    font-size: var(--app-font-size-sm);
  }
}

.segment-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;

  li {
    padding: 10px;
    border: 1px solid var(--app-surface-border);
    border-radius: var(--app-radius-base);
  }

  .is-current {
    border-color: var(--el-color-primary);
    background: var(--app-accent-softer);
  }
}

.segment-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.segment-text {
  margin: 8px 0 0;
  color: var(--app-text-body);
  font-size: var(--app-font-size-xs);
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.segment-empty {
  margin-top: 12px;
}
</style>
