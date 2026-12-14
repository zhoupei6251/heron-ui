<template>
  <div class="p-2 app-container heron-asset-library-page">
    <el-card shadow="hover" class="search-panel">
      <template #header>
        <div class="panel-heading"><h3>筛选条件</h3></div>
      </template>
      <el-form :model="queryParams" :inline="true" class="query-form">
        <el-form-item label="类型">
          <el-select v-model="queryParams.assetType" placeholder="全部类型" clearable class="w-[150px]">
            <el-option v-for="(label, value) in assetTypeText" :key="value" :label="label" :value="value" />
          </el-select>
        </el-form-item>
        <el-form-item label="名称">
          <el-input v-model="queryParams.name" placeholder="资产名称" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable class="w-[130px]">
            <el-option label="启用" value="active" />
            <el-option label="归档" value="archived" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <h3>视觉资产</h3>
            <p>角色、场景、道具、风格、BGM、配音；版本不可变，Run 只引用具体版本。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['heron:asset:add']" type="primary" plain icon="Plus" @click="openCreate">新建资产</el-button>
            <el-button icon="Refresh" circle @click="getList" />
          </div>
        </div>
      </template>

      <el-table v-loading="loading" border class="data-table" :data="assets">
        <el-table-column label="类型" width="100" align="center">
          <template #default="{ row }">{{ assetTypeText[row.assetType] || row.assetType }}</template>
        </el-table-column>
        <el-table-column label="编码" prop="code" width="160" show-overflow-tooltip />
        <el-table-column label="名称" prop="name" min-width="180" show-overflow-tooltip />
        <el-table-column label="标签" prop="tags" min-width="150" show-overflow-tooltip />
        <el-table-column label="当前版本" width="110" align="center">
          <template #default="{ row }">
            <span v-if="row.currentVersionId" class="mono">{{ row.currentVersionId }}</span>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '启用' : '归档' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170" align="center">
          <template #default="{ row }">{{ timeText(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center">
          <template #default="{ row }">
            <el-button link type="primary" icon="View" @click="openDetail(row as Asset)">详情</el-button>
            <el-button v-hasPermi="['heron:asset:edit']" link type="primary" icon="Edit" @click="openEdit(row as Asset)">编辑</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="600px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="类型" prop="assetType">
          <el-select v-model="form.assetType" class="w-full">
            <el-option v-for="(label, value) in assetTypeText" :key="value" :label="label" :value="value" />
          </el-select>
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="form.code" placeholder="同类型内唯一，如 heroine-01" maxlength="64" />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="展示名称" maxlength="100" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="2" maxlength="1000" />
        </el-form-item>
        <el-form-item label="标签" prop="tags">
          <el-input v-model="form.tags" placeholder="逗号分隔" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button :loading="buttonLoading" type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="dialog.visible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" title="资产详情与版本" width="820px" append-to-body>
      <template v-if="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="类型">{{ assetTypeText[detail.assetType] || detail.assetType }}</el-descriptions-item>
          <el-descriptions-item label="编码">{{ detail.code }}</el-descriptions-item>
          <el-descriptions-item label="名称">{{ detail.name }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ detail.status }}</el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">{{ detail.description || '-' }}</el-descriptions-item>
        </el-descriptions>
        <h4 class="section-title">版本历史</h4>
        <el-table border :data="detail.versions || []" class="data-table">
          <el-table-column label="版本" width="80" align="center">
            <template #default="{ row }">v{{ row.versionNo }}</template>
          </el-table-column>
          <el-table-column label="授权" width="120" align="center" prop="license" />
          <el-table-column label="兼容性" min-width="160" prop="compatibility" show-overflow-tooltip />
          <el-table-column label="Prompt" min-width="200" prop="prompt" show-overflow-tooltip />
          <el-table-column label="创建时间" width="170" align="center">
            <template #default="{ row }">{{ timeText(row.createTime) }}</template>
          </el-table-column>
        </el-table>
        <el-form class="mt-4" label-width="100px">
          <h4 class="section-title">新增版本</h4>
          <el-form-item label="Prompt">
            <el-input v-model="versionForm.prompt" type="textarea" :rows="2" maxlength="4000" />
          </el-form-item>
          <el-form-item label="生成参数">
            <el-input v-model="versionForm.generationConfig" type="textarea" :rows="2" placeholder="JSON，可空" maxlength="8000" />
          </el-form-item>
          <el-form-item label="授权">
            <el-input v-model="versionForm.license" placeholder="OWNED / CC0 / CC_BY" maxlength="64" />
          </el-form-item>
          <el-form-item label="来源">
            <el-input v-model="versionForm.source" maxlength="512" />
          </el-form-item>
          <el-form-item label="兼容性">
            <el-input v-model="versionForm.compatibility" placeholder="适用画幅/镜头/动作范围" maxlength="255" />
          </el-form-item>
          <el-form-item>
            <el-button v-hasPermi="['heron:asset:edit']" :loading="versionLoading" type="primary" @click="submitVersion">
              新增版本
            </el-button>
          </el-form-item>
        </el-form>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronAssetLibrary" lang="ts">
