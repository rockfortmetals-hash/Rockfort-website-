import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..");

test("the 3D sample is one noindex page and leaves the live homepage alone", () => {
  const preview = readFileSync(join(root, "preview-3d.html"), "utf8");
  const home = readFileSync(join(root, "index.html"), "utf8");
  const scene = readFileSync(join(root, "js/preview-3d.js"), "utf8");
  const css = readFileSync(join(root, "css/preview-3d.css"), "utf8");
  assert.match(preview, /noindex,\s*nofollow/);
  assert.match(preview, /\/js\/front-desk\.js/);
  assert.match(preview, /data-open-chat/);
  assert.match(preview, /data-scene="spray"/);
  assert.match(preview, /data-scene="balance"/);
  assert.match(preview, /data-scene="lathe"/);
  assert.match(preview, /data-scene="fabricate"/);
  assert.match(preview, /300\+/);
  assert.match(preview, /20\+/);
  assert.match(preview, /Klang/);
  assert.doesNotMatch(preview, /href="\/(services|gallery|about|contact|thermal-spray|dynamic-balancing)/);
  assert.match(scene, /requestIdleCallback/);
  assert.match(scene, /prefers-reduced-motion/);
  assert.match(scene, /drawSpray/);
  assert.match(scene, /drawBalance/);
  assert.match(scene, /drawLathe/);
  assert.match(scene, /drawFabricate/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(preview + scene + css, /HVOF|powder coating/i);
  assert.equal(home.includes("preview-3d"), false);
});
