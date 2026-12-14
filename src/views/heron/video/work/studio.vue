<template>
  <div class="p-2 app-container heron-work-studio-page">
    <div class="studio-bar">
      <el-button link icon="ArrowLeft" @click="goBack">返回视频作品</el-button>
      <div class="studio-bar-meta">
        <el-tag v-if="work?.currentVersion" :type="reviewTag[work.currentVersion.reviewStatus] || 'info'" size="small">
          v{{ work.currentVersion.versionNo }} ·
          {{ reviewText[work.currentVersion.reviewStatus] || work.currentVersion.reviewStatus }}
        </el-tag>
        <span class="revision-badge">修订 {{ work?.revision ?? '-' }}</span>
      </div>
    </div>

    <el-skeleton v-if="loading" :rows="8" animated />

    <el-empty v-else-if="!work" description="这个作品不存在，或你没有访问权限" />

    <template v-else>
      <h1 class="studio-title">{{ work.title }}</h1>

      <el-alert
        v-for="reason in capabilityReasons"
        :key="reason"
        class="mb-2"
        type="warning"
        :closable="false"
        :title="reason"
      />

      <el-alert
        v-if="liveTask"
        class="mb-2"
        :type="liveTask.status === 'failed' ? 'error' : liveTask.status === 'succeeded' ? 'success' : 'info'"
        :closable="false"
        show-icon
      >
        <template #title>
          {{ productionStatusText[liveTask.status] || liveTask.status }}
          <template v-if="liveTask.stage">　阶段 {{ liveTask.stage }}</template>
          <template v-if="liveTask.progress != null">　进度 {{ liveTask.progress }}%</template>
        </template>
        <div v-if="liveTask.errorReason" class="task-reason">{{ liveTask.errorReason }}</div>
        <el-button
          v-if="isProductionActive(liveTask.status)"
          v-hasPermi="['heron:production:cancel']"
          link
          type="warning"
          @click="handleCancelTask"
        >
          取消这次生成
        </el-button>
      </el-alert>

      <div class="studio-grid">
        <!-- 左栏：内容结构 -->
        <aside class="studio-col studio-col--left">
          <DraftPanel
            v-model:title="draftForm.title"
            v-model:draft="draftForm.draft"
            :candidate-id="work.candidateId"
            :voice-key="draftForm.voiceKey"
            :saving-draft="savingDraft"
            @save="handleSaveDraft"
          />
          <VersionHistoryPanel
            v-model:page="versionQuery.pageNum"
            v-model:limit="versionQuery.pageSize"
            :versions="versions"
            :selected-id="selected?.id"
            :version-loading="versionLoading"
            :version-total="versionTotal"
            @select="selectVersion"
            @pagination="loadVersions"
          />
        </aside>

        <!-- 中栏：预览与编辑 -->
        <main class="studio-col studio-col--center">
          <PreviewPanel
            :selected="selected"
            :preview-loading="previewLoading"
            :has-opening="Boolean(artifact('opening_preview')?.available)"
            :can-seek="!previewLoading && Boolean(artifact('mp4')?.available)"
            :playhead-ms="previewKind === 'mp4' ? playheadMs : -1"
            :review-segments="reviewSegments"
            :subtitle-loading="subtitleLoading"
            :subtitle-error="subtitleError"
            @preview="loadPreview"
            @download="handleDownload"
            @seek="seekVideo"
            @note="noteSegment"
          >
            <div v-if="previewUrl" class="preview-shell">
              <img v-if="previewKind === 'contact_sheet'" :src="previewUrl" alt="成片九宫格核对图" class="contact-sheet" />
              <video v-else ref="previewPlayer" :src="previewUrl" controls class="player"
                @loadedmetadata="applyPendingSeek" @timeupdate="updatePlayhead" />
            </div>
            <p v-else class="muted">点上面的按钮加载预览。产物受登录态保护，不能直接拖进播放器。</p>
          </PreviewPanel>
          <TrendReportPanel
            v-if="selected && artifact('trend')"
            :trend-report="trendReport"
            :trend-loading="trendLoading"
            :trend-error="trendError"
          />
          <QualityGatePanel :selected="selected" :check-rows="checkRows" />
          <ReviewPanel
            v-model:decision="reviewForm.decision"
            v-model:reason="reviewForm.reason"
            v-model:fingerprints-confirmed="fingerprintsConfirmed"
            :selected="selected"
            :reviewing="reviewing"
            :contact-sha="contactSha"
            :video-sha="videoSha"
            @review="handleReview"
          />
          <PublicationPanel
            v-model:publish-url-input="publishUrlInput"
            v-model:plays="metricForm.plays"
            v-model:completion="metricForm.completion"
            v-model:likes="metricForm.likes"
            :selected="selected"
            :publish-url-saving="publishUrlSaving"
            :metric-saving="metricSaving"
            :latest-metric="latestMetric"
            @updated="handlePublishUpdated"
            @save-url="savePublishUrl"
            @save-metric="saveMetric"
          />
          <QualityReportPanel
            v-if="selected"
            :selected="selected"
            :check-rows="checkRows"
            :review-segments="reviewSegments"
            :quality-frames="qualityFrames"
            :quality-frames-loading="qualityFramesLoading"
            @load-frames="loadQualityFrames"
          />
        </main>

        <!-- 右栏：创作设置 -->
        <aside class="studio-col studio-col--right">
          <GenerationPanel
            :voice-key="draftForm.voiceKey"
            :active-task-id="work.activeTaskId"
            :check-rows="checkRows"
            :generating="generating"
            @generate="handleGenerate"
          />
        </aside>
      </div>
    </template>
  </div>
