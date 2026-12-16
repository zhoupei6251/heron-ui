<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div><h3>图文编辑台</h3><p>证据、Claim、审稿、文风和视觉都按版本 SHA 绑定；改稿只生成新版本。</p></div>
          <div class="actions">
            <el-select v-model="projectId" filterable placeholder="选择项目" class="w-[260px]" @change="loadVersions">
              <el-option v-for="p in projects" :key="p.id" :label="p.title" :value="p.id" />
            </el-select>
            <el-select v-model="versionId" placeholder="选择版本" class="w-[220px]" @change="loadVersionData">
              <el-option v-for="v in versions" :key="v.id" :label="`v${v.versionNo} · ${short(v.contentSha256)}`" :value="v.id" />
            </el-select>
            <el-button icon="Refresh" aria-label="刷新版本" circle @click="loadVersionData" />
          </div>
        </div>
      </template>

      <el-empty v-if="!version" description="先选择项目和版本" />
      <template v-else>
        <div class="summary-grid">
          <el-card shadow="never"><div class="label">版本</div><div class="value">v{{ version.versionNo }}</div><div class="muted mono">{{ short(version.contentSha256) }}</div></el-card>
          <el-card shadow="never"><div class="label">QualityDecision</div><div class="value">{{ decision?.finalStatus || '-' }}</div><div class="muted">可发布：{{ decision?.publishAllowed ? '是' : '否' }} · 门禁 {{ decision?.publishGateMode || 'LEGACY' }}</div></el-card>
          <el-card shadow="never"><div class="label">确定性门禁</div><div class="value">{{ decision?.deterministic || '-' }}</div><div class="muted">事实 {{ decision?.fact || '-' }} · 编辑 {{ decision?.editorial || '-' }}</div></el-card>
          <el-card shadow="never"><div class="label">传播校准</div><div class="value">{{ decision?.propagation || '-' }}</div><div class="muted">未校准，不宣称严格 A/B</div></el-card>
        </div>

        <el-tabs v-model="tab" class="mt-3">
          <el-tab-pane label="稿件预览" name="preview">
            <ArticlePreview :snapshot="version.contentSnapshot" :source-url="evidence?.snapshot?.sourceUrl" />
          </el-tab-pane>
          <el-tab-pane label="证据与 Claim" name="evidence">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-card shadow="never"><template #header><strong>证据段</strong></template>
                  <el-table :data="evidence?.segments || []" border size="small" max-height="420">
                    <el-table-column prop="segmentNo" label="#" width="50" />
                    <el-table-column prop="segmentText" label="原文" min-width="320" show-overflow-tooltip />
                    <el-table-column label="offset" width="120"><template #default="{ row }">{{ row.startOffset }}-{{ row.endOffset }}</template></el-table-column>
                  </el-table>
                </el-card>
              </el-col>
              <el-col :span="12">
                <el-card shadow="never"><template #header><strong>Claim 账本</strong></template>
                  <el-table :data="claims" border size="small" max-height="420">
                    <el-table-column prop="claim.claimType" label="类型" width="110" />
                    <el-table-column prop="claim.claimText" label="Claim" min-width="240" show-overflow-tooltip />
                    <el-table-column prop="claim.status" label="状态" width="110" />
                    <el-table-column label="证据数" width="80"><template #default="{ row }">{{ row.evidence?.length || 0 }}</template></el-table-column>
                  </el-table>
                </el-card>
              </el-col>
            </el-row>
          </el-tab-pane>

          <el-tab-pane label="独立审稿" name="review">
            <el-form :inline="true" :model="reviewForm" class="review-form">
              <el-form-item label="类型"><el-select v-model="reviewForm.reviewType" class="w-[140px]"><el-option v-for="t in ['FACT','EDITORIAL','PROPAGATION','HUMAN']" :key="t" :label="t" :value="t" /></el-select></el-form-item>
              <el-form-item label="结论"><el-select v-model="reviewForm.decision" class="w-[160px]"><el-option v-for="d in ['PASS','CHANGES_REQUESTED','REJECT','UNCALIBRATED']" :key="d" :label="d" :value="d" /></el-select></el-form-item>
              <el-form-item label="问题 JSON"><el-input v-model="reviewForm.issuesText" class="w-[260px]" placeholder='{"issues":[]}' /></el-form-item>
              <el-form-item><el-button v-hasPermi="['heron:articleReview:submit']" type="primary" @click="submitReview">提交审稿</el-button></el-form-item>
            </el-form>
            <el-table :data="reviews" border>
              <el-table-column prop="reviewType" label="类型" width="120" />
              <el-table-column prop="reviewerIdentity" label="服务端审稿身份" min-width="180" show-overflow-tooltip />
              <el-table-column prop="reviewOrigin" label="来源" width="100" />
              <el-table-column prop="independent" label="独立" width="80" />
              <el-table-column prop="decision" label="结论" width="160" />
              <el-table-column prop="issuesJson" label="问题" min-width="260" show-overflow-tooltip />
              <el-table-column label="时间" width="180"><template #default="{ row }">{{ timeText(row.createTime) }}</template></el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="视觉槽位" name="visual">
            <el-table :data="visuals" border>
              <el-table-column prop="role" label="角色" width="90" />
              <el-table-column prop="slotId" label="槽位" min-width="160" />
              <el-table-column prop="decision" label="决策" width="170" />
              <el-table-column prop="assetId" label="素材" width="130" />
              <el-table-column prop="rightsStatus" label="许可" width="140" />
              <el-table-column prop="status" label="状态" width="110" />
              <el-table-column label="操作" width="140"><template #default="{ row }"><el-button v-hasPermi="['heron:articleProject:edit']" link type="primary" @click="openVisual(row as ArticleVisual)">替换素材</el-button></template></el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="人工修订" name="revise">
            <el-input v-model="articleText" type="textarea" :rows="20" class="mono" />
            <div class="revise-actions"><el-button v-hasPermi="['heron:articleProject:edit']" type="primary" @click="submitRevision">生成新版本</el-button></div>
          </el-tab-pane>

          <el-tab-pane label="账号文风" name="voice">
            <el-form :model="voiceForm" label-width="110px" class="voice-form">
              <el-form-item label="账号"><el-input v-model="voiceForm.accountId" /></el-form-item>
              <el-form-item label="版本"><el-input v-model="voiceForm.version" placeholder="v1" /></el-form-item>
              <el-form-item label="规则 JSON"><el-input v-model="voiceForm.rulesText" type="textarea" :rows="8" placeholder='{"prompt":"...","bannedPhrases":["..."]}' /></el-form-item>
              <el-form-item><el-button v-hasPermi="['heron:articleProject:edit']" type="primary" @click="saveVoice">保存并激活</el-button></el-form-item>
            </el-form>
            <el-table :data="voiceProfiles" border size="small">
              <el-table-column prop="accountId" label="账号" width="160" />
              <el-table-column prop="version" label="版本" width="120" />
              <el-table-column prop="status" label="状态" width="100" />
              <el-table-column prop="rulesJson" label="规则" min-width="320" show-overflow-tooltip />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </template>
    </el-card>

    <el-dialog v-model="visualVisible" title="替换视觉素材" width="520px">
      <el-form :model="visualForm" label-width="90px">
        <el-form-item label="素材 ID"><el-input v-model="visualForm.assetId" placeholder="留空表示该槽位不放图" /></el-form-item>
        <el-form-item label="说明"><el-input v-model="visualForm.caption" /></el-form-item>
        <el-form-item label="许可状态">
          <el-select v-model="visualForm.rightsStatus" clearable placeholder="留空读取资产元数据">
            <el-option v-for="r in ['ALLOWED','LICENSED','OWNED','PUBLIC_DOMAIN','AUTHORIZED','UNKNOWN']" :key="r" :label="r" :value="r" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="visualVisible = false">取消</el-button><el-button type="primary" @click="submitVisual">保存</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronArticleStudio" lang="ts">
