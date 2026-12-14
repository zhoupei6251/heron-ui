<template>
  <div class="panel-stack">
    <section class="col-block">
      <h3 class="block-title">01 选题资料</h3>
      <dl class="kv">
        <dt>候选</dt>
        <dd class="mono">{{ candidateId }}</dd>
        <dt>音色</dt>
        <dd class="mono">{{ draftForm.voiceKey }}</dd>
      </dl>
    </section>

    <section class="col-block">
      <h3 class="block-title">02 标题与口播稿</h3>
      <el-form ref="draftFormRef" :model="draftForm" :rules="draftRules" label-position="top" size="small">
        <el-form-item label="标题" prop="title">
          <el-input v-model="draftForm.title" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="口播稿" prop="draft">
          <el-input v-model="draftForm.draft" type="textarea" :rows="10" maxlength="16000" show-word-limit />
        </el-form-item>
        <div class="row-actions">
          <el-button
            v-hasPermi="['heron:newsWork:edit']"
            :loading="savingDraft"
            type="primary"
            plain
            size="small"
            @click="submit"
          >
            保存草稿
          </el-button>
          <span class="revision-tip">冲突会被后端拒绝</span>
        </div>
      </el-form>
    </section>
  </div>
</template>

<script setup name="DraftPanel" lang="ts">
import { computed, reactive, ref } from 'vue';

const props = defineProps<{ candidateId: string; voiceKey: string; savingDraft: boolean }>();
const emit = defineEmits<{ save: [] }>();
const title = defineModel<string>('title', { required: true });
const draft = defineModel<string>('draft', { required: true });
const draftForm = reactive({ title, draft, voiceKey: computed(() => props.voiceKey) });
const draftFormRef = ref<ElFormInstance>();
const draftRules: ElFormRules = {
  title: [
    { required: true, message: '标题不能为空', trigger: 'blur' },
    { max: 200, message: '标题不能超过 200 字', trigger: 'blur' }
  ],
  draft: [
    { required: true, message: '口播稿不能为空', trigger: 'blur' },
    { max: 16000, message: '口播稿过长', trigger: 'blur' }
  ],
  voiceKey: [{ required: true, pattern: /^[a-zA-Z0-9_-]{1,80}$/, message: '音色标识不合法', trigger: 'blur' }]
};

const submit = () => {
  draftFormRef.value?.validate(valid => {
    if (valid) emit('save');
  });
};
</script>

<style lang="scss" scoped>
.panel-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.row-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.revision-tip {
  color: var(--app-text-faint);
  font-size: var(--app-font-size-2xs);
}
</style>
