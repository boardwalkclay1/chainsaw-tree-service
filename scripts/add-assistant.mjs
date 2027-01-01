/*
Puts the Helper Squirrel on every page, once. Safe to run again after adding pages.
Usage: node scripts/add-assistant.mjs [--check]
*/

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TAG = '<script src="/climbing-class/public/js/squirrel.js" defer></script>';
const OLD_TAG = /[ \t]*<script\b[^>]*\bsrc=["'][^"']*squirrel\.js["'][^>]*>\s*<\/script>[ \t]*\r?\n?/gi;
const check = process.argv.includes("--check");

const pages = readdirSync("public", { recursive: true })
  .filter(file => file.endsWith(".html"))
  .map(file => join("public", file));

let changed = 0;
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  if (html.split(TAG).length === 2 && html.match(OLD_TAG)?.length === 1) continue;
  const clean = html.replace(OLD_TAG, "");
  /* the last closing body tag, so one quoted inside a script is left alone */
  const end = clean.toLowerCase().lastIndexOf("</body>");
  const next = end === -1
    ? `${clean.trimEnd()}\n${TAG}\n`
    : `${clean.slice(0, end)}${TAG}\n${clean.slice(end)}`;
  if (next === html) continue;
  changed++;
  if (!check) writeFileSync(page, next);
}

console.log(`${changed} of ${pages.length} pages ${check ? "need" : "received"} the squirrel`);
if (check && changed) process.exit(1);