</template>

<script setup name="HeronNewsWorkStudio" lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { NewsDraftForm, NewsReviewForm, NewsVideoVersion, NewsWork } from '@/api/heron/newsWork/types';
import type { ProductionCapabilities, ProductionFile, ProductionTask } from '@/api/heron/production/types';
import {
  fetchNewsPreview,
  fetchQualityFrames,
  generateNewsVideo,
  getNewsWork,
  getNewsVersion,
  listNewsVersions,
  confirmNewsVersion,
  backfillNewsPublishUrl,
  saveNewsDraft
} from '@/api/heron/newsWork';
import type { NewsQualityFrame } from '@/api/heron/newsWork/types';
import { getProduction, getProductionCapabilities, cancelProduction } from '@/api/heron/production';
import { listNewsMetrics, saveNewsMetric } from '@/api/heron/metrics';
import type { NewsMetric } from '@/api/heron/metrics';
import modal from '@/plugins/modal';
import { download } from '@/utils/request';
import { useLoading } from '@/hooks/async/useLoading';
import { isProductionActive, productionStatusText } from '../production/task-state';
import { reviewTimeline, timelineTime } from './review-timeline';
import type { ReviewSegment } from './review-timeline';
import { measuredText, parseQualityGates } from './quality-report';
import { parseTrendReport, type TrendReport } from './trend-report';
import { confirmationMessage, publicationState } from '../../shared/publish-state';
import { reviewTag, reviewText } from './review-state';
import type { GateRow } from './types';
import DraftPanel from './DraftPanel.vue';
import VersionHistoryPanel from './VersionHistoryPanel.vue';
import PreviewPanel from './PreviewPanel.vue';
import TrendReportPanel from './TrendReportPanel.vue';
import QualityGatePanel from './QualityGatePanel.vue';
import ReviewPanel from './ReviewPanel.vue';
import PublicationPanel from './PublicationPanel.vue';
import QualityReportPanel from './QualityReportPanel.vue';
import GenerationPanel from './GenerationPanel.vue';

const route = useRoute();
const router = useRouter();

