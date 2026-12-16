<template>
  <article v-if="article" class="article-preview">
    <h2>{{ article.title }}</h2>
    <p class="caption">封面编号 {{ article.cover_asset_id || '未记录' }} · 授权记录 {{ article.cover_rights_status || '未知' }}</p>
    <template v-for="(paragraph, index) in article.paragraphs" :key="index">
      <p>{{ paragraph.text }}</p>
      <p v-if="paragraph.image" class="caption">
        图 {{ paragraph.image.asset_id }} · {{ paragraph.image.caption }} · 授权记录 {{ paragraph.image.rights_status || '未知' }}
      </p>
    </template>
    <footer>
      <a v-if="sourceUrl && /^https:\/\/\S+$/i.test(sourceUrl)" :href="sourceUrl" target="_blank" rel="noopener noreferrer">查看来源原文</a>
      <span v-else>来源详见「证据与 Claim」</span>
      <p class="caption">此处仅显示版本中的文字和图片说明。请在冻结包中核对原图与许可。</p>
    </footer>
  </article>
  <p v-else>此版本无法预览，请在「人工修订」中检查稿件结构。</p>
</template>

<script setup name="ArticlePreview" lang="ts">
import { computed } from 'vue';
import type { ArticleSnapshot } from '@/api/heron/article/types';

const props = defineProps<{ snapshot: string; sourceUrl?: string }>();
const article = computed(() => {
  try {
    const value: ArticleSnapshot = JSON.parse(props.snapshot);
    if (typeof value?.title !== 'string' || !Array.isArray(value.paragraphs) || !value.paragraphs.length) return null;
    return value.paragraphs.every(p => typeof p?.text === 'string') ? value : null;
  } catch {
    // 旧稿或人工修订可能无法解析，保留工作台的原文修订入口。
    return null;
  }
});
</script>

<style scoped>
.article-preview { max-width: 42rem; margin: 20px auto; overflow-wrap: anywhere; font-size: 16px; line-height: 1.9; }
h2 { line-height: 1.4; }
.caption { color: var(--el-text-color-regular); font-size: 13px; }
footer { border-top: 1px solid var(--el-border-color); padding-top: 12px; }
a { color: var(--el-color-primary); text-decoration: underline; }
</style>
