import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..");

test("the 3D sample is a noindex page and leaves the live homepage alone", () => {
  const preview = readFileSync(join(root, "preview-3d.html"), "utf8");
  const home = readFileSync(join(root, "index.html"), "utf8");
  const scene = readFileSync(join(root, "js/preview-3d.js"), "utf8");
  const css = readFileSync(join(root, "css/preview-3d.css"), "utf8");
  assert.match(preview, /noindex,\s*nofollow/);
  assert.match(preview, /\/js\/front-desk\.js/);
  assert.match(preview, /hero-fallback/);
  assert.match(preview, /Thermal spray/);
  assert.match(preview, /Dynamic balancing/);
  assert.match(preview, /Klang/);
  assert.match(preview, /2003/);
  assert.match(scene, /requestIdleCallback/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(preview + scene + css, /HVOF|powder coating/i);
  assert.equal(home.includes("preview-3d"), false);
  assert.equal(home.includes("/preview-3d"), false);
});
