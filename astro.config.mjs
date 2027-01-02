// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeExternalLinks from 'rehype-external-links';
import { isHeldBack } from './src/utils/searchVisibility.mjs';

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// Google uses <lastmod> to decide what is worth re-crawling. Without it the
// sitemap gives no sign that anything changed, however much was added. Dates
// come from each entry's own frontmatter (`updated` when present, else
// `date`); pages that genuinely have no date get no lastmod, which is better
// than inventing one — an inaccurate lastmod is a signal Google learns to
// ignore.
function contentDates() {
  const base = 'src/content';
  const map = new Map();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) { walk(full); continue; }
      if (!name.endsWith('.md')) continue;
      const fm = readFileSync(full, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!fm) continue;
      const pick = (k) => (fm[1].match(new RegExp('^' + k + ':\\s*"?([0-9]{4}-[0-9]{2}-[0-9]{2})', 'm')) || [])[1];
      const d = pick('updated') || pick('date');
      if (!d) continue;
      // src/content/lessons/x.md -> /lessons/x/ ; src/content/en/... -> /en/...
      const rel = relative(base, full).replace(/\\/g, '/').replace(/\.md$/, '');
      map.set('/' + rel + '/', d);
    }
  };
  try { walk(base); } catch { /* no content dir: ship a sitemap without dates */ }

  // A listing page really does change when one of its entries does, and the
  // home page when anything does — so roll the newest child date up to them.
  // These are the pages Google re-checks most, and they were the ones with no
  // date at all.
  const newest = (prefix) => {
    let best = '';
    for (const [path, d] of map) if (path.startsWith(prefix) && d > best) best = d;
    return best;
  };
  for (const section of ['lessons', 'poems', 'retreats', 'inspirations', 'off-the-cushion', 'practices', 'library']) {
    for (const [index, prefix] of [[`/${section}/`, `/${section}/`], [`/en/${section}/`, `/en/${section}/`]]) {
      const d = newest(prefix);
      if (d) map.set(index, d);
    }
  }
  let overall = '';
  for (const d of map.values()) if (d > overall) overall = d;
  if (overall) { map.set('/', overall); map.set('/en/', overall); }

  return map;
}

const DATES = contentDates();

// https://astro.build/config
export default defineConfig({
  site: 'https://zen.matanbrown.com',
  integrations: [
    sitemap({
      // Keep the sitemap to pages worth ranking. Tag pages are noindexed
      // (their path uses the *translated* tag, so a Hebrew one has no /en/
      // twin). The utility pages below are noindexed too. Paginated lesson
      // indexes are dropped because every lesson already has its own entry
      // here, so nothing becomes harder to discover.
      filter: (page) =>
        !page.includes('/lessons/tags/') &&
        !page.includes('/unsubscribe/') &&
        !page.includes('/saved/') &&
        !page.includes('/privacy/') &&
        !/\/lessons\/\d+\/$/.test(page) &&
        !isHeldBack(new URL(page).pathname),
      serialize: (item) => {
        const path = new URL(item.url).pathname;
        const d = DATES.get(path);
        if (d) item.lastmod = new Date(d + 'T00:00:00Z').toISOString();
        return item;
      },
      i18n: {
        defaultLocale: 'he',
        locales: {
          he: 'he-IL',
          en: 'en-US',
        },
      },
    }),
  ],
  markdown: {
    // Any external link written in content markdown (poems, practices,
    // inspirations, lessons, retreats bodies) opens in a new tab, so people
    // never accidentally navigate away from the site. Internal links
    // (relative paths, or matanbrown.com itself) are left alone.
    rehypePlugins: [
      [
        rehypeExternalLinks,
        {
          target: '_blank',
          rel: ['noopener', 'noreferrer'],
          content: { type: 'text', value: ' ↗' },
        },
      ],
    ],
  },
});
