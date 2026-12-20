// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeExternalLinks from 'rehype-external-links';

// https://astro.build/config
export default defineConfig({
  site: 'https://zen.matanbrown.com',
  integrations: [
    sitemap({
      // The lesson tag pages are noindexed: their path is built from the
      // *translated* tag, so a Hebrew tag page has no /en/ twin. Listing them
      // here would hand Google URLs it is told not to index.
      filter: (page) => !page.includes('/lessons/tags/'),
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
