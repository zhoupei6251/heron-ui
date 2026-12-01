<template>
  <section aria-label="创意工作台" class="creative-version">
    <el-tabs>
      <el-tab-pane label="创作概要" lazy>
        <p class="hook">{{ creative.hook }}</p>
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="叙事策略">{{ creative.narrativeStrategy }}</el-descriptions-item>
          <el-descriptions-item label="揭示">{{ creative.revelation }}</el-descriptions-item>
          <el-descriptions-item label="结尾">{{ creative.endingIdea }}</el-descriptions-item>
          <el-descriptions-item label="规格">
            9:16 · 30 FPS · {{ data.plan.storyboard.body.videoSpec?.audioMode === 'VOICE' ? '有旁白' : '无旁白' }} · {{ timelineTime(music.durationMs) }}
          </el-descriptions-item>
          <el-descriptions-item label="发布素材">
            {{ data.mediaPublishEligible ? '素材授权已登记，仍需通过发布门禁' : '仅供试听，未达到素材授权条件' }}
          </el-descriptions-item>
        </el-descriptions>
      </el-tab-pane>
      <el-tab-pane label="分镜时间轴" lazy>
        <p>{{ music.musicAssetId }} · {{ Math.round(music.bpm) }} BPM · {{ data.plan.storyboard.body.shots.length }} 镜</p>
        <ol class="shot-list">
          <li v-for="shot in data.plan.storyboard.body.shots" :key="shot.shotId" class="shot" :class="{ current: currentShot === shot.shotId }">
            <div class="shot-head">
              <el-button size="small" :disabled="!canSeek" :aria-label="`定位镜头 ${shot.shotId}`" @click="emit('seek', shot.startMs)">
                {{ timelineTime(shot.startMs) }} – {{ timelineTime(shot.endMs) }}
              </el-button>
              <span>{{ shot.shotId }} · {{ shot.narrativePurpose }}</span>
            </div>
            <p>{{ shot.caption }}</p>
            <details>
              <summary>动作、拍点与证据</summary>
              <ul>
                <li v-for="(action, index) in shot.actions" :key="index">
                  {{ timelineTime(action.timeMs) }} · {{ action.description }}<span v-if="action.beatAnchorRef">（拍点 {{ action.beatAnchorRef }}）</span>
                </li>
              </ul>
              <p>事实 {{ shot.evidenceRefs.join('、') }} · 转场 {{ transitionText[shot.transitionOut] || shot.transitionOut }}</p>
              <p v-if="shot.world || sceneByShot[shot.shotId]?.implementationType">
                {{ worldById[shot.world || ''] || shot.world }}
                <template v-if="sceneByShot[shot.shotId]?.implementationType">
                  · {{ sceneByShot[shot.shotId].implementationType === 'SCENE_SPEC' ? '声明式场景' : '导演镜头' }}
                </template>
              </p>
              <p v-if="shot.soundCues.length">音效 {{ shot.soundCues.map(cue => cue.assetRef).join('、') }}</p>
            </details>
          </li>
        </ol>
      </el-tab-pane>
      <el-tab-pane label="视觉与技法" lazy>
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="视觉方向">{{ visual.artDirection }}</el-descriptions-item>
          <el-descriptions-item label="贯穿母题">{{ visual.visualMotifs.join('、') }}</el-descriptions-item>
          <el-descriptions-item label="色板">{{ visual.palette }}</el-descriptions-item>
          <el-descriptions-item label="运镜与运动">{{ visual.camera }} · {{ visual.motion }}</el-descriptions-item>
          <el-descriptions-item label="连续性">{{ visual.continuityRules }}</el-descriptions-item>
          <el-descriptions-item label="参考技法">{{ recipes.join('、') || '该版本未引用预置技法' }}</el-descriptions-item>
        </el-descriptions>
        <ul v-if="visual.worlds?.length" class="shot-list">
          <li v-for="world in visual.worlds" :key="world.id" class="shot">
            <strong>{{ world.name }}</strong>
            <p>{{ world.palette }}</p>
            <p>{{ world.lighting }} · {{ world.material }} · {{ world.mood }}</p>
          </li>
        </ul>
      </el-tab-pane>
      <el-tab-pane label="审片与返工" lazy>
        <ol class="shot-list">
          <li v-for="(review, index) in reviewRows" :key="`${review.id}-${index}`" class="shot">
            {{ reviewLabel[review.body.qualityType] || `镜头 ${review.body.targetId}` }} · {{ reviewText[review.body.verdict] }}
            <span v-if="review.body.score != null"> · {{ review.body.score }} 分</span>
            <p v-if="review.body.dimensions && review.body.qualityType === 'full-film'">
              <span v-for="(score, dimension) in review.body.dimensions" :key="dimension" class="review-dimension">
                {{ dimensionText[dimension] }} {{ score }}
              </span>
            </p>
            <p v-if="review.body.repairTargets?.length">返工镜头 {{ review.body.repairTargets.join('、') }}</p>
            <ul v-if="review.body.findings.length">
              <li v-for="(finding, findingIndex) in review.body.findings" :key="findingIndex">{{ finding.description }}</li>
            </ul>
            <details v-if="review.body.samples?.length">
              <summary>取样位置（{{ review.body.samples.length }}）</summary>
              <div class="sample-buttons">
                <el-button v-for="frame in review.body.samples" :key="frame.atMs" size="small" :disabled="!canSeek"
                  @click="emit('seek', frame.atMs)">{{ frame.shotId }} · {{ timelineTime(frame.atMs) }}</el-button>
              </div>
            </details>
          </li>
        </ol>
      </el-tab-pane>
    </el-tabs>
  </section>
