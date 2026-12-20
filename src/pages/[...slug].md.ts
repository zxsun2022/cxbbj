import type { APIRoute, InferGetStaticPropsType } from 'astro';
import { markdownLink, markdownUrl, publicDocs } from '../markdown/exports';

export async function getStaticPaths() {
  const docs = await publicDocs();
  const ids = new Set(docs.map((doc) => doc.id));
  const children = Map.groupBy(docs, ({ id }) => id.slice(0, id.lastIndexOf('/') + 1));

  // Directory pages with only frontmatter have no body in Astro's data store.
  return docs.map(({ id, data, body = '' }) => ({
    params: { slug: id },
    props: { id, title: data.title, body, children: children.get(`${id}/`) ?? [], ids },
  }));
}

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = ({ props, site, url }) => {
  const { id, title, body, children, ids } = props;
  const base = site ?? url;
  const original = new URL(id === 'index' ? '/' : `/${id}/`, base);
  // Resolve links relative to the HTML directory, before changing its URL to .md.
  const content = body.replace(/\]\((\.{0,2}\/[^\s)]+)\)/g, (match, path: string) => {
    const target = new URL(path, original);
    if (target.origin !== original.origin || target.hash || target.search) return match;
    // Starlight strips periods from directory names such as 1.32-xin-li-fa.
    const slug = decodeURI(target.pathname).slice(1, -1).replaceAll('.', '');
    const href = target.pathname.endsWith('/') && ids.has(slug) ? markdownUrl(slug, base) : target.href;
    return `](${href})`;
  });
  const parts = [`# ${title}`, `[网页原文](${original.href})`];
  if (children.length) {
    parts.push('## 子页面', children.map((doc) => markdownLink(doc, base)).join('\n'));
  }
  if (content.trim()) parts.push(content.replace(/^\n+|\n+$/g, ''));
  return new Response(parts.join('\n\n') + '\n', {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
