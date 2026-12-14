<template>
  <div class="panel-stack">
    <section class="col-block">
      <h3 class="block-title">创作设置</h3>
      <el-form label-position="top" size="small">
        <el-form-item label="音色">
          <el-input :model-value="voiceKey" disabled />
          <p class="form-tip">音色由服务端在认领时锁定。</p>
        </el-form-item>
      </el-form>
    </section>

    <section class="col-block">
      <h3 class="block-title">质量检查</h3>
      <ul class="check-list">
        <li v-for="row in checkRows" :key="row.gate" :class="['check-row', row.passed ? 'is-pass' : 'is-fail']">
          <span class="check-dot" />
          <span class="check-gate">{{ row.gate }}</span>
        </li>
        <li v-if="!checkRows.length" class="muted">未选版本或没有门禁记录。</li>
      </ul>
    </section>

    <section class="col-block">
      <h3 class="block-title">生成</h3>
      <el-button
        v-hasPermi="['heron:newsWork:generate']"
        :loading="generating"
        :disabled="Boolean(activeTaskId)"
        type="primary"
        class="w-full"
        @click="emit('generate')"
      >
        发起生成
      </el-button>
      <p class="form-tip">{{ activeTaskId ? '已有在途任务，等它结束再发起。' : '会排队执行真实渲染。' }}</p>
    </section>
  </div>
</template>

<script setup name="GenerationPanel" lang="ts">
import type { GateRow } from './types';

defineProps<{ voiceKey: string; activeTaskId?: string; checkRows: GateRow[]; generating: boolean }>();
const emit = defineEmits<{ generate: [] }>();
</script>

<style lang="scss" scoped>
.panel-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.form-tip {
  margin: 4px 0 0;
  color: var(--app-text-faint);
  font-size: var(--app-font-size-2xs);
  line-height: 1.6;
}

.check-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--app-font-size-xs);
}

.check-dot {
  width: 6px;
  height: 6px;
  flex-shrink: 0;
  border-radius: 50%;
}

.is-pass .check-dot {
  background: var(--app-success);
}

.is-fail .check-dot {
  background: var(--app-danger);
}

.is-pass .check-gate {
  color: var(--app-text-muted);
}

.is-fail .check-gate {
  color: var(--app-danger);
  font-weight: 600;
}
</style>
