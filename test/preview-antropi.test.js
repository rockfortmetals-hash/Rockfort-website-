import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..");

test("the Antropi sample is hidden and leaves the live site navigation alone", () => {
  const preview = readFileSync(join(root, "preview-antropi.html"), "utf8");
  const css = readFileSync(join(root, "css/preview-antropi.css"), "utf8");
  const script = readFileSync(join(root, "js/preview-antropi.js"), "utf8");
  const home = readFileSync(join(root, "index.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  const twin = readFileSync(join(root, "preview-3d.html"), "utf8");

  assert.match(preview, /noindex,\s*nofollow/);
  assert.match(preview, /data-open-chat/);
  assert.match(preview, /\/js\/front-desk\.js/);
  assert.match(preview, /tel:\+60333410644/);
  assert.match(preview, /03-3341 0644/);
  assert.match(preview, /Restore critical parts/);
  assert.match(preview, /01 \/ 04/);
  assert.match(preview, /Thermal spray coating/);
  assert.match(preview, /Shaft journal repair/);
  assert.match(preview, /Dynamic balancing/);
  assert.match(preview, /Machining, welding/);
  assert.match(preview, /Klang Valley to all of Malaysia/);
  assert.match(preview, /Asia\/Kuala_Lumpur/);
  assert.match(script, /Asia\/Kuala_Lumpur/);
  assert.match(preview, /Penang/);
  assert.match(preview, /Johor/);
  assert.match(preview, /Pahang/);
  assert.match(preview, /Your worn part/);
  assert.match(preview, /shaft-journal-rebuilt-after/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(preview + css + script, /HVOF|powder coating/i);
  assert.doesNotMatch(preview, /href="\/(services|gallery|about|contact|preview-3d)/);
  assert.equal(home.includes("preview-antropi"), false);
  assert.equal(twin.includes("preview-antropi"), false);
  assert.equal(sitemap.includes("preview-antropi"), false);
  assert.match(robots, /Disallow:\s*\/preview-antropi/);
  assert.match(robots, /Disallow:\s*\/preview-3d/);
});
