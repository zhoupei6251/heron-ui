<template>
  <figure>
    <img v-if="safeImage && !failed" :src="safeImage" :alt="caption || image?.title || label" decoding="async" @error="failed = true" />
    <figcaption>
      <strong>{{ caption || label }}</strong>
      <span v-if="!safeImage || failed"> · {{ label }}编号 {{ assetId }} · {{ pending ? '正在读取冻结图' : '无可预览的冻结图' }}</span>
      <span v-if="image?.aiGenerated"> · AI 生成</span>
      <span> · 授权记录 {{ image?.rightsStatus || rights || '未知' }}</span>
      <div v-if="image">
        <a v-if="https(image.creatorUrl)" :href="image.creatorUrl" target="_blank" rel="noopener noreferrer">{{ image.attributionText || image.creator || '作者' }}</a>
        <span v-else>{{ image.attributionText || image.creator || '' }}</span>
        <a v-if="https(image.sourcePageUrl)" :href="image.sourcePageUrl" target="_blank" rel="noopener noreferrer">{{ image.provider || '图源' }}</a>
        <span v-else>{{ image.provider }}</span>
        <a v-if="https(image.licenseUrl)" :href="image.licenseUrl" target="_blank" rel="noopener noreferrer">{{ image.license || '许可说明' }}</a>
        <span v-else>{{ image.license }}</span>
      </div>
    </figcaption>
  </figure>
</template>

<script setup name="ArticleFigure" lang="ts">
import { computed, ref, watch } from 'vue';
import type { ArticlePreviewImage } from '@/api/heron/article/types';

const props = defineProps<{
  image?: ArticlePreviewImage;
  assetId: string;
  label: string;
  caption?: string;
  rights?: string;
  pending?: boolean;
}>();
const failed = ref(false);
const https = (url?: string) => !!url && /^https:\/\/\S+$/i.test(url);
const safeImage = computed(() => {
  const url = props.image?.dataUrl;
  return url && /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(url) ? url : '';
});
watch(safeImage, () => { failed.value = false; });
</script>

<style scoped>
figure { margin: 1.25em 0; }
img { display: block; width: 100%; max-height: 70vh; object-fit: contain; margin-bottom: 0.5em; }
figcaption { font-size: 13px; color: var(--el-text-color-regular); }
figcaption div { display: flex; flex-wrap: wrap; column-gap: 0.75rem; }
a { color: var(--el-color-primary); text-decoration: underline; }
</style>
