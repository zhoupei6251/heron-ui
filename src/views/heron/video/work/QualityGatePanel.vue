<template>
  <section class="col-block">
    <h3 class="block-title">05 生成门禁</h3>
    <el-table v-if="selected" :data="checkRows" size="small" border>
      <el-table-column label="门禁" prop="gate" width="140" />
      <el-table-column label="结果" width="86" align="center">
        <template #default="{ row }">
          <el-tag :type="row.passed ? 'success' : 'danger'" size="small">{{ row.passed ? '通过' : '未通过' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="实测值" prop="measuredText" min-width="220" show-overflow-tooltip />
      <el-table-column label="说明与定位" prop="detail" min-width="240" show-overflow-tooltip />
    </el-table>
    <p v-else class="muted">未选版本。</p>
    <p v-if="selected?.checks && !checkRows.length" class="muted">门禁记录无法解析。</p>
  </section>
</template>

<script setup name="QualityGatePanel" lang="ts">
import type { NewsVideoVersion } from '@/api/heron/newsWork/types';
import type { GateRow } from './types';

defineProps<{ selected?: NewsVideoVersion; checkRows: GateRow[] }>();
</script>
