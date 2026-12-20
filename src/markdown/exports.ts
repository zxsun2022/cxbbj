import { getCollection, type CollectionEntry } from 'astro:content';
import { courseLabel } from '../labels.mjs';

type Doc = CollectionEntry<'docs'>;

export async function publicDocs() {
  const docs = await getCollection('docs', ({ data }) => !data.draft);
  const order = new Intl.Collator('zh-Hans-CN', { numeric: true });
  const key = (doc: Doc) => doc.id === 'index' ? '' : doc.id;
  return docs.sort((a, b) => order.compare(key(a), key(b)));
}

// Starlight normalizes the root collection ID "index" to an empty route ID.
export function markdownUrl(id: string, site: URL) {
  return new URL(`/${id || 'index'}.md`, site).href;
}

export function markdownLink(doc: Doc, site: URL) {
  const title = courseLabel(doc.data.title).replace(/([\[\]\\])/g, '\\$1');
  return `- [${title}](${markdownUrl(doc.id, site)})`;
}