import {
  getArticleProject, getArticleVersion, getClaims, getEvidence, getQualityDecision, getVoiceProfiles, listArticleProjects,
  listArticleReviews, listArticleVersions, listArticleVisuals, replaceArticleVisual, reviseArticleVersion,
  saveVoiceProfile, submitArticleReview
} from '@/api/heron/article';
import type {
  ArticleProject, ArticleReview, ArticleVersion, ArticleVisual, ClaimView, EvidenceSnapshotView,
  QualityDecision, VoiceProfile
} from '@/api/heron/article/types';
import { utcText } from '../../shared/heron-time';
import ArticlePreview from './ArticlePreview.vue';
import modal from '@/plugins/modal';

const timeText = utcText;
const projects = ref<ArticleProject[]>([]);
const versions = ref<ArticleVersion[]>([]);
const version = ref<ArticleVersion | null>(null);
const decision = ref<QualityDecision | null>(null);
const evidence = ref<EvidenceSnapshotView | null>(null);
const claims = ref<ClaimView[]>([]);
const reviews = ref<ArticleReview[]>([]);
const visuals = ref<ArticleVisual[]>([]);
const voiceProfiles = ref<VoiceProfile[]>([]);
const projectId = ref<string | number>('');
const versionId = ref<string | number>('');
const tab = ref('preview');
const articleText = ref('');
const visualVisible = ref(false);
const visualForm = reactive<Record<string, any>>({ slotId: '', assetId: '', caption: '', rightsStatus: '' });
const reviewForm = reactive<Record<string, any>>({ reviewType: 'FACT', decision: 'PASS', issuesText: '{}' });
const voiceForm = reactive<Record<string, any>>({ accountId: '', version: 'v1', rulesText: '{"prompt":""}' });

const short = (v?: string) => (v ? `${v.slice(0, 10)}…${v.slice(-6)}` : '-');

const loadProjects = async () => {
  const res = await listArticleProjects({ pageNum: 1, pageSize: 100 });
  projects.value = res.data?.rows || [];
};

