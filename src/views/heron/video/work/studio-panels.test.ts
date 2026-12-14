import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import ElementPlus from 'element-plus';
import { describe, expect, it } from 'vitest';
import type { NewsVideoVersion } from '@/api/heron/newsWork/types';
import DraftPanel from './DraftPanel.vue';
import ReviewPanel from './ReviewPanel.vue';

async function render(component: any, props: Record<string, unknown>) {
  const app = createSSRApp({ render: () => h(component, props) });
  app.use(ElementPlus);
  app.directive('hasPermi', {});
  return renderToString(app);
}

const version: NewsVideoVersion = {
  workId: '1', id: '2', versionNo: 3, reviewStatus: 'pending', taskStatus: 'succeeded',
  reviewVideoSha: 'a'.repeat(64), reviewContactSha: 'b'.repeat(64)
};

describe('工作室面板拆分后的 props 与 v-model 接线', () => {
  it('草稿面板展示候选与音色，字数计数证明 v-model 已接上', async () => {
    const html = await render(DraftPanel, {
      title: '标题甲', draft: '口播稿乙', candidateId: 'cand-1', voiceKey: 'voice_a', savingDraft: false
    });
    expect(html).toContain('cand-1');
    expect(html).toContain('voice_a');
    // 服务端渲染不输出输入框的值，字数计数是模型确实传进面板的证据
    expect(html).toContain('3 / 200');
    expect(html).toContain('4 / 16000');
  });

  it('审片面板的决议与理由跟随父组件模型值，未勾选指纹时提交按钮被禁用', async () => {
    const html = await render(ReviewPanel, {
      selected: version, reviewing: false, contactSha: 'b'.repeat(64), videoSha: 'a'.repeat(64),
      decision: 'rejected', reason: '第2段口播与画面不符', fingerprintsConfirmed: false
    });
    expect(html).toMatch(/value="rejected"[^>]*\bchecked\b/);
    expect(html).toContain(`${'第2段口播与画面不符'.length} / 1000`);
    expect(html).toContain('bbbbbbbbbbbb');
    expect(html).not.toContain('仅供试听');
    const button = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
      .find(match => match[2].includes('提交驳回'));
    expect(button?.[1]).toContain('disabled');
  });
});
