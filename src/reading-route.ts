import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { courseLabel } from './labels.mjs';
import { markdownUrl } from './markdown/exports';

function formatEntries(entries: StarlightRouteData['sidebar']) {
  for (const item of entries) {
    item.label = courseLabel(item.label);
    if (item.type === 'group') formatEntries(item.entries);
  }
}

export const onRequest = defineRouteMiddleware(({ locals, site, url }) => {
  const { sidebar, pagination, id, entry, head } = locals.starlightRoute;
  if (id !== '404' && !entry.data.draft) {
    head.push(
      { tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: markdownUrl(id, site ?? url) } },
      { tag: 'link', attrs: { rel: 'index', type: 'text/plain', href: '/llms.txt' } },
    );
  }
  formatEntries(sidebar);
  for (const link of [pagination.prev, pagination.next]) {
    if (link) link.label = courseLabel(link.label);
  }
});
