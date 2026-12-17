<template>
  <article v-if="article" ref="body" class="article-preview">
    <h2 data-block="title" tabindex="-1">{{ article.title }}</h2>
    <ArticleFigure
      v-if="article.cover_asset_id"
      :image="byId.get(String(article.cover_asset_id))" :pending="pending" label="封面"
      :asset-id="article.cover_asset_id" :rights="article.cover_rights_status"
    />
    <template v-for="(paragraph, index) in article.paragraphs" :key="index">
      <p :data-block="`p${index + 1}`" tabindex="-1">{{ paragraph.text }}</p>
      <ArticleFigure
        v-if="paragraph.image?.asset_id" :image="byId.get(String(paragraph.image.asset_id))" :pending="pending"
        :asset-id="paragraph.image.asset_id" :label="`第 ${index + 1} 段配图`"
        :caption="paragraph.image.caption" :rights="paragraph.image.rights_status"
      />
    </template>
    <footer>
      <a v-if="sourceUrl && /^https:\/\/\S+$/i.test(sourceUrl)" :href="sourceUrl" target="_blank" rel="noopener noreferrer">查看来源原文</a>
      <span v-else>来源详见「证据与 Claim」</span>
    </footer>
  </article>
  <p v-else>此版本无法预览，请在「人工修订」中检查稿件结构。</p>
</template>

<script setup name="ArticlePreview" lang="ts">
import { computed, ref } from 'vue';
import type { ArticlePreviewImage } from '@/api/heron/article/types';
import ArticleFigure from './ArticleFigure.vue';
import { parseArticle } from './review-notes';

const props = defineProps<{ snapshot: string; sourceUrl?: string; images?: ArticlePreviewImage[]; pending?: boolean }>();
const byId = computed(() => new Map(props.images?.map(image => [String(image.assetId), image])));
const body = ref<HTMLElement>();
const focusBlock = (id: string) => {
  if (!/^(title|p[1-9]\d*)$/.test(id)) return false;
  const block = body.value?.querySelector<HTMLElement>(`[data-block="${id}"]`);
  if (!block) return false;
  block.focus({ preventScroll: true });
  block.scrollIntoView({ block: 'center' });
  return true;
};
defineExpose({ focusBlock });
const article = computed(() => parseArticle(props.snapshot));
</script>

<style scoped>
.article-preview { max-width: 42rem; margin: 20px auto; overflow-wrap: anywhere; font-size: 16px; line-height: 1.9; }
h2 { line-height: 1.4; }
[data-block]:focus { outline: 2px solid var(--el-color-primary); outline-offset: 5px; background: var(--el-color-primary-light-9); }
footer { border-top: 1px solid var(--el-border-color); padding-top: 12px; }
a { color: var(--el-color-primary); text-decoration: underline; }
</style>