const { loading, setLoading } = useLoading(true);
const work = ref<NewsWork>();
// 音色由服务端在认领时选定；这个常量只在服务端没给值时兜底
const LOCKED_VOICE_KEY = 'zh-CN-XiaoxiaoNeural';
const draftForm = ref<NewsDraftForm>({
  expectedRevision: 0,
  title: '',
  draft: '',
  voiceKey: LOCKED_VOICE_KEY
});
const savingDraft = ref(false);
const generating = ref(false);
const versionLoading = ref(false);
const versions = ref<NewsVideoVersion[]>([]);
const versionTotal = ref(0);
const versionQuery = ref<PageQuery>({ pageNum: 1, pageSize: 20 });
let versionsRequest = 0;
let versionRequest = 0;
const selected = ref<NewsVideoVersion>();
const reviewing = ref(false);
const fingerprintsConfirmed = ref(false);
const reviewForm = ref<NewsReviewForm>({ decision: 'approved', contactSha256: '', videoSha256: '', reason: '' });
const metricForm = ref<{ plays?: number; completion?: number; likes?: number }>({});
const latestMetric = ref<NewsMetric>();
const metricSaving = ref(false);

const loadMetrics = async (versionId?: string) => {
  latestMetric.value = undefined;
  if (!versionId) return;
  try {
    const res = await listNewsMetrics(versionId);
    latestMetric.value = res.data?.[0];
  } catch {
    // 读不到表现不影响审片，静默留空
  }
};

const saveMetric = async () => {
  if (!selected.value) return;
  metricSaving.value = true;
  try {
    await saveNewsMetric({
      versionId: selected.value.id,
      platform: 'douyin',
      plays: metricForm.value.plays,
      completionRate: metricForm.value.completion === undefined ? undefined : metricForm.value.completion / 100,
      likes: metricForm.value.likes
    });
    modal.msgSuccess('表现已记录');
    await loadMetrics(selected.value.id);
  } finally {
    metricSaving.value = false;
  }
};

const publishUrlInput = ref('');
const publishUrlSaving = ref(false);

const savePublishUrl = async () => {
  const url = publishUrlInput.value.trim();
  if (!work.value || !selected.value || !url) return;
  publishUrlSaving.value = true;
  try {
    const res = await backfillNewsPublishUrl(work.value.id, selected.value.id, url);
    modal.msgSuccess('作品链接已补上');
    publishUrlInput.value = '';
    await handlePublishUpdated(res.data);
  } finally {
    publishUrlSaving.value = false;
  }
};

const previewUrl = ref('');
const previewKind = ref('');
const previewLoading = ref(false);
const previewPlayer = ref<HTMLVideoElement>();
const playheadMs = ref(0);
const subtitleText = ref('');
const subtitleLoading = ref(false);
const subtitleError = ref('');
const reviewSegments = computed(() => reviewTimeline(selected.value?.checks, subtitleText.value));
const trendReport = ref<TrendReport | null>(null);
const trendLoading = ref(false);
const trendError = ref('');
let previewRequest = 0;
let subtitleRequest = 0;
let trendRequest = 0;
let pendingSeekMs: number | undefined;
const capabilities = ref<ProductionCapabilities>();

// shortcut: 生成受理键在打开作品时生成一次，重试复用同一个键；需要跨会话恢复时改由后端下发。
const newRequestKey = () => crypto.randomUUID?.() ?? `ui-${Date.now()}-${Math.random().toString(36).slice(2)}`;
let requestKey = newRequestKey();

const contactSha = computed(() => artifact('contact_sheet')?.sha256 || '');
const videoSha = computed(() => artifact('mp4')?.sha256 || '');

const checkRows = computed<GateRow[]>(() =>
  parseQualityGates(selected.value?.checks).map(gate => ({
    gate: gate.gate,
    passed: gate.passed,
    measured: gate.measured,
    measuredText: measuredText(gate.measured),
    detail: [gate.reason, gate.inputLocator].filter(Boolean).join(' · ')
  }))
);

/**
 * 补充评审抽帧：只在人点了按钮之后才跑。
 * 自动抽会让每条片都多一次 ffmpeg，抽出来的帧也没人看。
 */
const qualityFrames = ref<NewsQualityFrame[]>([]);
const qualityFramesLoading = ref(false);