import type { Asset, AssetForm, AssetQuery, AssetVersionForm } from '@/api/heron/assetLibrary/types';
import { addAsset, addAssetVersion, getAsset, listAsset, updateAsset } from '@/api/heron/assetLibrary';
import modal from '@/plugins/modal';
import { utcText } from '../../shared/heron-time';
import { assetTypeText } from '../../video/project/status';

const timeText = utcText;
const loading = ref(false);
const buttonLoading = ref(false);
const versionLoading = ref(false);
const assets = ref<Asset[]>([]);
const total = ref(0);
const detail = ref<Asset>();
const detailVisible = ref(false);
const formRef = ref<ElFormInstance>();
const queryParams = reactive<AssetQuery>({
  pageNum: 1,
  pageSize: 10,
  assetType: '',
  name: '',
  status: ''
});
const dialog = reactive({ visible: false, title: '' });
const form = reactive<AssetForm>({
  assetType: 'CHARACTER',
  code: '',
  name: '',
  description: '',
  tags: ''
});
const versionForm = reactive<AssetVersionForm>({
  assetId: '',
  prompt: '',
  generationConfig: '',
  license: '',
  source: '',
  compatibility: ''
});
const rules = {
  assetType: [{ required: true, message: '资产类型不能为空', trigger: 'change' }],
  code: [{ required: true, message: '资产编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '资产名称不能为空', trigger: 'blur' }]
};

const getList = async () => {
  loading.value = true;
  try {
    const res = await listAsset(queryParams);
    assets.value = res.data?.rows || [];
    total.value = res.data?.total || 0;
  } finally {
    loading.value = false;
  }
};

const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

const resetQuery = () => {
  queryParams.assetType = '';
  queryParams.name = '';
  queryParams.status = '';
  handleQuery();
};

const resetForm = () => {
  Object.assign(form, {
    id: undefined,
    assetType: 'CHARACTER',
    code: '',
    name: '',
    description: '',
    tags: ''
  });
  formRef.value?.clearValidate();
};

const openCreate = () => {
  resetForm();
  dialog.title = '新建资产';
  dialog.visible = true;
};

const openEdit = (row: Asset) => {
  Object.assign(form, {
    id: row.id,
    assetType: row.assetType,
    code: row.code,
    name: row.name,
    description: row.description,
    tags: row.tags
  });
  dialog.title = '编辑资产';
  dialog.visible = true;
};

const submitForm = () => {
  formRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    buttonLoading.value = true;
    try {
      if (form.id) {
        await updateAsset(form);
      } else {
        await addAsset(form);
      }
      modal.msgSuccess('保存成功');
      dialog.visible = false;
      await getList();
    } finally {
      buttonLoading.value = false;
    }
  });
};

const openDetail = async (row: Asset) => {
  const res = await getAsset(row.id);
  detail.value = res.data;
  Object.assign(versionForm, {
    assetId: row.id,
    prompt: '',
    generationConfig: '',
    manifestJson: '',
    previewArtifactId: undefined,
    license: '',
    source: '',
    compatibility: '',
    contentHash: ''
  });
  detailVisible.value = true;
};

const submitVersion = async () => {
  versionLoading.value = true;
  try {
    const res = await addAssetVersion({ ...versionForm, assetId: detail.value?.id || versionForm.assetId });
    detail.value = res.data;
    modal.msgSuccess('已新增版本');
    await getList();
  } finally {
    versionLoading.value = false;
  }
};

onMounted(getList);
</script>

<style scoped>
.section-title {
  margin: 16px 0 8px;
  font-size: 14px;
}

.mono {
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-xs);
}
</style>
