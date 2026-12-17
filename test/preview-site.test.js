import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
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
  assert.match(robots, /Allow:\s*\//);
  assert.doesNotMatch(robots, /Disallow:/);
  assert.match(home, /css\/preview-flagship\.css/);
  assert.doesNotMatch(home, /noindex/);
  assert.match(about, /css\/about\.css/);
  assert.doesNotMatch(about, /href="\/preview-/);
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
  assert.match(galleryCss, /\.project-grid-2 figure \{\s*margin:\s*0;\s*\}/);
  assert.match(
    galleryCss,
    /\.project-grid-2 \.photo-btn img \{\s*width:\s*100%;\s*height:\s*auto;\s*aspect-ratio:\s*auto;\s*object-fit:\s*contain;\s*\}/
  );
  const previewGallery = readFileSync(join(root, "preview-gallery.html"), "utf8");
  assert.match(previewGallery, /noindex,\s*nofollow/);
  assert.match(previewGallery, /id="combined-repairs"/);
  assert.match(previewGallery, /rare-bearing-fabrication-before-after\.webp/);
  assert.match(previewGallery, /coupling-flange-repair-before-after\.webp/);
  const liveGallery = readFileSync(join(root, "gallery.html"), "utf8");
  assert.match(liveGallery, /css\/preview-site\.css/);
  assert.doesNotMatch(liveGallery, /noindex/);
});

function previewHtmlFiles(dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) previewHtmlFiles(path, out);
    else if (name.endsWith(".html") && (name.startsWith("preview-") || dir.includes(`${join("preview-")}`))) out.push(path);
  }
  return out;
}

test("hidden preview pages contact Sonak on WhatsApp and show no phone number", () => {
  const files = previewHtmlFiles();
  assert.ok(files.length >= 35);
  const sonak = "https://wa.me/601174141489";
  for (const path of files) {
    const html = readFileSync(path, "utf8");
    assert.match(html, /noindex,\s*nofollow/, path);
    assert.doesNotMatch(html, /60163513233|03-3341 0644|\+603-3341|016-351 3233|16-351 3233|tel:/, path);
    assert.doesNotMatch(html, /11-7414|7414 1489/, path);
    assert.equal(html.replaceAll(sonak, "").includes("601174141489"), false, path);
    if (html.includes("wa.me")) {
      assert.match(html, /https:\/\/wa\.me\/601174141489/, path);
      assert.doesNotMatch(html, /https:\/\/wa\.me\/(?!601174141489)/, path);
    }
    const visible = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(visible, /601174141489|60163513233|03-3341|16-351|11-7414|\+60/, path);
  }
  const liveContact = readFileSync(join(root, "contact.html"), "utf8");
  assert.match(liveContact, /03-3341 0644/);
  assert.match(liveContact, /https:\/\/wa\.me\/60163513233/);
  assert.doesNotMatch(liveContact, /601174141489/);
  const liveHome = readFileSync(join(root, "index.html"), "utf8");
  assert.match(liveHome, /https:\/\/wa\.me\/60163513233/);
  assert.doesNotMatch(liveHome, /601174141489/);
});
