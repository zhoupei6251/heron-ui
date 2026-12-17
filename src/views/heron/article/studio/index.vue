<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div><h3>图文编辑台</h3><p>核对当前版本的原文、配图与审核记录。同篇修订会重新审核并生成新版本。</p></div>
          <div class="actions">
            <el-select v-model="projectId" :disabled="reworking" filterable placeholder="选择项目" class="w-[260px]" @change="loadVersions">
              <el-option v-for="p in projects" :key="p.id" :label="p.title" :value="p.id" />
            </el-select>
            <el-select v-model="versionId" :disabled="reworking" placeholder="选择版本" class="w-[220px]" @change="loadVersionData">
              <el-option v-for="v in versions" :key="v.id" :label="`v${v.versionNo} · ${short(v.contentSha256)}`" :value="v.id" />
            </el-select>
            <el-button icon="Refresh" aria-label="刷新版本" circle :disabled="reworking || !versionId" :loading="loading" @click="loadVersionData" />
          </div>
        </div>
      </template>

      <el-alert v-if="loadError" :title="loadError" type="warning" :closable="false" />
      <el-skeleton v-if="!version && loading" :rows="5" animated />
      <el-empty v-else-if="!version" description="先选择项目和版本" />
      <template v-else>
        <div class="summary-grid">
          <el-card shadow="never"><div class="label">版本</div><div class="value">v{{ version.versionNo }}</div><div class="muted mono">{{ short(version.contentSha256) }}</div></el-card>
          <el-card shadow="never"><div class="label">发布准入</div><div class="value">{{ decision ? (decision.publishAllowed ? '已准入' : '未准入') : '待核对' }}</div><div class="muted">{{ decision?.finalStatus }} · {{ decision?.publishGateMode || '—' }}</div></el-card>
          <el-card shadow="never"><div class="label">规则校验</div><div class="value">{{ decision?.deterministic || '—' }}</div><div class="muted">事实 {{ decision?.fact || '—' }} · 编辑 {{ decision?.editorial || '—' }}</div></el-card>
          <el-card shadow="never"><div class="label">传播校准</div><div class="value">{{ decision?.propagation || '—' }}</div><div class="muted">人工审稿 {{ decision?.human || '—' }}</div></el-card>
        </div>
        <div v-if="canPublishQuery" class="actions mt-3">
          <span>本版发布记录 · {{ publication }}</span>
          <el-button link type="primary" @click="openPublish">查看发布管理</el-button>
        </div>
        <ReviewNotes :reviews="reviews" :version="version" @locate="locate" @evidence="showEvidence" />

        <el-tabs v-model="tab" class="mt-3">
          <el-tab-pane label="稿件预览" name="preview">
            <el-alert v-if="imagesError" title="冻结包图片读取失败，文字与审稿仍可查看。" type="warning" :closable="false">
              <el-button link type="primary" @click="loadImages(version.id)">重试图片</el-button>
            </el-alert>
            <ArticlePreview ref="preview" :snapshot="version.contentSnapshot" :source-url="evidence?.snapshot?.sourceUrl" :images="images" :pending="imagesPending" />
          </el-tab-pane>
          <el-tab-pane label="证据与 Claim" name="evidence">
            <el-row :gutter="12">
              <el-col :xs="24" :lg="12">
                <el-card shadow="never"><template #header><strong>证据段</strong></template>
                  <el-table :data="evidence?.segments || []" border size="small" max-height="420">
                    <el-table-column prop="segmentNo" label="#" width="50" />
                    <el-table-column prop="segmentText" label="原文" min-width="320" show-overflow-tooltip />
                    <el-table-column label="offset" width="120"><template #default="{ row }">{{ row.startOffset }}-{{ row.endOffset }}</template></el-table-column>
                  </el-table>
                </el-card>
              </el-col>
              <el-col :xs="24" :lg="12">
                <el-card shadow="never"><template #header><strong>Claim 账本 {{ blockLabel(evidenceBlock) }}</strong>
                  <el-button v-if="evidenceBlock" link type="primary" @click="evidenceBlock = ''">查看全部</el-button>
                </template>
                  <el-table :data="visibleClaims" border size="small" max-height="520" empty-text="此处没有可核对的事实记录">
                    <el-table-column type="expand">
                      <template #default="{ row }">
                        <div v-if="!row.evidence?.length" class="quote">未关联证据</div>
                        <blockquote v-for="item in (row as ClaimView).evidence" :key="item.link.segmentId" class="quote">
                          原文段 {{ item.segment?.segmentNo ?? '—' }} · {{ item.link.quote || item.segment?.segmentText || '暂无引文' }}
                        </blockquote>
                      </template>
                    </el-table-column>
                    <el-table-column label="对应位置" width="88">
                      <template #default="{ row }"><el-button v-if="blockLabel(row.claim.blockId)" link type="primary" @click="locate(row.claim.blockId)">{{ blockLabel(row.claim.blockId) }}</el-button></template>
                    </el-table-column>
                    <el-table-column prop="claim.claimType" label="类型" width="110" />
                    <el-table-column prop="claim.normalizedText" label="事实内容" min-width="180" />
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
              <el-table-column type="expand"><template #default="{ row }"><pre class="quote">{{ pretty(row.issuesJson) }}</pre></template></el-table-column>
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

          <el-tab-pane v-if="canRework" label="同篇修订" name="rework">
            <p v-if="!sourceRun || !paragraphs.length || paragraphs.length > 64">仅支持最新成功冻结的图文生产版本，正文须为 1 至 64 段。</p>
            <template v-else>
              <p>基于 v{{ version.versionNo }} 修订正文，保留段落顺序和数量。提交后重新审核结构、配图和事实，原稿不变。</p>
              <div v-for="(paragraph, index) in paragraphs" :key="index" class="paragraph">
                <label :for="`revision-${index}`">第 {{ index + 1 }} 段 · {{ limits[index].count }} 字</label>
                <span :class="{ invalid: limits[index].invalid }">（需 30 至 {{ limits[index].max }} 字）</span>
                <el-input
                  :id="`revision-${index}`" type="textarea" :autosize="{ minRows: 2 }" :disabled="reworking"
                  :model-value="paragraph" @update:model-value="updateParagraph(index, $event)"
                />
              </div>
              <el-button v-hasPermi="['heron:articleProject:generate']" type="primary" :loading="reworking" :disabled="!changed || limits.some(item => item.invalid)" @click="submitRework">提交同篇修订并重新审核</el-button>
            </template>
          </el-tab-pane>
          <el-tab-pane label="人工修订" name="revise">
            <p>直接保存 JSON 只生成版本。如需保留原始取证并重新执行审核，请使用同篇修订。</p>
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
  listArticleReviews, listArticleVersions, listArticleVisuals, listArticlePreviewImages, listPublishAttempts,
  replaceArticleVisual, reviseArticleVersion, reworkArticleRun,
  saveVoiceProfile, submitArticleReview
} from '@/api/heron/article';
import type {
  ArticleProject, ArticleReview, ArticleVersion, ArticleVisual, ArticlePreviewImage, ClaimView, EvidenceSnapshotView,
  QualityDecision, VoiceProfile
} from '@/api/heron/article/types';
import { utcText } from '../../shared/heron-time';
import { getProduction } from '@/api/heron/production';
import { checkPermi } from '@/utils/permission';
import ArticlePreview from './ArticlePreview.vue';
import ReviewNotes from './ReviewNotes.vue';
import { blockLabel, isFrozenRun, paragraphLimit, parseArticle } from './review-notes';
import modal from '@/plugins/modal';