const capabilityReasons = computed(() => {
  const news = capabilities.value?.news;
  if (!news || news.available || !news.reasons?.length) return [];
  return [`新闻生成当前不可用：${news.reasons.join('；')}`];
});

function artifact(kind: string) {
  return selected.value?.artifacts?.find(file => file.kind === kind);
}

const goBack = () => {
  router.push('/heron/work');
};

const reloadWork = async (workId: string) => {
  const res = await getNewsWork(workId);
  work.value = res.data;
  draftForm.value = {
    expectedRevision: res.data.revision,
    title: res.data.title,
    draft: res.data.draft || '',
    voiceKey: res.data.voiceKey || LOCKED_VOICE_KEY
  };
};

/**
 * 生成是分钟级的真渲染，页面不能停在「已受理」。静默盯任务详情而不是重读工作台，
 * 是为了不覆盖操作员正在输入的草稿；到终态才整页刷新一次。
 */
let watchTimer: number | undefined;
const liveTask = ref<ProductionTask>();

const stopWatch = () => {
  if (watchTimer !== undefined) {
    window.clearTimeout(watchTimer);
    watchTimer = undefined;
  }
};

const watchTask = async (taskId: string) => {
  try {
    const res = await getProduction(taskId);
    liveTask.value = res.data;
    if (isProductionActive(res.data.status)) {
      // shortcut: 后台标签页会被浏览器降频到约 1 次/分钟；要秒级恢复就照 production/index.vue 补 visibilitychange。
      watchTimer = window.setTimeout(() => void watchTask(taskId), 2000);
      return;
    }
    await Promise.all([reloadWork(res.data.bizId), loadVersions()]);
  } catch {
    stopWatch();
  }
};

const loadVersions = async () => {
  if (!work.value) return;
  const workId = work.value.id;
  const request = ++versionsRequest;
  versionLoading.value = true;
  try {
    const res = await listNewsVersions(workId, versionQuery.value);
    if (request !== versionsRequest || work.value?.id !== workId) return;
    versions.value = res.data?.rows || [];
    versionTotal.value = res.data?.total || 0;
  } finally {
    if (request === versionsRequest) versionLoading.value = false;
  }
};

/**
 * 列表接口不下发稿件正文与冻结快照（一条正文几百 KB），单版本详情才带。
 * 质量报告要读稿件，所以选版本时补一次详情，把两个接口的返回对齐到同一份数据。
 */
const loadVersionDetail = async (versionId: string, request: number) => {
  const workId = work.value?.id;
  if (!workId) return;
  try {
    const res = await getNewsVersion(workId, versionId);
    if (request !== versionRequest || selected.value?.id !== versionId) return;
    selected.value = { ...selected.value, ...res.data };
  } catch {
    // 详情读不到就保留列表里的字段，质量报告据此标注缺失，不伪造内容。
  }
};

const selectVersion = (row?: NewsVideoVersion, loaded?: NewsVideoVersion) => {
  const request = ++versionRequest;
  releasePreview();
  releaseTrend();
  fingerprintsConfirmed.value = false;
  reviewForm.value = { decision: 'approved', contactSha256: '', videoSha256: '', reason: '' };
  selected.value = !row ? undefined : loaded ? { ...row, ...loaded } : row;
  qualityFrames.value = [];
  qualityFramesLoading.value = false;
  void loadReviewSubtitles();
  void loadMetrics(row?.id);
  void loadTrend();
  if (row && !loaded) void loadVersionDetail(row.id, request);
};

const selectRequestedVersion = async () => {
  const workId = work.value?.id;
  const versionId = String(route.query.versionId || '');
  if (!workId || !versionId) return;
  const request = ++versionRequest;
  try {
    const result = await getNewsVersion(workId, versionId);
    if (request === versionRequest && work.value?.id === workId) selectVersion(result.data, result.data);
  } catch {
    if (request === versionRequest) modal.msgWarning('指定版本读取失败，请从版本历史选择。');
  }
};

