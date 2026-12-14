<template>
  <section class="col-block" aria-label="趋势判定">
    <h3 class="block-title">
      趋势判定
      <span class="block-hint">trend/1</span>
      <el-tag
        v-if="trendReport"
        :type="trendVerdictTagType(trendReport.verdict)"
        size="small"
        effect="plain"
        class="trend-tag"
      >
        {{ trendReport.label }}
      </el-tag>
    </h3>
    <p v-if="trendLoading" class="muted" role="status">正在读取 trend.json…</p>
    <p v-else-if="trendError" class="muted" role="status">{{ trendError }}</p>
    <template v-else-if="trendReport">
      <el-alert
        v-if="trendReport.insufficient"
        type="info"
        :closable="false"
        show-icon
        :title="TREND_INSUFFICIENT_NOTE"
        description="这一版期数不够，后端不做趋势判定；此处只陈述已发生的区间变化，不给方向。"
      />
      <dl class="trend-kv">
        <template v-for="row in trendRows(trendReport)" :key="row.label">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </template>
      </dl>
      <div v-if="trendReport.disagreements.length" class="trend-subblock">
        <h4>交叉核对分歧</h4>
        <ul>
          <li v-for="(item, index) in trendReport.disagreements" :key="index">{{ item }}</li>
        </ul>
      </div>
      <div v-if="trendReport.limits.length" class="trend-subblock">
        <h4>限制</h4>
        <ul>
          <li v-for="(limit, index) in trendReport.limits" :key="index">{{ limit }}</li>
        </ul>
      </div>
      <div v-if="trendReport.speculationBoundary" class="trend-subblock">
        <h4>推测边界</h4>
        <p>{{ trendReport.speculationBoundary }}</p>
      </div>
    </template>
    <p v-else class="muted">trend.json 无法解析，产物可能损坏；这里不展示任何推断出来的内容。</p>
  </section>
</template>

<script setup name="TrendReportPanel" lang="ts">
import { TREND_INSUFFICIENT_NOTE, trendRows, trendVerdictTagType } from './trend-report';
import type { TrendReport } from './trend-report';

defineProps<{ trendReport: TrendReport | null; trendLoading: boolean; trendError: string }>();
</script>

<style lang="scss" scoped>
.trend-tag {
  margin-left: 8px;
  vertical-align: middle;
}

.trend-kv {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr);
  gap: 6px 12px;
  margin: 10px 0 0;

  dt {
    color: var(--app-text-muted);
    font-size: var(--app-font-size-xs);
  }

  dd {
    margin: 0;
    color: var(--app-text-body);
    font-size: var(--app-font-size-xs);
    font-variant-numeric: tabular-nums;
  }
}

.trend-subblock {
  margin-top: 10px;

  h4 {
    margin: 0 0 4px;
    color: var(--app-text-muted);
    font-size: var(--app-font-size-xs);
    font-weight: 600;
  }

  ul {
    margin: 0;
    padding-left: 18px;
  }

  li,
  p {
    margin: 0 0 2px;
    color: var(--app-text-body);
    font-size: var(--app-font-size-xs);
    line-height: 1.7;
  }
}
</style>