const timeText = utcText;
const router = useRouter();
const canRework = computed(() => checkPermi(['heron:articleProject:generate']));
const canPublishQuery = computed(() => checkPermi(['heron:articlePublish:query']));
const loading = ref(false);
const loadError = ref('');
const publication = ref('—');
const preview = ref<InstanceType<typeof ArticlePreview>>();
const images = shallowRef<ArticlePreviewImage[]>([]);
const imagesPending = ref(false);
const imagesError = ref(false);
const evidenceBlock = ref('');
const sourceRun = ref('');
const reworking = ref(false);
const drafts = reactive(new Map<string, string[]>());
const projects = ref<ArticleProject[]>([]);
const versions = ref<ArticleVersion[]>([]);
const version = ref<ArticleVersion | null>(null);
const decision = ref<QualityDecision | null>(null);
const evidence = ref<EvidenceSnapshotView | null>(null);
const claims = ref<ClaimView[]>([]);
const visibleClaims = computed(() => evidenceBlock.value ? claims.value.filter(row => row.claim.blockId === evidenceBlock.value) : claims.value);
const reviews = ref<ArticleReview[]>([]);
const visuals = ref<ArticleVisual[]>([]);
const voiceProfiles = ref<VoiceProfile[]>([]);
const projectId = ref<string | number>('');
const versionId = ref<string | number>('');
const tab = ref('preview');
const articleText = ref('');
const draftKey = computed(() => version.value ? `${version.value.id}/${version.value.contentSha256}` : '');
const original = computed(() => parseArticle(version.value?.contentSnapshot || '')?.paragraphs.map(p => p.text) || []);
const paragraphs = computed(() => drafts.get(draftKey.value) || original.value);
const limits = computed(() => paragraphs.value.map(paragraphLimit));
const changed = computed(() => paragraphs.value.some((text, i) => text.trim() !== original.value[i]?.trim()));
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
  loadError.value = '';
  loading.value = false;
  versionId.value = '';
  version.value = null;
  versions.value = [];
  const id = projectId.value;
  const res = await listArticleVersions(id);
  if (id === projectId.value) versions.value = res.data || [];
};

const loadImages = async (id: string) => {
  const current = version.value;
  imagesError.value = false;
  imagesPending.value = true;
  try {
    const result = await listArticlePreviewImages(id);
    if (current === version.value) images.value = result.data || [];
  } catch {
    if (current === version.value) imagesError.value = true;
  } finally {
    if (current === version.value) imagesPending.value = false;
  }
};