const handlePublishUpdated = async (row: NewsVideoVersion) => {
  if (work.value?.id !== row.workId) return;
  if (selected.value?.id === row.id) selectVersion(row, row);
  try {
    const [, refreshed] = await Promise.all([loadVersions(), getNewsWork(row.workId)]);
    if (work.value?.id === row.workId) work.value = refreshed.data;
  } catch {
    modal.msgWarning('当前版本状态已更新，作品列表暂时刷新失败。');
  }
};

const releasePreview = () => {
  previewRequest++;
  previewLoading.value = false;
  pendingSeekMs = undefined;
  playheadMs.value = 0;
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = '';
  }
  previewKind.value = '';
};

/**
 * 补充评审抽帧：按字幕实测区间从成片抽帧。
 * 帧只在这里看，不写回报告——报告一次写入、不可覆盖。
 */
const loadQualityFrames = async () => {
  const version = selected.value;
  const workId = work.value?.id;
  if (!version || !workId || qualityFramesLoading.value) return;
  qualityFramesLoading.value = true;
  try {
    const res = await fetchQualityFrames(String(workId), String(version.id));
    qualityFrames.value = res.data ?? [];
  } catch {
    qualityFrames.value = [];
    modal.msgWarning('抽取画面失败，请确认该版本成片仍在。');
  } finally {
    qualityFramesLoading.value = false;
  }
};

const loadReviewSubtitles = async () => {
  const request = ++subtitleRequest;
  subtitleText.value = '';
  subtitleError.value = '';
  subtitleLoading.value = false;
  const version = selected.value;
  const workId = work.value?.id;
  if (!version || !workId || !reviewSegments.value.length) return;
  const file = version.artifacts?.find(item => item.kind === 'subtitles' && item.available);
  if (!file) {
    subtitleError.value = '此版本没有可读取的口播字幕，仍可按实测时间定位。';
    return;
  }
  subtitleLoading.value = true;
  try {
    const blob = await fetchNewsPreview(workId, version.id, file.artifactId);
    const text = await blob.text();
    if (request === subtitleRequest) subtitleText.value = text;
  } catch {
    if (request === subtitleRequest) subtitleError.value = '字幕读取失败，请播放核对口播；实测时间仍可定位。';
  } finally {
    if (request === subtitleRequest) subtitleLoading.value = false;
  }
};

const releaseTrend = () => {
  trendRequest++;
  trendReport.value = null;
  trendLoading.value = false;
  trendError.value = '';
};

/**
 * trend 产物是 JSON 快照，和字幕一样走预览通道读 blob 再解析；
 * 读不到或解析不了都只说明这条产物异常，不从别处补一份判定。
 */
const loadTrend = async () => {
  const request = ++trendRequest;
  trendReport.value = null;
  trendLoading.value = false;
  trendError.value = '';
  const version = selected.value;
  const workId = work.value?.id;
  if (!version || !workId) return;
  const file = version.artifacts?.find(item => item.kind === 'trend');
  if (!file) return;
  if (!file.available) {
    trendError.value = '趋势判定产物标记为不可用，无法读取 trend.json。';
    return;
  }
  trendLoading.value = true;
  try {
    const blob = await fetchNewsPreview(workId, version.id, file.artifactId);
    const raw = await blob.text();
    if (request !== trendRequest) return;
    const report = parseTrendReport(raw);
    if (report) trendReport.value = report;
    else trendError.value = '趋势判定解析失败：trend.json 不是 trend/1 契约或已损坏。';
  } catch {
    if (request === trendRequest) trendError.value = '趋势判定读取失败，可再选一次该版本重试。';
  } finally {
    if (request === trendRequest) trendLoading.value = false;
  }
};

const updatePlayhead = () => {
  playheadMs.value = Math.round((previewPlayer.value?.currentTime || 0) * 1000);
};

const applyPendingSeek = () => {
  const player = previewPlayer.value;
  if (pendingSeekMs === undefined || !player || player.readyState < 1) return;
  player.pause();
  player.currentTime = Math.min(pendingSeekMs / 1000, Math.max(0, player.duration - 0.05));
  pendingSeekMs = undefined;
  updatePlayhead();
};

