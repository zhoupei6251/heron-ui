<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div><h3>图文数据</h3><p>按发布记录分窗采集；策略统计只做解释，样本不足明确标记。</p></div>
          <div class="actions">
            <el-select v-model="projectId" filterable placeholder="选择项目" class="w-[280px]" @change="loadData">
              <el-option v-for="p in projects" :key="p.id" :label="p.title" :value="p.id" />
            </el-select>
            <el-button v-hasPermi="['heron:articleMetric:edit']" icon="Refresh" @click="refresh">刷新归因</el-button>
          </div>
        </div>
      </template>

      <el-table :data="overview" border>
        <el-table-column label="发布记录" min-width="230">
          <template #default="{ row }">
            <div class="mono">{{ row.publication.id }}</div>
            <div class="muted">{{ row.publication.accountId }} · {{ row.publication.externalId }}</div>
          </template>
        </el-table-column>
        <el-table-column label="链接" min-width="220"><template #default="{ row }"><el-link v-if="row.publication.url" :href="row.publication.url" target="_blank" type="primary">{{ row.publication.url }}</el-link><span v-else>-</span></template></el-table-column>
        <el-table-column label="24h" min-width="150"><template #default="{ row }">{{ metricText(row.metrics['24h']) }}</template></el-table-column>
        <el-table-column label="72h" min-width="150"><template #default="{ row }">{{ metricText(row.metrics['72h']) }}</template></el-table-column>
        <el-table-column label="操作" width="150"><template #default="{ row }"><el-button v-hasPermi="['heron:articleMetric:add']" link type="primary" @click="openMetric(row as MetricOverviewRow)">录入指标</el-button></template></el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="hover" class="mt-3">
      <template #header><strong>策略统计</strong></template>
      <el-table :data="stats" border>
        <el-table-column prop="featureKey" label="特征" width="130" />
        <el-table-column prop="featureValue" label="取值" min-width="220" />
        <el-table-column prop="windowKey" label="窗口" width="90" />
        <el-table-column prop="sampleSize" label="样本" width="80" />
        <el-table-column prop="metricStats" label="统计" min-width="320" show-overflow-tooltip />
        <el-table-column prop="confidenceJson" label="置信" width="180" />
        <el-table-column label="更新时间" width="180"><template #default="{ row }">{{ timeText(row.updatedAt) }}</template></el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="metricVisible" title="录入发布指标" width="620px">
      <el-form :model="metricForm" label-width="110px">
        <el-form-item label="发布记录"><el-input v-model="metricForm.publicationId" disabled /></el-form-item>
        <el-form-item label="窗口"><el-select v-model="metricForm.windowKey"><el-option v-for="w in ['1h','24h','72h','7d']" :key="w" :label="w" :value="w" /></el-select></el-form-item>
        <el-form-item label="来源"><el-select v-model="metricForm.sourceType"><el-option v-for="s in ['API','EXPORT','MANUAL']" :key="s" :label="s" :value="s" /></el-select></el-form-item>
        <el-form-item label="指标 JSON"><el-input v-model="metricForm.metricText" type="textarea" :rows="8" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="metricVisible = false">取消</el-button><el-button type="primary" @click="submitMetric">保存</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronArticleAnalytics" lang="ts">
import { captureMetric, listArticleProjects, listStrategyStats, metricOverview, refreshStrategyStats } from '@/api/heron/article';
import type { ArticleProject, MetricOverviewRow, StrategyStat } from '@/api/heron/article/types';
import { utcText } from '../../shared/heron-time';
import modal from '@/plugins/modal';

const timeText = utcText;
const projects = ref<ArticleProject[]>([]);
const overview = ref<MetricOverviewRow[]>([]);
const stats = ref<StrategyStat[]>([]);
const projectId = ref<string | number>('');
const metricVisible = ref(false);
const metricForm = reactive<Record<string, any>>({
  publicationId: '', windowKey: '24h', sourceType: 'MANUAL',
  metricText: '{"views":1000,"impressions":10000,"clicks":300,"completionRate":0.42,"likes":20,"comments":3,"shares":5}'
});

const metricText = (metric?: Record<string, any>) => {
  if (!metric) return '-';
  const parts = ['views', 'clicks', 'completionRate'].filter((k) => metric[k] !== undefined);
  return parts.map((k) => `${k}: ${metric[k]}`).join(' · ') || '-';
};

const loadProjects = async () => {
  const res = await listArticleProjects({ pageNum: 1, pageSize: 100 });
  projects.value = res.data?.rows || [];
};

const loadData = async () => {
  if (!projectId.value) return;
  const [o, s] = await Promise.all([metricOverview(projectId.value), listStrategyStats()]);
  overview.value = o.data || [];
  stats.value = s.data || [];
};

const refresh = async () => {
  await refreshStrategyStats();
  modal.msgSuccess('归因统计已刷新');
  await loadData();
};

const openMetric = (row: MetricOverviewRow) => {
  metricForm.publicationId = row.publication.id;
  metricVisible.value = true;
};

const submitMetric = async () => {
  let metric = null;
  try { metric = JSON.parse(metricForm.metricText || '{}'); } catch { return modal.msgWarning('指标 JSON 不合法'); }
  await captureMetric(metricForm.publicationId, {
    windowKey: metricForm.windowKey, sourceType: metricForm.sourceType, metricJson: metric
  });
  metricVisible.value = false;
  modal.msgSuccess('指标已保存');
  await loadData();
};

onMounted(loadProjects);
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; gap: 8px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.muted { color: #6b7280; font-size: 12px; }
.mt-3 { margin-top: 12px; }
</style>
