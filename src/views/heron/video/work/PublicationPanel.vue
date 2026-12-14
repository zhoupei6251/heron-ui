<template>
  <div class="panel-stack">
    <PublishAttemptReview v-if="selected" :key="selected.id" :version="selected" @updated="emit('updated', $event)" />

    <section v-if="selected?.publishSource" class="col-block">
      <h3 class="block-title">平台回执</h3>
      <el-alert
        v-if="selected.publishSource === 'sandbox'"
        class="mb-2"
        type="warning"
        :closable="false"
        show-icon
        title="沙箱发布：仅验证链路，未上抖音"
      />
      <el-alert
        v-else-if="selected.publishSource === 'douyin-cli' && !selected.publishUrl"
        class="mb-2"
        type="info"
        :closable="false"
        show-icon
        title="已提交，待补链接"
      />
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="来源">
          <el-tag :type="selected.publishSource === 'sandbox' ? 'warning' : 'success'" size="small">
            {{ publishSourceText[selected.publishSource] || selected.publishSource }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="作品链接">
          <a v-if="selected.publishUrl && selected.publishSource !== 'sandbox'" :href="selected.publishUrl" target="_blank" rel="noopener noreferrer">
            {{ selected.publishUrl }}
          </a>
          <div v-else-if="selected.publishSource === 'douyin-cli'" class="publish-url-fix">
            <el-input v-model="publishUrlInput" placeholder="粘贴抖音作品链接" clearable size="small" />
            <el-button :loading="publishUrlSaving" :disabled="!publishUrlInput.trim()" size="small"
              @click="emit('saveUrl')">
              补链接
            </el-button>
          </div>
          <span v-else>{{ selected.publishSource === 'sandbox' ? '沙箱没有平台作品链接' : '-' }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="发布账号">{{ selected.publishAccount || '-' }}</el-descriptions-item>
        <el-descriptions-item :label="selected.publishSource === 'sandbox' ? '沙箱记录时间' : publicationState(selected) === 'legacy_submitted' ? '历史记录时间（未重新核对）' : '发布时间'">
          {{ timeText(selected.publishAt) }}
        </el-descriptions-item>
      </el-descriptions>
    </section>

    <section v-if="publicationState(selected) === 'published'" class="col-block">
      <h3 class="block-title">08 发布表现</h3>
      <div class="metric-grid">
        <el-input-number v-model="plays" :min="0" :controls="false" placeholder="播放量" size="small" />
        <el-input-number v-model="completion" :min="0" :max="100" :controls="false"
          placeholder="完播率 %" size="small" />
        <el-input-number v-model="likes" :min="0" :controls="false" placeholder="点赞" size="small" />
        <el-button :loading="metricSaving" size="small" @click="emit('saveMetric')">记录表现</el-button>
      </div>
      <p v-if="latestMetric" class="muted">
        最近一次：播放 {{ latestMetric.plays ?? '-' }} · 完播 {{ metricPercent(latestMetric.completionRate) }} ·
        {{ timeText(latestMetric.fetchedAt) }}
      </p>
      <p v-else class="muted">还没有表现数据。</p>
    </section>
  </div>
</template>

<script setup name="PublicationPanel" lang="ts">
import type { NewsVideoVersion } from '@/api/heron/newsWork/types';
import type { NewsMetric } from '@/api/heron/metrics';
import { utcText as timeText } from '../../shared/heron-time';
import PublishAttemptReview from '../../shared/PublishAttemptReview.vue';
import { publicationState, publishSourceText } from '../../shared/publish-state';

defineProps<{
  selected?: NewsVideoVersion;
  publishUrlSaving: boolean;
  metricSaving: boolean;
  latestMetric?: NewsMetric;
}>();
const publishUrlInput = defineModel<string>('publishUrlInput', { required: true });
const plays = defineModel<number>('plays');
const completion = defineModel<number>('completion');
const likes = defineModel<number>('likes');
const emit = defineEmits<{ updated: [row: NewsVideoVersion]; saveUrl: []; saveMetric: [] }>();

const metricPercent = (rate?: number) => (rate === null || rate === undefined ? '-' : `${Math.round(rate * 100)}%`);
</script>

<style lang="scss" scoped>
.panel-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.metric-grid {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;

  .el-input-number {
    width: 120px;
  }
}

.publish-url-fix {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 520px;
}
</style>