let requestNo = 0;
const loadVersionData = async () => {
  if (!versionId.value) return;
  const request = ++requestNo;
  const id = versionId.value;
  const project = projects.value.find(p => String(p.id) === String(projectId.value));
  const stale = () => requestNo !== request || id !== versionId.value;
  loading.value = true;
  loadError.value = '';
  version.value = null;
  decision.value = null;
  evidence.value = null;
  evidenceBlock.value = '';
  publication.value = '—';
  sourceRun.value = '';
  images.value = [];
  claims.value = [];
  reviews.value = [];
  visuals.value = [];
  voiceProfiles.value = [];
  try {
    const { data } = await getArticleVersion(id);
    if (stale()) return;
    if (!project || !data || String(data.id) !== String(id) || (data.projectId && String(data.projectId) !== String(project.id))) {
      loadError.value = '项目与版本不匹配，请重新选择。';
      return;
    }
    version.value = data;
    void loadImages(data.id);
    articleText.value = pretty(data.contentSnapshot);
    reviewForm.issuesText = '{"issues":[]}';
    voiceForm.accountId = project.accountId;
    const results = await Promise.allSettled([
      getQualityDecision(id), getEvidence(id), getClaims(id), listArticleReviews(id), listArticleVisuals(id),
      getVoiceProfiles(project.accountId),
      canPublishQuery.value ? listPublishAttempts(project.id) : undefined,
      canRework.value && data.productionTaskId ? getProduction(data.productionTaskId) : undefined
    ]);
    if (stale()) return;
    const [d, e, c, r, v, voices, attempts, run] = results;
    if (d.status === 'fulfilled' && d.value.data?.contentSha256 === data.contentSha256) decision.value = d.value.data;
    if (e.status === 'fulfilled') evidence.value = e.value.data;
    if (c.status === 'fulfilled') claims.value = c.value.data || [];
    if (r.status === 'fulfilled') reviews.value = r.value.data || [];
    if (v.status === 'fulfilled') visuals.value = v.value.data || [];
    if (voices.status === 'fulfilled') voiceProfiles.value = voices.value.data || [];
    if (attempts.status === 'fulfilled' && attempts.value) {
      publication.value = attempts.value.data?.find(row => String(row.versionId) === String(id))?.status || '暂无记录';
    }
    if (run.status === 'fulfilled' && run.value?.data && isFrozenRun(run.value.data, project.id, data, project.latestVersionId)) {
      sourceRun.value = run.value.data.id;
    }
    const names = ['发布准入', '证据', '事实', '审稿', '配图', '文风', '发布记录', '原始生产任务'];
    const failed = names.filter((_, i) => results[i].status === 'rejected');
    if (failed.length) loadError.value = `${failed.join('、')}读取失败，请刷新版本重试。`;
  } catch {
    if (!stale()) loadError.value = '稿件读取失败，请刷新版本重试。';
  } finally {
    if (!stale()) loading.value = false;
  }
};

const locate = async (block: string) => {
  tab.value = 'preview';
  await nextTick();
  if (!preview.value?.focusBlock(block)) modal.msgWarning('本版稿件中找不到对应位置');
};

const showEvidence = (block: string) => {
  evidenceBlock.value = block;
  tab.value = 'evidence';
};

const openPublish = () => router.push({ path: '/heron/article-publish', query: { projectId: projectId.value, versionId: versionId.value } });

const updateParagraph = (index: number, text: string) => {
  const next = [...paragraphs.value];
  next[index] = text;
  drafts.set(draftKey.value, next);
};

const submitRework = async () => {
  if (reworking.value || !sourceRun.value || !version.value || !changed.value) return;
  const key = draftKey.value;
  const id = String(projectId.value);
  const revised = paragraphs.value.map(text => text.trim());
  if (limits.value.some(item => item.invalid)) return modal.msgWarning('请检查段落长度');
  reworking.value = true;
  try {
    const { data } = await reworkArticleRun(id, sourceRun.value, { versionId: version.value.id, paragraphs: revised });
    if (!data?.runId || String(data.projectId) !== id) return modal.msgWarning('未收到有效回执，请先核对项目运行历史');
    drafts.delete(key);
    modal.msgSuccess('同篇修订已入队');
    if (key === draftKey.value && route.path.endsWith('/article-studio')) {
      await router.push({ path: '/heron/article-work', query: { projectId: id, runId: data.runId } });
    }
  } finally {
    reworking.value = false;
  }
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
.quote { margin: 8px 16px; white-space: pre-wrap; overflow-wrap: anywhere; }
.paragraph { margin: 0 0 16px; max-width: 50rem; line-height: 2; }
.invalid { color: var(--el-color-danger); }
.summary-grid > * { overflow-wrap: anywhere; }
@media (max-width: 720px) {
  .summary-grid { grid-template-columns: 1fr; }
}
</style>
