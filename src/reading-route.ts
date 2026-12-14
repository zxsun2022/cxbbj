import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { courseLabel } from './labels.mjs';

function formatEntries(entries: StarlightRouteData['sidebar']) {
  for (const item of entries) {
    item.label = courseLabel(item.label);
    if (item.type === 'group') formatEntries(item.entries);
  }
}

export const onRequest = defineRouteMiddleware(({ locals }) => {
  const { sidebar, pagination } = locals.starlightRoute;
  formatEntries(sidebar);
  for (const link of [pagination.prev, pagination.next]) {
    if (link) link.label = courseLabel(link.label);
  }
});
