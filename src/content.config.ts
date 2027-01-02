import { defineCollection, z } from "astro:content";
import { glob, file } from "astro/loaders";

const lessons = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/lessons" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string().optional(),
    tags: z.array(z.string()).optional(), // free-form topic tags, e.g. ["zazen", "kinhin"]
    updated: z.coerce.date().optional(), // set this when meaningfully editing a published lesson; falls back to `date` if unset
    audioUrl: z.string().url().optional(),
    videoUrl: z.string().url().optional(),
    coverImage: z.string().optional(), // path under /media/ synced from Drive
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    avatarImage: z.string().optional(), // optional square crop for small circular thumbnails (e.g. homepage "latest lesson"); falls back to coverImage if unset
    draft: z.boolean().default(false),
  }),
});

const poems = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/poems" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    form: z.enum(["haiku", "poem", "quote"]).default("poem"),
    author: z.string().optional(), // למילים של אחרים, אם ציין
    translator: z.string().optional(),
    source: z.string().optional(),
    externalUrl: z.string().url().optional(),
    externalLabel: z.string().optional(),
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    draft: z.boolean().default(false),
  }),
});

const retreats = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/retreats" }),
  schema: z.object({
    title: z.string(),
    updated: z.coerce.date().optional(), // set when meaningfully editing this page; feeds <lastmod> in the sitemap
    description: z.string().optional(), // for search results and link previews; falls back to a generic line
    place: z.string(), // e.g. "טושיטה, דרמסלה"
    year: z.number().optional(),
    order: z.number().default(0), // manual display order
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    coverImageCredit: z.string().optional(), // when the photo is of someone else's work (a sign, a poster), credit them
    // Photo gallery. `base` is the R2 key prefix shared by every size of one
    // photo, e.g. ".../gallery/rice-paddy" — Gallery.astro appends the width
    // suffixes (-t300/-t450/-t600 square thumbs, -900/-1400 full) rather than
    // listing all five URLs per photo here. `w`/`h` are the FULL image's
    // dimensions, used to reserve space so the page doesn't jump while the
    // image loads.
    gallery: z
      .array(
        z.object({
          base: z.string(),
          alt: z.string(), // describe what's actually in the photo
          caption: z.string().optional(),
          w: z.number(),
          h: z.number(),
          full: z.number().default(900), // widest full-size variant that exists for this photo
        }),
      )
      .optional(),
    draft: z.boolean().default(false),
  }),
});

const inspirations = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/inspirations" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(), // for search results and link previews; falls back to a generic line
    author: z.string(),
    subtitle: z.string().optional(), // תיאור קצר, שורה אחת
    translator: z.string().optional(),
    source: z.string().optional(), // book/collection title
    date: z.coerce.date(),
    externalUrl: z.string().url().optional(),
    externalLabel: z.string().optional(),
    image: z.string().optional(), // path under /images/ (or /media/ if synced from Drive)
    imageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    imageCredit: z.string().optional(), // required for anything CC-licensed — name + link back to license/source
    draft: z.boolean().default(false),
  }),
});

const practices = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/practices" }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(), // תיאור קצר, שורה אחת
    description: z.string().optional(), // for search results and link previews; falls back to a generic line
    order: z.number().default(0), // סדר תצוגה ברשימה
    updated: z.coerce.date().optional(), // set when meaningfully editing this page; feeds <lastmod> in the sitemap
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    coverImageCredit: z.string().optional(), // name + link back to source/license, when required
    draft: z.boolean().default(false),
  }),
});

// Library — things worth going to that live somewhere else: books, podcasts,
// blogs, and places to actually sit. We only ever store metadata and a link
// out, never the thing itself (same principle as `inspirations`).
//
// `kind` drives which section of /library/ an entry lands in, and which of the
// optional fields are meaningful: `formats`/`translator` matter for a book and
// are nonsense for a monastery, `location` the other way round. Section order
// and headings live in the page, not here.
const library = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/library" }),
  schema: z.object({
    kind: z.enum(["book", "listen", "read", "practice"]),
    title: z.string(),
    updated: z.coerce.date().optional(), // set when meaningfully editing this page; feeds <lastmod> in the sitemap

    originalTitle: z.string().optional(), // e.g. "Denkōroku 傳光録"
    author: z.string().optional(), // author, host, teacher, or whoever is behind it
    translator: z.string().optional(),
    publisher: z.string().optional(),
    year: z.number().optional(), // year of *this* edition
    subtitle: z.string().optional(), // תיאור קצר, שורה אחת
    tradition: z.string().optional(), // e.g. "סוטו זן", "תהרוואדה"
    location: z.string().optional(), // for `practice` entries, e.g. "עין דור" / "הידאקה, יפן"
    language: z.string().optional(), // language of the linked thing, e.g. "עברית"
    formats: z.array(z.string()).optional(), // e.g. ["PDF", "EPUB"]
    // Tri-state on purpose: true renders a "free" badge, false a "paid" one, and
    // unset renders neither — right for an org whose courses are donation-based
    // or priced per-event, where either badge would be a claim we can't stand behind.
    free: z.boolean().optional(),
    externalUrl: z.string().url(), // required — the whole point of an entry
    externalLabel: z.string().optional(),
    order: z.number().default(0), // manual order *within* a section; ties broken by title
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    draft: z.boolean().default(false),
  }),
});

// "מחוץ לכרית" / "Off the Cushion" — first-person writing about practice as it
// meets ordinary life. Deliberately separate from `lessons`: a lesson explains
// a Buddhist idea to the reader, an entry here is Matan's own account and only
// borrows an idea where his experience actually ran into one.
//
// No `tags` field on purpose. The lesson tag pages build their URL from the
// translated tag (/lessons/tags/<Hebrew>/ vs /en/lessons/tags/<English>/), so
// they are the one place the he/en 1:1 path mirror breaks and the language
// switcher 404s. Not reproducing that here.
const offTheCushion = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/off-the-cushion" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string().optional(),
    updated: z.coerce.date().optional(),
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    avatarImage: z.string().optional(), // square crop for small circular thumbnails; currently unused by any template, kept so moved entries don't lose it
    draft: z.boolean().default(false),
  }),
});

// ---------------------------------------------------------------------------
// English mirrors. Same schemas, same IDs/slugs as their Hebrew counterparts
// (so the language switcher can map /x/slug/ <-> /en/x/slug/ directly),
// sourced from src/content/en/<name> instead of src/content/<name>.
// ---------------------------------------------------------------------------

const lessonsEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/lessons" }),
  schema: lessons.schema,
});

const poemsEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/poems" }),
  schema: poems.schema,
});

const retreatsEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/retreats" }),
  schema: retreats.schema,
});

const inspirationsEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/inspirations" }),
  schema: inspirations.schema,
});

const practicesEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/practices" }),
  schema: practices.schema,
});

const offTheCushionEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/off-the-cushion" }),
  schema: offTheCushion.schema,
});

const libraryEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/library" }),
  schema: library.schema,
});

export const collections = { lessons, poems, retreats, inspirations, practices, library, offTheCushion, lessonsEn, poemsEn, retreatsEn, inspirationsEn, practicesEn, libraryEn, offTheCushionEn };
