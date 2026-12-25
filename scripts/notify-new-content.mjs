// Detects content that just went from draft to published in the most
// recent commit (comparing this commit's frontmatter against the
// previous commit's), and if so, sends a Resend Broadcast to the
// newsletter segment linking to it.
//
// Covers every collection with its own item page. `library` is left out
// on purpose: it has a listing page only, so there would be nothing to
// link a reader to.
//
// Only the Hebrew side of src/content is watched. Every entry has an
// English twin at src/content/en/<collection>/<same-slug>.md, and
// watching both would send two emails for one piece of writing.
//
// EDITING A PUBLISHED PAGE SENDS NOTHING. The check is specifically
// draft: true -> draft: false (or a file that arrives already
// published). A page that was already live before this push is skipped.
//
// Deliberately triggers off the same event that already makes content
// live (draft: false + a push to main) — no separate "are you sure"
// step, because that decision already happened when it was published.
// This does mean: flipping draft to false and pushing now really does
// email your whole subscriber list, not just update the site.

import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SEGMENT_ID = "afd064d4-2ba4-47a9-9179-7dc0fd677c59"; // "zen website newsletter" segment
const FROM = "ללא מאמץ · Without Effort <hello@zen.matanbrown.com>";

// Collections that get a notification, and how each is announced. A
// collection missing here is silently ignored, which is how `library`
// and anything new stay out until someone adds them on purpose.
const COLLECTIONS = {
  lessons: { subject: "שיעור חדש", line: "שיעור חדש עלה לאתר" },
  poems: { subject: "שיר חדש", line: "שיר חדש עלה לאתר" },
  retreats: { subject: "ריטריט חדש", line: "סיפור ריטריט חדש עלה לאתר" },
  inspirations: { subject: "השראה חדשה", line: "נוספה השראה חדשה לאתר" },
  practices: { subject: "תרגול חדש", line: "תרגול חדש עלה לאתר" },
  "off-the-cushion": { subject: "פוסט חדש", line: "פוסט חדש עלה לאתר" },
};

// src/content/lessons/2026-12-19-x.md -> { collection, slug }
// Anything under src/content/en/ returns null: see the note at the top.
function parseContentPath(relPath) {
  const m = relPath.match(/^src\/content\/([^/]+)\/(.+)\.md$/);
  if (!m) return null;
  const [, collection, slug] = m;
  if (!COLLECTIONS[collection]) return null;
  return { collection, slug };
}

function sh(cmd) {
  return execSync(cmd, { cwd: ROOT, encoding: "utf-8" });
}

function parseFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const fm = {};
  for (const line of match[1].split("\n")) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (!m) continue;
    let [, key, value] = m;
    value = value.trim().replace(/^"(.*)"$/, "$1");
    fm[key] = value;
  }
  return fm;
}

function draftStateAtRef(gitRef, relPath) {
  try {
    const content = sh(`git show ${gitRef}:${relPath}`);
    return parseFrontmatter(content).draft;
  } catch {
    return null; // file didn't exist at that ref
  }
}

