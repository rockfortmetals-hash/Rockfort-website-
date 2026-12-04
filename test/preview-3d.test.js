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
  assert.match(preview, /id="rf-loader"/);
  assert.match(preview, /hero-fallback/);
  assert.match(preview, /300\+/);
  assert.match(preview, /20\+/);
  assert.match(preview, /Klang/);
  assert.match(scene, /MeshStandardMaterial/);
  assert.match(scene, /PMREMGenerator/);
  assert.match(scene, /compile\(scene, camera\)/);
  assert.match(scene, /Thermal Arc Spray/);
  assert.match(scene, /Horizontal balancer/);
  assert.match(scene, /correction/);
  assert.match(scene, /Math\.exp\(-7\.5 \* dt\)/);
  assert.match(scene, /pixelRatio/);
  assert.match(scene, /setPixelRatio\(ratio\)/);
  assert.match(css, /scroll-behavior:\s*auto/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(preview, /href="\/(services|gallery|about|contact)/);
  assert.doesNotMatch(preview + scene + css, /HVOF|powder coating/i);
  assert.equal(home.includes("preview-3d"), false);
});
