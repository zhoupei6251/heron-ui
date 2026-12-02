<template>
  <div class="p-2 app-container heron-reference-card-page">
    <el-card shadow="never" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <h1 class="reference-title">参考卡</h1>
            <p>对照来源调和草稿，人工上架后才进入导演的下一次任务。</p>
          </div>
          <div class="toolbar-actions">
            <el-button icon="Refresh" @click="loadList">刷新</el-button>
          </div>
        </div>
      </template>

      <el-form :inline="true" :model="query" class="reference-filters" @submit.prevent="search">
        <el-form-item label="货架状态">
          <el-select v-model="query.status" class="reference-filter" @change="search">
            <el-option label="待调和" value="draft" />
            <el-option label="已上架" value="on-shelf" />
            <el-option label="已下架" value="retired" />
            <el-option label="全部状态" value="" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源">
          <el-input v-model="query.sourceRepo" clearable placeholder="如 trend-learn" maxlength="160" />
        </el-form-item>
        <el-form-item label="卡片标题">
          <el-input v-model="query.keyword" clearable placeholder="输入标题关键词" maxlength="120" />
        </el-form-item>
        <el-form-item>
          <el-button native-type="submit" icon="Search">查询</el-button>
        </el-form-item>
      </el-form>

      <el-alert v-if="listError" :title="listError" type="error" :closable="false" show-icon class="reference-alert" />
      <el-table v-loading="loading" class="data-table" :data="rows" row-key="id">
        <el-table-column label="卡片" prop="title" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <el-button link type="primary" class="card-title-link" @click="openCard(row.id)">{{ row.title }}</el-button>
          </template>
        </el-table-column>
        <el-table-column label="来源" prop="sourceRepo" min-width="170" show-overflow-tooltip />
        <el-table-column label="货架状态" width="110">
          <template #default="{ row }">
            <el-tag
              size="small"
              :type="row.onShelf ? 'success' : row.status === 'retired' ? 'info' : 'warning'"
              effect="light"
            >
              {{ shelfLabel(row as ReferenceCardRow) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最后更新" prop="updateTime" width="165" show-overflow-tooltip />
        <template #empty>
          <el-empty :description="listError ? '暂时无法读取卡片' : '没有符合条件的卡片'" :image-size="64" />
        </template>
      </el-table>
      <pagination
        v-if="total > 0"
        v-model:page="query.pageNum"
        v-model:limit="query.pageSize"
        :total="total"
        @pagination="loadList"
      />
    </el-card>

    <el-drawer
      v-model="dialog.visible"
      :title="detail?.card.title || dialog.title"
      size="min(720px, 100%)"
      :before-close="beforeClose"
    >
      <div v-loading="loadingDetail" class="reference-detail">
        <el-alert v-if="detailError" :title="detailError" type="error" :closable="false" class="reference-alert" />
        <template v-if="detail">
          <section aria-label="参考出处">
            <div class="reference-section-heading">
              <h2>参考出处</h2>
              <el-tag size="small" :type="detail.card.onShelf ? 'success' : 'info'">
                {{ shelfLabel(detail.card) }}
              </el-tag>
            </div>
            <div class="reference-source">
              <span>{{ detail.card.sourceRepo }} · {{ detail.card.sourcePath }}</span>
              <el-link v-if="sourceLink" :href="sourceLink" target="_blank" rel="noopener noreferrer" type="primary">
                打开原出处
              </el-link>
            </div>
            <details class="reference-material">
              <summary>原始材料与拆解证据（只读）</summary>
              <pre>{{ detail.rawBody }}</pre>
            </details>
            <details v-if="detail.adaptedBody" class="reference-material">
              <summary>{{ detail.card.onShelf ? '当前上架正文' : '最近上架正文' }}</summary>
              <pre>{{ detail.adaptedBody }}</pre>
            </details>
          </section>

          <section aria-label="调和草稿">
            <h2>调和草稿</h2>
            <p class="reference-help">先保存，再上架。保存草稿不会替换已经上架的正文。</p>
            <el-form :model="draft" label-position="top" :disabled="!canEdit || saving" @submit.prevent>
              <el-form-item v-for="field in fields" :key="field.key" :label="field.label">
                <el-input
                  v-model="draft[field.key]"
                  type="textarea"
                  :rows="2"
                  :maxlength="field.limit"
                  :placeholder="field.placeholder"
                />
              </el-form-item>
              <div class="reference-timecodes">
                <el-form-item label="片段起点（秒，可选）">
                  <el-input-number v-model="startSeconds" :min="0" :max="86400" :step="0.1" :controls="false" />
                </el-form-item>
                <el-form-item label="片段终点（秒，可选）">
                  <el-input-number v-model="endSeconds" :min="0" :max="86400" :step="0.1" :controls="false" />
                </el-form-item>
              </div>
              <el-form-item label="关联配方（可选）">
                <el-select
                  v-model="draft.relatedCardId"
                  filterable
                  clearable
                  placeholder="从已上架卡片中选择"
                  @visible-change="loadOptions"
                >
                  <el-option v-if="storedOption" :key="storedOption" :label="storedOption" :value="storedOption" />
                  <el-option
                    v-for="item in options"
                    :key="item.id"
                    :label="`${item.title} · ${item.id}`"
                    :value="item.id"
                  />
                </el-select>
              </el-form-item>
            </el-form>
          </section>
        </template>
      </div>
      <template #footer>
        <div v-if="detail" class="reference-footer">
          <span v-if="dirty" class="reference-help">有未保存的改动</span>
          <span v-else-if="!complete" class="reference-help">填齐四项调和说明后可上架</span>
          <div class="reference-actions">
            <el-button
              v-if="detail.card.onShelf"
              v-hasPermi="['heron:referenceCard:curate']"
              :disabled="saving"
              text
              type="danger"
              @click="setShelf('retire')"
            >
              下架
            </el-button>
            <el-button v-hasPermi="['heron:referenceCard:edit']" :disabled="!dirty || saving" @click="saveDraft">
              保存草稿
            </el-button>
            <el-button
              v-hasPermi="['heron:referenceCard:curate']"
              type="primary"
              :disabled="dirty || !complete || saving"
              @click="setShelf('shelf')"
            >
              {{ detail.card.onShelf ? '更新上架正文' : '上架' }}
            </el-button>
          </div>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup name="HeronReferenceCard" lang="ts">
import type {
  ReferenceCardDetail,
  ReferenceCardDraft,
  ReferenceCardOption,
  ReferenceCardQuery,
  ReferenceCardRow
} from '@/api/heron/referenceCard/types';
import {
  changeReferenceCardShelf,
  getReferenceCard,
  listReferenceCardOptions,
  listReferenceCards,
  saveReferenceCardDraft
} from '@/api/heron/referenceCard';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import modal from '@/plugins/modal';
import { checkPermi } from '@/utils/permission';
import { extractErrorMessage } from '@/utils/request';

const fields = [
  { key: 'useCase', label: '适合讲什么', limit: 240, placeholder: '例如：让观众看懂误差如何逐步收敛' },
  { key: 'firstView', label: '观众先看到什么', limit: 1000, placeholder: '先看到的主体、参照或预期' },
  { key: 'keyChange', label: '哪个变化让人看懂', limit: 1000, placeholder: '写清对象发生的变化与它表达的关系' },
  { key: 'pitfalls', label: '什么时候容易用错', limit: 1000, placeholder: '不适用的题材或容易误读的做法' }
] as const;

const query = reactive<ReferenceCardQuery>({ pageNum: 1, pageSize: 10, status: 'draft' });
const { loading, withLoading } = useLoading(true);
const rows = ref<ReferenceCardRow[]>([]);
const total = ref(0);
const listError = ref('');
let listRequest = 0;
const { dialog, openDialog } = useDialogState('参考卡详情');
const detail = ref<ReferenceCardDetail>();
const draft = ref<ReferenceCardDraft>({});
const saved = ref('');
const options = ref<ReferenceCardOption[]>([]);
const detailError = ref('');
const loadingDetail = ref(false);
const saving = ref(false);
let detailRequest = 0;
const canEdit = computed(() => checkPermi(['heron:referenceCard:edit']));
const dirty = computed(() => JSON.stringify(draft.value) !== saved.value);
const complete = computed(() => fields.every(({ key }) => draft.value[key]?.trim()));
const storedOption = computed(() => {
  const id = draft.value.relatedCardId;
  return id && !options.value.some(option => option.id === id) ? id : '';
});
const sourceLink = computed(() => {
  if (!detail.value?.card.sourceUrl) return '';
  try {
    const url = new URL(detail.value.card.sourceUrl);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
});

const seconds = (key: 'startMs' | 'endMs') =>
  computed<number | undefined>({
    get: () => (draft.value[key] == null ? undefined : draft.value[key]! / 1000),
    set: value => {
      draft.value[key] = value == null || !Number.isFinite(value) ? undefined : Math.round(value * 1000);
    }
  });
const startSeconds = seconds('startMs');
const endSeconds = seconds('endMs');

const shelfLabel = (row: ReferenceCardRow) => (row.onShelf ? '已上架' : row.status === 'retired' ? '已下架' : '待调和');

const loadList = () =>
  withLoading(async () => {
    const requestId = ++listRequest;
    listError.value = '';
    try {
      const { data } = await listReferenceCards({
        ...query,
        sourceRepo: query.sourceRepo?.trim(),
        keyword: query.keyword?.trim()
      });
      if (requestId !== listRequest) return;
      rows.value = data.rows;
      total.value = data.total;
    } catch (error) {
      if (requestId !== listRequest) return;
      listError.value = (await extractErrorMessage(error)) || '参考卡列表读取失败，请刷新重试';
      rows.value = [];
      total.value = 0;
    }
  });

const search = () => {
  query.pageNum = 1;
  void loadList();
};

const loadDetail = async (id: string) => {
  const requestId = ++detailRequest;
  loadingDetail.value = true;
  detailError.value = '';
  try {
    const { data } = await getReferenceCard(id);
    if (requestId !== detailRequest) return;
    detail.value = data;
    draft.value = data.draft ? { ...data.draft } : {};
    saved.value = JSON.stringify(draft.value);
  } catch (error) {
    if (requestId !== detailRequest) return;
    detailError.value = (await extractErrorMessage(error)) || '参考卡详情读取失败';
  } finally {
    if (requestId === detailRequest) loadingDetail.value = false;
  }
};

const openCard = (id: string) => {
  detail.value = undefined;
  options.value = [];
  openDialog('参考卡详情');
  void loadDetail(id);
};

const loadOptions = async (visible: boolean) => {
  const card = detail.value?.card;
  if (!visible || !card || options.value.length) return;
  try {
    const { data } = await listReferenceCardOptions();
    if (detail.value?.card.id === card.id) {
      options.value = data.filter(item => item.id !== (card.legacyCardId || `reference-card/${card.id}`));
    }
  } catch (error) {
    detailError.value = (await extractErrorMessage(error)) || '关联配方读取失败，重新打开选择框可重试';
  }
};

const perform = async (operation: (card: ReferenceCardRow) => Promise<unknown>, message: string) => {
  const card = detail.value?.card;
  if (!card || saving.value || loadingDetail.value) return;
  saving.value = true;
  detailError.value = '';
  try {
    await operation(card);
    modal.msgSuccess(message);
    await Promise.all([loadDetail(card.id), loadList()]);
  } catch (error) {
    detailError.value = (await extractErrorMessage(error)) || '操作未完成，请刷新后重试';
  } finally {
    saving.value = false;
  }
};

const saveDraft = () => perform(card => saveReferenceCardDraft(card.id, card.version, draft.value), '草稿已保存');

const setShelf = async (action: 'shelf' | 'retire') => {
  if (action === 'retire' && !(await confirmed('下架后，新的导演任务将不再选到这张卡。保留草稿和历史正文，确定下架？')))
    return;
  await perform(
    card => changeReferenceCardShelf(card.id, card.version, action),
    action === 'shelf' ? '参考卡已上架' : '参考卡已下架'
  );
  options.value = [];
};

async function confirmed(message: string) {
  try {
    await modal.confirm(message);
    return true;
  } catch {
    return false;
  }
}

const beforeClose = async (done: () => void) => {
  if (saving.value || (detail.value && dirty.value && !(await confirmed('草稿还有未保存的修改，确定关闭？')))) return;
  detailRequest++;
  done();
};

onMounted(loadList);
</script>

<style scoped>
.reference-title {
  margin: 0;
  font-size: 20px;
  line-height: 1.4;
  font-weight: 600;
}
.reference-filter {
  width: 132px;
}
.reference-alert {
  margin-bottom: 12px;
}
.card-title-link {
  max-width: 100%;
}
.card-title-link :deep(span) {
  overflow: hidden;
  text-overflow: ellipsis;
}
.reference-detail {
  min-height: 100px;
  display: grid;
  gap: 20px;
}
.reference-detail h2 {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
}
.reference-section-heading,
.reference-source,
.reference-footer,
.reference-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.reference-section-heading h2 {
  margin: 0;
}
.reference-source {
  margin-top: 8px;
  color: var(--el-text-color-regular);
  overflow-wrap: anywhere;
}
.reference-material {
  margin-top: 8px;
  padding: 9px 12px;
  background: var(--el-fill-color-light);
  border-radius: var(--el-border-radius-base);
}
.reference-material summary {
  cursor: pointer;
}
.reference-material pre {
  max-height: 220px;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin: 8px 0 0;
}
.reference-help {
  color: var(--el-text-color-regular);
  margin: 0 0 8px;
}
.reference-footer {
  justify-content: space-between;
}
.reference-actions {
  margin-left: auto;
}
.reference-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}
.reference-timecodes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 0 12px;
}
.reference-timecodes :deep(.el-input-number) {
  width: 100%;
}
</style>
