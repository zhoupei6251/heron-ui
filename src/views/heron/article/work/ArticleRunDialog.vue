<template>
  <el-dialog v-model="visible" title="启动图文生产" width="min(92vw, 680px)" append-to-body :close-on-click-modal="false" :show-close="!submitting" :close-on-press-escape="!submitting" @open="reset">
    <el-form :model="form" label-width="100px" :disabled="submitting" @submit.prevent>
      <template v-if="decision">
        <el-form-item label="冻结决策">{{ decision.accountId }} · {{ decision.angle || decision.id }}</el-form-item>
        <el-form-item v-if="decision.readerPromise" label="读者收获">{{ decision.readerPromise }}</el-form-item>
        <el-form-item label="证据来源">{{ decision.sourceType || '由后端按快照读取' }} · 沿用快照中的来源与主题</el-form-item>
        <el-form-item v-if="isNews" label="正文选择器">
          <el-input v-model.trim="form.selector" maxlength="300" placeholder="可选，留空使用来源配置" />
        </el-form-item>
      </template>
      <template v-else>
        <el-form-item label="选题" required><el-input v-model.trim="form.title" maxlength="300" /></el-form-item>
        <el-form-item label="证据来源">
          <el-select v-model="form.sourceType" @change="resetEvidence">
            <el-option value="news" label="新闻正文" />
            <el-option value="dataset" label="数据集" />
            <el-option value="trend" label="趋势快照" />
            <el-option value="knowledge_pack" label="知识包" />
          </el-select>
        </el-form-item>
        <template v-if="isNews">
          <el-form-item label="来源链接" required>
            <el-input v-model.trim="form.url" placeholder="https://…" maxlength="2000" />
          </el-form-item>
          <el-form-item label="正文选择器" required>
            <el-input v-model.trim="form.selector" placeholder="正文区域的 CSS 选择器，例如 article" maxlength="300" />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item :label="isKnowledge ? '知识包 ID' : '数据集 ID'" required>
            <el-input v-model.trim="form.evidenceKey" placeholder="输入现有证据的编号" maxlength="128" />
          </el-form-item>
          <template v-if="isKnowledge">
            <el-form-item label="条目 ID" required>
              <el-input v-model="entryText" placeholder="输入选定条目，用逗号或空格分隔" />
            </el-form-item>
            <el-form-item label="知识包版本"><el-input v-model.trim="form.evidenceVersion" maxlength="128" placeholder="可选，固定本次取证的版本" /></el-form-item>
          </template>
        </template>
        <el-form-item label="创作角度">
          <el-input v-model.trim="form.intent" type="textarea" :rows="2" maxlength="500" placeholder="希望为哪些读者讲清什么问题？留空交给策划" />
        </el-form-item>
      </template>
      <el-form-item label="题材策略">
        <el-select v-model="form.topic" :loading="loadingTopics">
          <el-option value="" label="自动判断（按选题关键词与证据类型，并记录置信度）" />
          <el-option v-for="item in topicStrategies" :key="item.id" :value="item.id" :label="item.label" />
        </el-select>
        <p class="hint">{{ selectedStrategy?.editorialGoal || '由服务端按选题、创作角度和证据类型自动选择题材，人工指定优先并冻结进本次 Run。' }}</p>
        <dl v-if="selectedStrategy" class="plan">
          <dt>读者</dt><dd>{{ selectedStrategy.reader }}</dd>
          <dt>角度</dt><dd>{{ selectedStrategy.angle }}</dd>
          <dt>行文</dt><dd>{{ selectedStrategy.narrative }}</dd>
          <dt>证据</dt><dd>{{ selectedStrategy.evidence }}</dd>
          <dt>配图</dt><dd>{{ selectedStrategy.images }}</dd>
          <dt>适用格式</dt><dd>{{ selectedStrategy.applicableFormats.map(id => labels[id] || id).join('、') || '按证据选择' }}</dd>
          <dt>避坑</dt><dd>{{ selectedStrategy.forbidden.join('、') }}</dd>
        </dl>
      </el-form-item>
      <el-form-item label="文章格式">
        <el-select v-model="form.formatProfile" clearable placeholder="根据选题和证据自动判断" :loading="loadingFormats">
          <el-option v-for="profile in formats" :key="profile.id" :value="profile.id" :label="labels[profile.id] || profile.id" />
        </el-select>
        <p class="hint">{{ narrative || '研究阶段先核对来源，再按题材策划、写作与审稿。任务入队后可查看进度。' }}</p>
      </el-form-item>
      <details ref="advanced">
        <summary>{{ decision ? '补充研究来源（可选）' : '高级选项与补充来源' }}</summary>
        <template v-if="!decision">
        <el-form-item label="来源 ID">
          <el-input v-model.trim="form.sourceId" maxlength="19" placeholder="可选，数字 ID" />
        </el-form-item>
        <el-form-item label="账号">
          <el-input v-model.trim="form.accountId" maxlength="64" placeholder="可空，沿用项目账号" />
        </el-form-item>
        <el-form-item label="图源链">
          <el-input v-model.trim="form.provider" maxlength="64" placeholder="可选，默认使用服务端图源配置" />
        </el-form-item>
        </template>
        <el-form-item label="补充来源">
          <div class="supplements">
            <div v-for="(item, index) in supplements" :key="index" class="supplement-row">
              <div class="supplement-fields">
                <el-input v-model.trim="item.url" class="supplement-url" maxlength="2000" placeholder="补充来源 HTTPS 链接" />
                <el-input v-model.trim="item.selector" maxlength="300" placeholder="正文选择器" />
                <el-input v-model.trim="item.publisher" maxlength="128" placeholder="发布方（可选）" />
              </div>
              <el-button link type="danger" @click="supplements.splice(index, 1)">移除</el-button>
            </div>
            <el-button v-if="supplements.length < 2" link type="primary" @click="supplements.push({})">添加补充来源</el-button>
          </div>
        </el-form-item>
      </details>
    </el-form>
    <template #footer>
      <el-button :disabled="submitting" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">开始生产</el-button>
    </template>
  </el-dialog>
