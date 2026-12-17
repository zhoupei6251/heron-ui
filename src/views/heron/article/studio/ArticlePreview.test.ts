import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import ArticlePreview from './ArticlePreview.vue';

const render = (snapshot: string, sourceUrl?: string) =>
  renderToString(createSSRApp({ render: () => h(ArticlePreview, { snapshot, sourceUrl }) }));

describe('图文版本阅读预览', () => {
  it('按冻结顺序展示封面、正文、图注和来源，不把段号当作图片地址', async () => {
    const html = await render(JSON.stringify({
      title: '一片云有多重？', cover_asset_id: '3', cover_rights_status: 'LICENSED',
      paragraphs: [{ text: '先看体积。', image: { asset_id: '1', caption: '积云', rights_status: 'UNKNOWN' } }, { text: '再看密度。' }]
    }), 'https://example.org/cloud');
    expect(html).toContain('一片云有多重？');
    expect(html).toContain('LICENSED');
    expect(html).toMatch(/先看体积。.*积云.*UNKNOWN.*再看密度。/s);
    expect(html).toContain('href="https://example.org/cloud"');
    expect(html).not.toContain('<img');
  });

  it('仅按文本展示不受信任的内容，不生成非 HTTPS 链接', async () => {
    const html = await render(JSON.stringify({ title: '测试', paragraphs: [{ text: '<script>bad()</script>' }] }), 'javascript:bad()');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('href=');
  });

  it('损坏或空的快照提示人工检查', async () => {
    expect(await render('not JSON')).toContain('无法预览');
    expect(await render('{"paragraphs":[]}')).toContain('无法预览');
  });

  it('按素材引用定位冻结图，保留署名与许可，忽略外部图片和 SVG', async () => {
    const snapshot = JSON.stringify({
      title: '冻稿', cover_asset_id: '2',
      paragraphs: [
        { text: '先看云层', image: { asset_id: '1', caption: '云层' } },
        { text: '再看降雨', image: { asset_id: '3', caption: '降雨' } },
        { text: '最后看地面', image: { asset_id: '4', caption: '地面' } }
      ]
    });
    const images = [
      { assetId: '1', dataUrl: 'data:image/png;base64,QUJD', sourcePageUrl: 'https://example.org/1', aiGenerated: true },
      { assetId: '2', dataUrl: 'data:image/jpeg;base64,REVG', creator: '作者甲', license: 'CC BY', licenseUrl: 'https://example.org/license' },
      { assetId: '3', dataUrl: 'https://example.org/rain.jpg', creatorUrl: 'javascript:bad()' },
      { assetId: '4', dataUrl: 'data:image/svg+xml;base64,QUJD' }
    ];
    const html = await renderToString(createSSRApp({ render: () => h(ArticlePreview, { snapshot, images }) }));
    expect(html.match(/<img /g)).toHaveLength(2);
    expect(html).toMatch(/jpeg;base64,REVG.*作者甲.*CC BY.*先看云层.*png;base64,QUJD.*云层.*AI 生成.*再看降雨/s);
    expect(html).toContain('href="https://example.org/1"');
    expect(html).not.toMatch(/rain\.jpg|javascript:|image\/svg/);
  });
});