</template>

<script setup name="CreativeVersionPanel" lang="ts">
import { computed } from 'vue';
import type { CreativeVersion } from '@/api/heron/newsWork/types';
import { timelineTime } from './review-timeline';

const props = defineProps<{ data: CreativeVersion; canSeek: boolean; playheadMs: number }>();
const emit = defineEmits<{ seek: [timeMs: number] }>();
const creative = computed(() => props.data.plan.direction.creative.body);
const visual = computed(() => props.data.plan.visual.body);
const music = computed(() => props.data.plan.music.body);
const recipes = computed(() => [...new Set(props.data.plan.storyboard.body.shots.flatMap(shot => shot.recipeRefs))]);
const currentShot = computed(() => props.data.plan.storyboard.body.shots.find(shot => props.playheadMs >= shot.startMs && props.playheadMs < shot.endMs)?.shotId);
const reviewRows = computed(() => [props.data.finalReview, ...(props.data.repairReviews || []), ...props.data.reviews]);
const worldById = computed(() => Object.fromEntries((visual.value.worlds || []).map(world => [world.id, world.name])));
const sceneByShot = computed(() => Object.fromEntries(props.data.scenes.map(scene => [scene.body.shotId, scene.body])));
const reviewText = { PASS: '通过', REPAIR: '需要返工', REJECT: '拒绝' } as const;
const reviewLabel: Record<string, string> = { opening: '开头试片', 'full-film': '整片', 'shot-group': '镜头组' };
const dimensionText = { visualEvent: '视觉事件', composition: '构图', continuity: '连续性', pacing: '节奏' };
const transitionText: Record<string, string> = { cut: '硬切', dip: '淡变', wipe: '遮罩转场' };
</script>

<style scoped>
.creative-version { margin-top: 16px; min-width: 0; overflow-wrap: anywhere; }
.hook { margin: 4px 0 12px; font-weight: 600; }
.shot-list { margin: 0; padding: 0; list-style: none; }
.shot { padding: 10px 4px; border-bottom: 1px solid var(--el-border-color-lighter); }
.shot.current { background: var(--el-fill-color-light); }
.shot p { margin: 6px 0; }
.shot-head { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-variant-numeric: tabular-nums; }
.review-dimension { display: inline-block; margin-right: 12px; }
.sample-buttons { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.sample-buttons :deep(.el-button) { margin: 0; }
summary { cursor: pointer; }
</style>
