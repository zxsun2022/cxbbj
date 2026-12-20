import type { APIRoute } from 'astro';
import { markdownLink, publicDocs } from '../markdown/exports';
import { courseLabel } from '../labels.mjs';

export const GET: APIRoute = async ({ site, url }) => {
  const docs = await publicDocs();
  const titles = new Map(docs.map(({ id, data }) => [id, courseLabel(data.title)]));
  const groups = Map.groupBy(docs, ({ id }) => {
    const [section, book] = id.split('/');
    if (section === 'ref' && book) return `ref/${book}`;
    return id === 'index' ? '' : section;
  });
  const lines = [
    '# 禅修班笔记',
    '',
    '> 慧灯禅修班的四加行课程笔记与参考资料。仅供个人复习使用，请勿外传。',
    '',
    '以下链接均为 Markdown 版本，每篇开头附有网页原文链接。',
  ];
  for (const [id, entries] of groups) {
    lines.push('', `## ${titles.get(id) ?? (id || '首页')}`, '');
    for (const doc of entries) lines.push(markdownLink(doc, site ?? url));
  }
  return new Response(lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
