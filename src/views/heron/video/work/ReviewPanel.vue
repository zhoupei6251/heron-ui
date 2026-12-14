<template>
  <section v-if="selected?.taskStatus === 'succeeded'" class="col-block">
    <h3 class="block-title">06 人工审片</h3>
    <template v-if="selected.reviewStatus === 'pending'">
      <el-form ref="reviewFormRef" :model="reviewForm" :rules="reviewRules" label-width="88px" size="small">
        <el-form-item label="决议" prop="decision">
          <el-radio-group v-model="reviewForm.decision">
            <el-radio value="approved">通过</el-radio>
            <el-radio value="rejected">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="reviewForm.decision === 'rejected'" label="驳回理由" prop="reason">
          <el-input v-model="reviewForm.reason" type="textarea" :rows="3" maxlength="1000" show-word-limit
            placeholder="注明段落时间，并说明事实、口播或画面的具体问题" />
        </el-form-item>
        <el-form-item label="指纹">
          <el-checkbox v-model="fingerprintsConfirmed">
            我已核对九宫格与视频指纹（{{ shortSha(contactSha) }} / {{ shortSha(videoSha) }}）
          </el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button
            v-hasPermi="['heron:newsWork:review']"
            :loading="reviewing"
            :disabled="!fingerprintsConfirmed || !contactSha || !videoSha || (reviewForm.decision === 'approved' && selected.creative?.mediaPublishEligible === false)"
            type="primary"
            @click="submit"
          >
            {{ reviewForm.decision === 'approved' ? '确认并发布' : '提交驳回' }}
          </el-button>
          <span v-if="reviewForm.decision === 'approved'" class="review-hint">
            {{ selected.creative?.mediaPublishEligible === false ? '仅供试听：配乐或音效缺少可发布授权记录' : '通过后提交发布，平台结果仍需核对' }}
          </span>
        </el-form-item>
      </el-form>
    </template>
    <el-descriptions v-else :column="1" border size="small">
      <el-descriptions-item label="审片结论">
        {{ reviewText[selected.reviewStatus] || selected.reviewStatus }}
      </el-descriptions-item>
      <el-descriptions-item label="审片时间">{{ timeText(selected.reviewAt) }}</el-descriptions-item>
      <el-descriptions-item label="理由">{{ selected.reviewReason || '-' }}</el-descriptions-item>
    </el-descriptions>
  </section>
  <el-alert
    v-else-if="selected?.reviewStatus === 'pending'"
    class="mb-2"
    type="error"
    :closable="false"
    show-icon
    :title="`这一版没有可审的成片（${productionStatusText[selected.taskStatus || ''] || selected.taskStatus || '-'}${selected.taskErrorCode ? '，' + selected.taskErrorCode : ''}）`"
    :description="selected.taskErrorReason || '失败原因未记录，可到生产任务页查该任务的阶段与用量。'"
  />
</template>

<script setup name="ReviewPanel" lang="ts">
import { reactive, ref } from 'vue';
import type { NewsReviewForm, NewsVideoVersion } from '@/api/heron/newsWork/types';
import { utcText as timeText } from '../../shared/heron-time';
import { productionStatusText } from '../production/task-state';
import { reviewText } from './review-state';

defineProps<{ selected?: NewsVideoVersion; reviewing: boolean; contactSha: string; videoSha: string }>();
const emit = defineEmits<{ review: [] }>();
const decision = defineModel<NewsReviewForm['decision']>('decision', { required: true });
const reason = defineModel<string>('reason');
const fingerprintsConfirmed = defineModel<boolean>('fingerprintsConfirmed', { required: true });
const reviewForm = reactive({ decision, reason });
const reviewFormRef = ref<ElFormInstance>();
const reviewRules: ElFormRules = {
  decision: [{ required: true, message: '请选择决议', trigger: 'change' }],
  reason: [{ required: true, message: '驳回必须写明理由', trigger: 'blur' }]
};
const shortSha = (value?: string) => (value ? value.slice(0, 12) + '…' : '缺产物');

const submit = () => {
  reviewFormRef.value?.validate(valid => {
    if (valid) emit('review');
  });
};
</script>

<style lang="scss" scoped>
.review-hint {
  margin-left: 12px;
  color: var(--app-text-muted);
  font-size: var(--app-font-size-xs);
}
</style>