async function sendBroadcast({ apiKey, collection, slug, title, summary }) {
  // DRY_RUN=1 prints the broadcast and sends nothing. Use it to confirm
  // detection and wording before a merge that would really email the list.
  const { subject: kind, line } = COLLECTIONS[collection];
  const heUrl = `https://zen.matanbrown.com/${collection}/${slug}/`;
  const enUrl = `https://zen.matanbrown.com/en/${collection}/${slug}/`;
  const subject = `${kind}: ${title}`;
  const text =
    `${line}: ${title}\n\n` +
    (summary ? `${summary}\n\n` : "") +
    `לקרוא: ${heUrl}\n(English version: ${enUrl})\n\n` +
    `טיפ: אם המייל הזה נחת בטאב 'עדכונים' או 'מבצעים' במקום ב-Primary, כדאי לגרור אותו ל-Primary פעם אחת.\n\n` +
    `להסרה מרשימת התפוצה: {{{RESEND_UNSUBSCRIBE_URL}}}`;
  const html =
    `<p>${line}: <strong>${title}</strong></p>` +
    (summary ? `<p>${summary}</p>` : "") +
    `<p><a href="${heUrl}">לקרוא בעברית</a> · <a href="${enUrl}">Read in English</a></p>` +
    `<p style="font-size:12px;color:#888;">טיפ: אם המייל הזה נחת בטאב 'עדכונים'/'מבצעים', כדאי לגרור אותו ל-Primary פעם אחת.</p>` +
    `<p style="font-size:12px;color:#888;">להסרה מרשימת התפוצה: {{{RESEND_UNSUBSCRIBE_URL}}}</p>`;

  if (process.env.DRY_RUN) {
    console.log("--- DRY RUN, nothing sent ---");
    console.log(`to segment: ${SEGMENT_ID}`);
    console.log(`subject:    ${subject}`);
    console.log(`he:         ${heUrl}`);
    console.log(`en:         ${enUrl}`);
    console.log("--- body ---");
    console.log(text);
    return;
  }

  const res = await fetch("https://api.resend.com/broadcasts", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      segment_id: SEGMENT_ID,
      from: FROM,
      subject,
      html,
      text,
      send: true,
    }),
  });

  if (!res.ok) {
    throw new Error(`Broadcast API error ${res.status}: ${await res.text()}`);
  }
  console.log(`Broadcast sent for "${title}" (${slug}).`);
}

async function main() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey && !process.env.DRY_RUN) {
    console.error("RESEND_API_KEY not set — cannot send broadcasts. Skipping.");
    return;
  }

  // Manual override for catch-up runs (e.g. triggered via workflow_dispatch
  // after the auto-detected push already happened) — bypasses git-diff
  // detection entirely and just sends for this one slug.
  const forcedSlug = process.env.LESSON_SLUG;
  if (forcedSlug) {
    // Accepts "off-the-cushion/2026-12-24-x" or a bare slug, which still
    // means a lesson so older runs keep working.
    const relPath = forcedSlug.includes("/")
      ? `src/content/${forcedSlug}.md`
      : `src/content/lessons/${forcedSlug}.md`;
    const parsed = parseContentPath(relPath);
    if (!parsed) {
      console.error(`${relPath} is not a notifiable content path. Use "collection/slug" with one of: ${Object.keys(COLLECTIONS).join(", ")}.`);
      return;
    }
    const fm = parseFrontmatter(readFileSync(path.join(ROOT, relPath), "utf-8"));
    console.log(`Manual override: sending notification for ${relPath} regardless of git history.`);
    await sendBroadcast({ apiKey, collection: parsed.collection, slug: parsed.slug, title: fm.title, summary: fm.summary });
    return;
  }

  let changedLines;
  try {
    changedLines = sh(`git diff --name-status HEAD~1 HEAD -- src/content`)
      .split("\n")
      .filter(Boolean);
  } catch {
    console.log("Couldn't diff against HEAD~1 (e.g. first commit ever) — nothing to check.");
    return;
  }

  const candidates = changedLines
    .map((line) => line.split("\t"))
    .filter(([status]) => status === "A" || status === "M")
    .map(([, file]) => file)
    .filter((file) => parseContentPath(file) !== null);

  if (candidates.length === 0) {
    console.log("No notifiable content files changed in this push.");
    return;
  }

  for (const relPath of candidates) {
    const fullPath = path.join(ROOT, relPath);
    let fm;
    try {
      fm = parseFrontmatter(readFileSync(fullPath, "utf-8"));
    } catch {
      continue; // file was deleted in this push
    }

    if (fm.draft !== "false") {
      console.log(`${relPath}: still draft, skipping.`);
      continue;
    }

    const previousDraft = draftStateAtRef("HEAD~1", relPath);
    if (previousDraft === "false") {
      console.log(`${relPath}: was already published before this push, skipping.`);
      continue;
    }

    const { collection, slug } = parseContentPath(relPath);
    console.log(`${relPath}: newly published this push — sending notification.`);
    await sendBroadcast({ apiKey, collection, slug, title: fm.title, summary: fm.summary });
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
