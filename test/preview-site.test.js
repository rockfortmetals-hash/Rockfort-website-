import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..");
const pages = [
  "preview-services.html",
  "preview-gallery.html",
  "preview-contact.html",
  "preview-guides.html",
  "preview-guides/pump-shaft.html",
  "preview-thermal-spray-selangor.html",
  "preview-service-areas.html",
  "preview-johor.html",
];

test("light sample pages stay hidden and share the sample navigation", () => {
  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  const home = readFileSync(join(root, "index.html"), "utf8");
  const about = readFileSync(join(root, "about.html"), "utf8");
  assert.match(robots, /Disallow:\s*\/preview-/);
  assert.match(home, /css\/style\.css/);
  assert.doesNotMatch(home, /preview-site\.css|noindex/);
  assert.match(about, /css\/style\.css/);
  assert.doesNotMatch(about, /preview-services/);
  for (const name of pages) {
    const html = readFileSync(join(root, name), "utf8");
    assert.match(html, /noindex,\s*nofollow/, name);
    assert.match(html, /preview-site\.css/, name);
    assert.match(html, /href="\/preview-flagship"/, name);
    assert.match(html, /href="\/preview-guides"/, name);
    assert.doesNotMatch(html, /css\/style\.css/, name);
    assert.doesNotMatch(html, /17:30/, name);
  }
  const contact = readFileSync(join(root, "preview-contact.html"), "utf8");
  assert.match(contact, /Monday to Friday, 08:00–17:00\. Saturday, 08:00–14:00\. Sunday closed\./);
  assert.match(readFileSync(join(root, "contact.html"), "utf8"), /Monday to Friday, 08:00–17:00\. Saturday, 08:00–14:00\. Sunday closed\./);
  const galleryCss = readFileSync(join(root, "css/preview-site.css"), "utf8");
  assert.match(galleryCss, /grid-template-areas:\s*"before arrow after"/);
  assert.match(galleryCss, /flex-wrap:\s*wrap/);
});