</template>

<script setup name="ArticleRunDialog" lang="ts">
import { createArticleProductionRun, listArticleFormats, listArticleTopicStrategies } from '@/api/heron/article';
import type { ArticleFormatProfile, ArticleProject, ArticleProductionInput, ArticleSupplementarySource, ArticleTopicStrategy } from '@/api/heron/article/types';
import { launchArticleFromDecision } from '@/api/heron/topic';
import type { TopicDecision } from '@/api/heron/topic/types';
import modal from '@/plugins/modal';

const visible = defineModel<boolean>({ required: true });
const props = defineProps<{ project?: ArticleProject | null; intent?: string; decision?: TopicDecision }>();
const emit = defineEmits<{ launched: [projectId: string, runId: string | null] }>();
const form = ref<ArticleProductionInput>({ sourceType: 'news', topic: '' });
const supplements = ref<ArticleSupplementarySource[]>([]);
const entryText = ref('');
const advanced = ref<HTMLDetailsElement>();
const submitting = ref(false);
const loadingFormats = ref(false);
const formats = ref<ArticleFormatProfile[]>([]);
const loadingTopics = ref(false);
const topicStrategies = ref<ArticleTopicStrategy[]>([]);
const selectedStrategy = computed(() => topicStrategies.value.find(item => item.id === form.value.topic));
const labels: Record<string, string> = {
  standard: '热点解读', 'breaking-news': '突发新闻', 'data-story': '数据故事', 'industry-analysis': '行业分析',
  'practical-guide': '实用指南', 'deep-explainer': '深度解释', opinion: '观点评论', knowledge: '知识科普'
};
const narrative = computed(() => formats.value.find(item => item.id === form.value.formatProfile)?.narrative);
const isNews = computed(() => props.decision
  ? ['HOT', 'RSS', 'NEWS', 'NEWS_EXPLAINER'].includes(props.decision.sourceType?.toUpperCase() || 'NEWS')
  : form.value.sourceType === 'news');
const isKnowledge = computed(() => form.value.sourceType === 'knowledge_pack');

const resetEvidence = () => {
  const { title, intent, formatProfile, topic, sourceType, provider, accountId } = form.value;
  form.value = { title, intent, formatProfile, topic, sourceType, provider, accountId };
  supplements.value = [];
  entryText.value = '';
};

const loadFormats = async () => {
  if (!formats.value.length && !loadingFormats.value) {
    loadingFormats.value = true;
    try {
      formats.value = (await listArticleFormats()).data || [];
    } finally {
      loadingFormats.value = false;
    }
  }
};

