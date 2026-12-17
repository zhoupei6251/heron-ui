<template>
  <section v-if="notes.quality || notes.coverage || groups.length" class="report" aria-label="当前版本审核报告">
    <p v-if="notes.coverage || notes.quality">{{ [notes.coverage, notes.quality].filter(Boolean).join(' · ') }}</p>
    <details v-for="group in groups" :key="group.title" :open="group.items === notes.facts">
      <summary>{{ group.title }}（{{ group.items.length }}）</summary>
      <ul>
        <li v-for="(note, index) in group.items" :key="index">
          <strong>{{ note.label }}</strong> {{ note.text }}
          <template v-if="note.block">
            <button type="button" @click="emit('locate', note.block)">定位{{ blockLabel(note.block) }}</button>
            <button type="button" @click="emit('evidence', note.block)">核对该处证据</button>
          </template>
        </li>
      </ul>
    </details>
  </section>
</template>

<script setup name="ReviewNotes" lang="ts">
import { computed } from 'vue';
import type { ArticleReview, ArticleVersion } from '@/api/heron/article/types';
import { blockLabel, reviewNotes } from './review-notes';

const props = defineProps<{ reviews: ArticleReview[]; version: ArticleVersion }>();
const emit = defineEmits<{ locate: [block: string]; evidence: [block: string] }>();
const notes = computed(() => reviewNotes(props.reviews, props.version));
const groups = computed(() => [
  { title: '事实与来源', items: notes.value.facts },
  { title: '编辑复核问题', items: notes.value.editorialIssues },
  { title: '编辑建议', items: notes.value.suggestions },
  { title: '其他复核记录', items: notes.value.other }
].filter(group => group.items.length));
</script>

<style scoped>
.report { margin-top: 12px; padding: 8px 14px; line-height: 1.8; background: var(--el-fill-color-light); overflow-wrap: anywhere; }
p, ul { margin: 4px 0; }
summary { cursor: pointer; font-weight: 600; }
button { cursor: pointer; background: transparent; border: 0; color: var(--el-color-primary); text-decoration: underline; }
</style>
