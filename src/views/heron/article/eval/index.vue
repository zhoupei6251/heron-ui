<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div><h3>图文评测</h3><p>先固定 V1/V2 对照样本，再收集人工偏好；小样本只报告，不宣称严格 A/B。</p></div>
          <div class="actions">
            <el-input v-model="datasetVersion" placeholder="数据集版本，如 2026w49" class="w-[220px]" @keyup.enter="loadAll" />
            <el-button icon="Search" @click="loadAll">加载</el-button>
            <el-button v-hasPermi="['heron:articleEval:add']" type="primary" plain icon="Plus" @click="createVisible = true">新增样本</el-button>
          </div>
        </div>
      </template>

      <div class="summary-grid" v-if="summary">
        <el-card shadow="never"><div class="label">样本</div><div class="value">{{ summary.total }}</div></el-card>
        <el-card shadow="never"><div class="label">已标注</div><div class="value">{{ summary.labeled }}</div><div class="muted">待标注 {{ summary.pending }}</div></el-card>
        <el-card shadow="never"><div class="label">V2 胜出</div><div class="value">{{ summary.v2Wins }}</div><div class="muted">V1 {{ summary.v1Wins }} · 平 {{ summary.ties }}</div></el-card>
        <el-card shadow="never"><div class="label">V2 胜率</div><div class="value">{{ (summary.v2WinRate * 100).toFixed(1) }}%</div><div class="muted">{{ summary.confidence }}</div></el-card>
      </div>

      <el-table :data="cases" border class="mt-3">
        <el-table-column prop="pairKey" label="样本" min-width="200" />
        <el-table-column prop="category" label="题材" width="130" />
        <el-table-column prop="v1VersionId" label="V1 版本" width="190" />
        <el-table-column prop="v2VersionId" label="V2 版本" width="190" />
        <el-table-column prop="blindLabel" label="结论" width="110" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column label="操作" width="140"><template #default="{ row }"><el-button v-hasPermi="['heron:articleEval:label']" link type="primary" @click="openLabel(row as EvalCase)">盲评</el-button></template></el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="createVisible" title="新增盲评样本" width="620px">
      <el-form :model="createForm" label-width="110px">
        <el-form-item label="数据集"><el-input v-model="createForm.datasetVersion" /></el-form-item>
        <el-form-item label="题材"><el-input v-model="createForm.category" /></el-form-item>
        <el-form-item label="样本键"><el-input v-model="createForm.pairKey" placeholder="可选，默认 V1:V2" /></el-form-item>
        <el-form-item label="V1 版本"><el-input v-model="createForm.v1VersionId" /></el-form-item>
        <el-form-item label="V2 版本"><el-input v-model="createForm.v2VersionId" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="createVisible = false">取消</el-button><el-button type="primary" @click="submitCreate">创建</el-button></template>
    </el-dialog>

    <el-dialog v-model="labelVisible" title="人工盲评" width="620px">
      <el-form :model="labelForm" label-width="110px">
        <el-form-item label="偏好"><el-radio-group v-model="labelForm.preferred"><el-radio value="V1">V1</el-radio><el-radio value="V2">V2</el-radio><el-radio value="TIE">TIE</el-radio></el-radio-group></el-form-item>
        <el-form-item label="评审人"><el-input v-model="labelForm.reviewer" /></el-form-item>
        <el-form-item label="维度评分"><el-input v-model="labelForm.scoresText" type="textarea" :rows="5" placeholder='{"hook":4,"clarity":5,"trust":4,"voice":4,"visual":3}' /></el-form-item>
      </el-form>
      <template #footer><el-button @click="labelVisible = false">取消</el-button><el-button type="primary" @click="submitLabel">保存标签</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronArticleEval" lang="ts">
import { createEvalCase, evalSummary, labelEvalCase, listEvalCases } from '@/api/heron/article';
import type { EvalCase, EvalSummary } from '@/api/heron/article/types';
import modal from '@/plugins/modal';

const datasetVersion = ref('2026w49');
const summary = ref<EvalSummary | null>(null);
const cases = ref<EvalCase[]>([]);
const createVisible = ref(false);
const labelVisible = ref(false);
const createForm = reactive<Record<string, any>>({ datasetVersion: '2026w49', category: '', pairKey: '', v1VersionId: '', v2VersionId: '' });
const labelForm = reactive<Record<string, any>>({ caseId: '', preferred: 'V2', reviewer: '', scoresText: '{"hook":4,"clarity":4,"trust":4,"voice":4,"visual":3}' });

const loadAll = async () => {
  if (!datasetVersion.value) return;
  const [s, c] = await Promise.all([evalSummary(datasetVersion.value), listEvalCases(datasetVersion.value)]);
  summary.value = s.data;
  cases.value = c.data || [];
};

const submitCreate = async () => {
  if (!createForm.category || !createForm.v1VersionId || !createForm.v2VersionId) return modal.msgWarning('题材与两个版本不能为空');
  await createEvalCase({ ...createForm, datasetVersion: createForm.datasetVersion || datasetVersion.value });
  createVisible.value = false;
  modal.msgSuccess('样本已固定');
  await loadAll();
};

const openLabel = (row: EvalCase) => {
  labelForm.caseId = row.id;
  labelForm.preferred = row.blindLabel === 'V1' || row.blindLabel === 'V2' ? row.blindLabel : 'V2';
  labelForm.reviewer = '';
  labelVisible.value = true;
};

const submitLabel = async () => {
  if (!labelForm.reviewer) return modal.msgWarning('评审人不能为空');
  let scores = {};
  try { scores = JSON.parse(labelForm.scoresText || '{}'); } catch { return modal.msgWarning('评分 JSON 不合法'); }
  await labelEvalCase(labelForm.caseId, { preferred: labelForm.preferred, reviewer: labelForm.reviewer, scores });
  labelVisible.value = false;
  modal.msgSuccess('盲评已记录');
  await loadAll();
};

onMounted(loadAll);
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; gap: 8px; }
.summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.label { color: #6b7280; font-size: 12px; }
.value { font-size: 22px; font-weight: 700; margin-top: 4px; }
.muted { color: #6b7280; font-size: 12px; }
.mt-3 { margin-top: 12px; }
</style>