const seekVideo = async (startMs: number) => {
  const versionId = selected.value?.id;
  if (!previewUrl.value || previewKind.value !== 'mp4') await loadPreview('mp4');
  if (!versionId || selected.value?.id !== versionId || previewKind.value !== 'mp4' || !previewUrl.value) return;
  pendingSeekMs = startMs;
  await nextTick();
  applyPendingSeek();
};

const noteSegment = (segment: ReviewSegment) => {
  const marker = `[${segment.label} ${timelineTime(segment.startMs)}—${timelineTime(segment.endMs)}] `;
  reviewForm.value.decision = 'rejected';
  if (!reviewForm.value.reason?.includes(marker)) {
    reviewForm.value.reason = [reviewForm.value.reason, marker].filter(Boolean).join('\n').slice(0, 1000);
  }
};

const handleSaveDraft = async () => {
  if (!work.value) return;
  savingDraft.value = true;
  try {
    await saveNewsDraft(work.value.id, draftForm.value);
    modal.msgSuccess('草稿已保存');
    await reloadWork(work.value.id);
  } finally {
    savingDraft.value = false;
  }
};

const handleGenerate = async () => {
  if (!work.value) return;
  try {
    await modal.confirm('发起生成会排队执行真实渲染，能力未放行时后端会直接拒绝。确定现在发起？');
  } catch {
    return;
  }
  generating.value = true;
  try {
    const res = await generateNewsVideo(work.value.id, {
      requestKey,
      expectedRevision: draftForm.value.expectedRevision
    });
    modal.msgSuccess(`已受理，任务 ${res.data.id}`);
    requestKey = newRequestKey();
    await reloadWork(work.value.id);
    await loadVersions();
    void watchTask(res.data.id);
  } finally {
    generating.value = false;
  }
};

const handleCancelTask = async () => {
  if (!liveTask.value) return;
  try {
    await modal.confirm('确定取消这次生成？执行中的渲染会先收到停止信号，确认进程退出后才显示已取消。');
  } catch {
    return;
  }
  await cancelProduction(liveTask.value.id);
  modal.msgSuccess('已提交取消');
};

const handlePreview = async (file: ProductionFile) => {
  if (!work.value || !selected.value) return;
  releasePreview();
  const request = previewRequest;
  previewLoading.value = true;
  try {
    const blob = await fetchNewsPreview(work.value.id, selected.value.id, file.artifactId);
    if (request !== previewRequest) return;
    previewKind.value = file.kind;
    previewUrl.value = URL.createObjectURL(blob);
  } finally {
    if (request === previewRequest) previewLoading.value = false;
  }
};

const loadPreview = async (kind: string) => {
  const file = artifact(kind);
  if (!file) {
    modal.msgError(kind === 'mp4' ? '这一版没有视频产物' : '这一版没有九宫格产物');
    return;
  }
  await handlePreview(file);
};

const handleDownload = (file?: ProductionFile) => {
  if (!work.value || !selected.value) return;
  const video = file ?? artifact('mp4');
  if (!video) {
    modal.msgError('该版本没有视频产物');
    return;
  }
  void download(
    `/heron/newsWork/${work.value.id}/versions/${selected.value.id}/download`,
    { artifactId: video.artifactId, videoSha256: video.sha256 },
    `${video.sha256.slice(0, 8)}.mp4`
  );
};

const handleReview = async () => {
  if (!work.value || !selected.value) return;
  reviewing.value = true;
  const version = selected.value;
  const workId = work.value.id;
  try {
    const res = await confirmNewsVersion(workId, version.id, {
      ...reviewForm.value,
      contactSha256: contactSha.value,
      videoSha256: videoSha.value
    });
    const message = `v${res.data.versionNo} · ${confirmationMessage(res.data)}`;
    if (['started', 'unknown'].includes(publicationState(res.data))) modal.msgWarning(message);
    else modal.msgSuccess(message);
    await handlePublishUpdated(res.data);
  } catch {
    try {
      const current = await getNewsVersion(workId, version.id);
      await handlePublishUpdated(current.data);
    } catch {
      modal.msgWarning('暂时无法刷新发布状态，请先到平台核对；系统不会自动重试上传。');
    }
  } finally {
    reviewing.value = false;
  }
};