const loadVersions = async () => {
  versionId.value = '';
  version.value = null;
  versions.value = [];
  const id = projectId.value;
  const res = await listArticleVersions(id);
  if (id === projectId.value) versions.value = res.data || [];
};

const loadVersionData = async () => {
  if (!versionId.value) return;
  const id = versionId.value;
  version.value = null;
  decision.value = null;
  evidence.value = null;
  claims.value = [];
  reviews.value = [];
  visuals.value = [];
  voiceProfiles.value = [];
  const detail = await getArticleVersion(id);
  if (versionId.value !== id || !detail.data) return;
  version.value = detail.data;
  articleText.value = pretty(detail.data?.contentSnapshot);
  reviewForm.issuesText = '{"issues":[]}';
  voiceForm.accountId = projects.value.find(p => String(p.id) === String(projectId.value))?.accountId || '';
  const [d, e, c, r, v, voices] = await Promise.all([
    getQualityDecision(versionId.value), getEvidence(versionId.value), getClaims(versionId.value),
    listArticleReviews(versionId.value), listArticleVisuals(versionId.value),
    getVoiceProfiles(projects.value.find((p) => String(p.id) === String(projectId.value))?.accountId)
  ]);
  if (versionId.value !== id) return;
  decision.value = d.data;
  evidence.value = e.data;
  claims.value = c.data || [];
  reviews.value = r.data || [];
  visuals.value = v.data || [];
  voiceProfiles.value = voices.data || [];
};

const pretty = (text?: string) => {
  if (!text) return '';
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
};

const submitReview = async () => {
  let issues = {};
  try { issues = JSON.parse(reviewForm.issuesText || '{}'); } catch { return modal.msgWarning('问题 JSON 不合法'); }
  await submitArticleReview(versionId.value, {
    reviewType: reviewForm.reviewType, decision: reviewForm.decision,
    issues, contentSha256: version.value?.contentSha256 || ''
  });
  modal.msgSuccess('审稿已记录');
  await loadVersionData();
};

const openVisual = (row: ArticleVisual) => {
  visualForm.slotId = row.slotId;
  visualForm.assetId = row.assetId || '';
  visualForm.caption = '';
  visualForm.rightsStatus = row.rightsStatus && row.rightsStatus !== 'UNKNOWN' ? row.rightsStatus : '';
  visualVisible.value = true;
};

const submitVisual = async () => {
  await replaceArticleVisual(versionId.value, visualForm.slotId, {
    assetId: visualForm.assetId, caption: visualForm.caption, rightsStatus: visualForm.rightsStatus || undefined
  });
  visualVisible.value = false;
  modal.msgSuccess('视觉槽位已替换');
  await loadVersionData();
};

const submitRevision = async () => {
  let article = null;
  try { article = JSON.parse(articleText.value); } catch { return modal.msgWarning('修订稿必须是合法 JSON'); }
  const res = await reviseArticleVersion(versionId.value, { article, reason: '编辑台人工修订' });
  modal.msgSuccess(`已生成 v${res.data.versionNo}`);
  await loadVersions();
  versionId.value = res.data.id;
  await loadVersionData();
};

const saveVoice = async () => {
  let rules = null;
  try { rules = JSON.parse(voiceForm.rulesText || '{}'); } catch { return modal.msgWarning('文风规则必须是 JSON'); }
  await saveVoiceProfile({ accountId: voiceForm.accountId, version: voiceForm.version, rules });
  modal.msgSuccess('文风已保存并激活');
  await loadVersionData();
};

const route = useRoute();
watch(() => route.fullPath, async path => {
  if (!route.path.endsWith('/article-studio')) return;
  await loadProjects();
  const { projectId: requested, versionId: requestedVersion } = route.query;
  if (path !== route.fullPath || typeof requested !== 'string' || !/^[1-9]\d{0,18}$/.test(requested)) return;
  let project = projects.value.find(row => String(row.id) === requested);
  if (!project) {
    project = (await getArticleProject(requested)).data;
    if (!project || path !== route.fullPath) return;
    projects.value.unshift(project);
  }
  projectId.value = project.id;
  await loadVersions();
  if (path !== route.fullPath || projectId.value !== project.id) return;
  const row = requestedVersion ? versions.value.find(v => String(v.id) === requestedVersion) : versions.value[0];
  if (!row) return;
  versionId.value = row.id;
  tab.value = 'preview';
  await loadVersionData();
}, { immediate: true });
</script>

<style scoped>
.toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.label { color: #6b7280; font-size: 12px; }
.value { font-size: 20px; font-weight: 700; margin: 4px 0; }
.muted { color: #6b7280; font-size: 12px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.mt-3 { margin-top: 12px; }
.review-form { margin-bottom: 12px; }
.revise-actions { margin-top: 10px; }
.voice-form { max-width: 760px; }
@media (max-width: 720px) {
  .summary-grid { grid-template-columns: 1fr; }
}
</style>
