// Pages held back from Google for now.
//
// Experiment, January 2027: Google crawls the site and indexes none of it. Half
// of the pages are English translations and several listing pages are close to
// empty, so for now only the substantial Hebrew pages are offered for indexing.
// Visitors see no difference, and the language switch stays. Other search engines
// do show the site, so the tag addresses Google only.
//
// This one list drives both the googlebot tag (BaseLayout) and the sitemap
// (astro.config), so the two can't disagree. Judge the result around the end of
// March 2027. To undo it all, make isHeldBack return false.

// Delete a path from this list once its page has enough on it.
const HELD_BACK = new Set([
  "/contact/",
  "/inspirations/",
  "/off-the-cushion/",
  "/poems/",
  "/poems/haiku-01/",
  "/poems/szymborska-curriculum-vitae/",
  "/practices/",
  "/retreats/",
]);

/** @param {string} pathname path of a page, with or without a trailing slash */
export function isHeldBack(pathname) {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return path.startsWith("/en/") || HELD_BACK.has(path);
}