const loadCapabilities = async () => {
  try {
    const res = await getProductionCapabilities();
    capabilities.value = res.data;
  } catch {
    // 能力信息失败不阻塞工作室，请求层已提示
  }
};

const load = async () => {
  stopWatch();
  releasePreview();
  releaseTrend();
  liveTask.value = undefined;
  requestKey = newRequestKey();
  selected.value = undefined;
  versionsRequest++;
  versionRequest++;
  subtitleRequest++;
  subtitleText.value = '';
  versions.value = [];
  versionTotal.value = 0;
  versionQuery.value.pageNum = 1;
  const workId = String(route.query.workId || '');
  if (!workId) {
    work.value = undefined;
    setLoading(false);
    return;
  }
  setLoading(true);
  try {
    await reloadWork(workId);
    await loadVersions();
    if (route.query.versionId) await selectRequestedVersion();
    else selectVersion(versions.value.find(row => row.id === work.value?.currentVersionId) || versions.value[0]);
    if (work.value?.activeTask) {
      void watchTask(work.value.activeTask.id);
    }
  } catch {
    work.value = undefined;
  } finally {
    setLoading(false);
  }
};

onBeforeUnmount(() => {
  subtitleRequest++;
  releaseTrend();
  stopWatch();
  releasePreview();
});
onMounted(() => {
  void loadCapabilities();
  void load();
});
watch(() => route.query.workId, load);
watch(() => route.query.versionId, () => { if (!loading.value) void selectRequestedVersion(); });
</script>

<style lang="scss" scoped>
.heron-work-studio-page {
  max-width: 1560px;
}

.studio-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--app-surface-border);
}

.studio-bar-meta {
  display: flex;
  align-items: center;
  gap: 10px;
}

.revision-badge {
  color: var(--app-text-faint);
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-2xs);
  font-variant-numeric: tabular-nums;
}

.studio-title {
  margin: 16px 0 8px;
  color: var(--app-text-title);
  font-size: var(--app-font-size-xl);
  font-weight: 600;
  line-height: 1.4;
}

/* 三栏：左结构 / 中预览 / 右设置。中间给最多空间，因为它放视频。 */
.studio-grid {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(420px, 1.7fr) minmax(240px, 0.9fr);
  gap: 12px;
  align-items: start;
}

.studio-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

:deep(.col-block) {
  padding: 14px 16px;
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-base);
  background: var(--app-surface-bg);
}

:deep(.block-title) {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0 0 10px;
  color: var(--app-text-title);
  font-size: var(--app-font-size-sm);
  font-weight: 600;
  letter-spacing: 0.02em;
}

:deep(.block-hint) {
  color: var(--app-text-faint);
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-2xs);
  font-weight: 400;
}

:deep(.kv) {
  display: grid;
  grid-template-columns: 64px 1fr;
  gap: 6px 10px;
  margin: 0;
  font-size: var(--app-font-size-xs);

  dt {
    color: var(--app-text-faint);
  }

  dd {
    margin: 0;
    color: var(--app-text-body);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

:deep(.mono) {
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-2xs);
}

.preview-shell {
  margin-top: 4px;
}

.contact-sheet {
  width: 100%;
  border: 1px solid var(--app-surface-border);
  border-radius: 8px;
}

.player {
  width: 100%;
  max-height: 480px;
  background: #000;
  border-radius: 8px;
}

:deep(.muted) {
  margin: 0;
  color: var(--app-text-faint);
  font-size: var(--app-font-size-xs);
  line-height: 1.7;
}

.task-reason {
  margin-top: 4px;
  white-space: pre-wrap;
  word-break: break-all;
}

@media (max-width: 1180px) {
  .studio-grid {
    grid-template-columns: 1fr;
  }
}
</style>
