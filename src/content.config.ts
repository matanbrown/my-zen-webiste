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
    place: z.string(), // e.g. "טושיטה, דרמסלה"
    year: z.number().optional(),
    order: z.number().default(0), // manual display order
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    draft: z.boolean().default(false),
  }),
});

const inspirations = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/inspirations" }),
  schema: z.object({
    title: z.string(),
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
    order: z.number().default(0), // סדר תצוגה ברשימה
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
    coverImageCredit: z.string().optional(), // name + link back to source/license, when required
    draft: z.boolean().default(false),
  }),
});

// Digital library — books/texts available elsewhere (mostly free, legal
// downloads by their own translators/publishers). We only ever store the
// metadata and a link out; never the text itself.
const library = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/library" }),
  schema: z.object({
    title: z.string(),
    originalTitle: z.string().optional(), // e.g. "Denkōroku 傳光録"
    author: z.string().optional(),
    translator: z.string().optional(),
    publisher: z.string().optional(),
    year: z.number().optional(), // year of *this* edition
    subtitle: z.string().optional(), // תיאור קצר, שורה אחת
    tradition: z.string().optional(), // e.g. "סוטו זן", "תהרוואדה"
    language: z.string().optional(), // language of the linked text, e.g. "עברית"
    formats: z.array(z.string()).optional(), // e.g. ["PDF", "EPUB"]
    free: z.boolean().default(true), // free/no-cost download
    externalUrl: z.string().url(), // required — the whole point of an entry
    externalLabel: z.string().optional(),
    order: z.number().default(0), // manual display order; ties broken by title
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(), // describe what's actually in the image; falls back to title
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

const libraryEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/en/library" }),
  schema: library.schema,
});

export const collections = { lessons, poems, retreats, inspirations, practices, library, lessonsEn, poemsEn, retreatsEn, inspirationsEn, practicesEn, libraryEn };