const loadStrategies = async () => {
  if (!topicStrategies.value.length && !loadingTopics.value) {
    loadingTopics.value = true;
    try {
      topicStrategies.value = (await listArticleTopicStrategies()).data || [];
    } finally {
      loadingTopics.value = false;
    }
  }
};

const reset = async () => {
  form.value = { title: props.project?.title, intent: props.intent, sourceType: 'news', topic: '' };
  supplements.value = [];
  entryText.value = '';
  if (advanced.value) advanced.value.open = false;
  await Promise.allSettled([loadFormats(), loadStrategies()]);
};

const submit = async () => {
  if (submitting.value) return;
  const input: ArticleProductionInput = { ...form.value };
  if (!props.decision) {
    if (!props.project || !input.title) return modal.msgWarning('请填写选题');
    if (isNews.value && (!/^https:\/\/\S+$/.test(input.url || '') || !input.selector)) {
      return modal.msgWarning('新闻需要 HTTPS 链接和正文选择器');
    }
    if (!isNews.value && !input.evidenceKey) return modal.msgWarning('请填写证据编号');
    if (input.sourceId && !/^\d{1,19}$/.test(input.sourceId)) return modal.msgWarning('来源 ID 需为数字');
    if (isKnowledge.value) {
      input.entryIds = [...new Set(entryText.value.split(/[,，\s]+/).filter(Boolean))];
      if (!input.entryIds.length) return modal.msgWarning('至少选择一个知识包条目');
      if (input.entryIds.length > 50 || input.entryIds.some(id => id.length > 128)) return modal.msgWarning('最多选择 50 个条目，每个 ID 不超过 128 字符');
    }
    if (!input.provider) delete input.provider;
    if (!input.accountId) delete input.accountId;
    if (!input.sourceId) delete input.sourceId;
    if (!input.topic) delete input.topic;
  }
  const supplementary: ArticleSupplementarySource[] = [];
  for (const item of supplements.value) {
    const url = item.url?.trim() || '';
    const selector = item.selector?.trim() || '';
    const publisher = item.publisher?.trim() || '';
    if (!url && !selector && !publisher) continue;
    if (!/^https:\/\/\S+$/.test(url) || !selector) return modal.msgWarning('补充来源需要 HTTPS 链接和正文选择器');
    if (url === input.url || supplementary.some(source => source.url === url)) return modal.msgWarning('补充来源不能与其他来源重复');
    supplementary.push(publisher ? { url, selector, publisher } : { url, selector });
  }
  if (supplementary.length > 2) return modal.msgWarning('补充来源最多 2 个');
  if (supplementary.length) input.supplementarySources = supplementary;
  submitting.value = true;
  try {
    // 雷达启动只带决策编号与可选编辑参数，不允许用表单内容覆盖冻结来源。
    const { data } = props.decision
      ? await launchArticleFromDecision(props.decision.id, {
        formatProfile: input.formatProfile, topic: input.topic, selector: input.selector,
        supplementarySources: input.supplementarySources
      })
      : await createArticleProductionRun(props.project!.id, input);
    if (!data?.projectId) return modal.msgWarning('未返回生产回执，请先核对运行历史');
    visible.value = false;
    modal.msgSuccess('reused' in data && data.reused ? '已找到该决策的原项目' : '图文生产任务已入队');
    emit('launched', data.projectId, data.runId);
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped>
.hint { margin: 6px 0 0; color: var(--el-text-color-regular); line-height: 1.6; }
summary { cursor: pointer; margin: 0 0 14px; }
.plan { width: 100%; display: grid; grid-template-columns: 5em 1fr; gap: 6px 8px; line-height: 1.6; margin: 10px 0 0; }
.plan dt { color: var(--el-text-color-secondary); }
.plan dd { margin: 0; overflow-wrap: anywhere; }
.supplements { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.supplement-row { display: flex; align-items: flex-start; gap: 8px; }
.supplement-fields { display: grid; flex: 1; grid-template-columns: 1fr 1fr; gap: 6px; }
.supplement-url { grid-column: 1 / -1; }
@media (max-width: 540px) {
  .supplement-fields { grid-template-columns: minmax(0, 1fr); }
}
</style>
