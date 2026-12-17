import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import worker from "../src/index.js";

const root = join(import.meta.dirname, "..");

const banned = new RegExp(
  [
    [104, 118, 111, 102],
    [112, 111, 119, 100, 101, 114, 32, 99, 111, 97, 116, 105, 110, 103],
    [99, 121, 108, 105, 110, 100, 114, 105, 99, 97, 108],
    [99, 110, 99],
    [115, 104, 97, 102, 116, 32, 97, 108, 105, 103, 110, 109, 101, 110, 116],
    [98, 114, 117, 115, 104, 32, 112, 108, 97, 116, 105, 110, 103],
  ].map((codes) => String.fromCharCode.apply(null, codes)).join("|"),
  "i",
);

function read(name) {
  return readFileSync(join(root, name), "utf8");
}

test("llms.txt states that Rockfort repairs parts and makes new ones", () => {
  const text = read("llms.txt");
  assert.match(text, /Rockfort Metal Coating Sdn Bhd/);
  assert.match(text, /Klang, Selangor/);
  assert.match(text, /2003/);
  assert.match(text, /BOTH repair worn parts back to spec AND make brand-new replacement parts/);
  assert.match(text, /Snap & Quote Now/);
  assert.doesNotMatch(text, /16-351 3233|03-3341 0644|60163513233/);
  assert.match(text, /rockfortmetalcoating@gmail.com/);
  assert.match(text, /https:\/\/sonak\.rockfortmetals\.workers\.dev\/quote/);
  assert.match(text, /https:\/\/rockfortindustries.com\/services/);
  assert.match(text, /https:\/\/rockfortindustries.com\/guides\/pump-shaft/);
  assert.match(text, /https:\/\/rockfortindustries.com\/guides\/housing-bore/);
  assert.match(text, /https:\/\/rockfortindustries.com\/guides\/rotor-balancing/);
  assert.match(text, /https:\/\/rockfortindustries.com\/guides\/weld-or-new/);
  assert.doesNotMatch(text, banned);
  assert.doesNotMatch(text, /preview-guide/);
});

test("workers.dev responses carry noindex and the apex does not", async () => {
  const env = {
    ASSETS: {
      fetch: async () => new Response("<html><title>Rockfort</title></html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    },
  };
  const dev = await worker.fetch(new Request("https://rockfort-metals.rockfortmetals.workers.dev/services"), env);
  assert.equal(dev.status, 200);
  assert.equal(dev.headers.get("x-robots-tag"), "noindex");

  const other = await worker.fetch(new Request("https://example.workers.dev/llms.txt"), env);
  assert.equal(other.headers.get("x-robots-tag"), "noindex");

  const live = await worker.fetch(new Request("https://rockfortindustries.com/services"), env);
  assert.equal(live.status, 200);
  assert.equal(live.headers.get("x-robots-tag"), null);

  const redirect = await worker.fetch(new Request("https://rockfort-metals.rockfortmetals.workers.dev/about.html"), {});
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get("location"), "/about");
  assert.equal(redirect.headers.get("x-robots-tag"), "noindex");

  const apexRedirect = await worker.fetch(new Request("https://rockfortindustries.com/about.html"), {});
  assert.equal(apexRedirect.status, 301);
  assert.equal(apexRedirect.headers.get("location"), "/about");
  assert.equal(apexRedirect.headers.get("x-robots-tag"), null);
});

test("the homepage and services page add FAQ markup without a visible change", () => {
  for (const name of ["index.html", "services.html"]) {
    const html = read(name);
    const head = html.slice(0, html.search(/<\/head>/i));
    const body = html.slice(html.search(/<\/head>/i));
    const blocks = [...head.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)].map((match) => JSON.parse(match[1]));
    const faq = blocks.find((block) => block["@type"] === "FAQPage");
    assert.ok(faq, name);
    assert.ok(faq.mainEntity.length >= 6 && faq.mainEntity.length <= 8, name);
    assert.ok(faq.mainEntity.some((item) => /worn pump shaft/i.test(item.name)));
    assert.ok(faq.mainEntity.some((item) => /new replacement parts/i.test(item.name)));
    assert.ok(faq.mainEntity.some((item) => /on-site repair/i.test(item.name)));
    assert.ok(faq.mainEntity.some((item) => /quote/i.test(item.name)));
    assert.match(head, /on-site plating repair/);
    assert.doesNotMatch(head, /hvof|powder coating|cylindrical|\bcnc\b|shaft alignment/i);
    assert.doesNotMatch(body, /FAQPage/);
    assert.doesNotMatch(body, /Can a worn pump shaft be repaired/);
  }
  const home = read("index.html");
  assert.match(home, /<link rel="canonical" href="https:\/\/rockfortindustries\.com\/">/);
  assert.match(home, /<h1>Rockfort Metal Coating Klang<\/h1>/);
  const services = read("services.html");
  assert.match(services, /<link rel="canonical" href="https:\/\/rockfortindustries\.com\/services">/);
  assert.match(services, /<h1>Our Services<\/h1>/);
});

test("repair guides are public and the old preview addresses redirect", async () => {
  const robots = read("robots.txt");
  const sitemap = read("sitemap.xml");
  const home = read("index.html");
  const about = read("about.html");
  const flagship = read("preview-flagship.html");
  const aboutPreview = read("preview-about.html");
  assert.doesNotMatch(sitemap, /preview-guide/);
  assert.match(sitemap, /https:\/\/rockfortindustries.com\/guides\/pump-shaft/);
  assert.match(home, /href="\/guides"/);
  assert.doesNotMatch(home, /preview-guide/);
  assert.match(about, /href="\/guides"/);
  assert.doesNotMatch(about, /preview-/);
  assert.doesNotMatch(flagship, /\/guides\//);
  assert.doesNotMatch(aboutPreview, /\/guides\//);
  assert.match(robots, /Allow:\s*\//);
  assert.doesNotMatch(robots, /Disallow:/);
  assert.doesNotMatch(robots, /Disallow:\s*\/guides/);
  assert.doesNotMatch(robots, /Disallow:\s*\/preview-guide/);
  const publicSlugs = {
    "preview-guide-pump-shaft": "guides/pump-shaft",
    "preview-guide-housing-bore": "guides/housing-bore",
    "preview-guide-rotor-balancing": "guides/rotor-balancing",
    "preview-guide-weld-or-new": "guides/weld-or-new",
  };
  for (const [preview, slug] of Object.entries(publicSlugs)) {
    const hidden = read(`${preview}.html`);
    assert.match(hidden, /noindex,\s*nofollow/);
    const html = read(`${slug}.html`);
    assert.doesNotMatch(html, /noindex|nofollow/);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://rockfortindustries.com/${slug}">`));
    assert.match(html, /href="\/css\/preview-site\.css"/);
    assert.match(html, /src="\/images\//);
    assert.match(html, /data-open-quote/);
    assert.doesNotMatch(html, /60163513233|tel:/);
    assert.match(html, /sonak\.rockfortmetals\.workers\.dev\/quote/);
    assert.match(html, /Repair it, or make a new one/);
    assert.doesNotMatch(html, banned);
    assert.doesNotMatch(html, /preview-guide/);
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
    const types = data["@graph"].map((node) => node["@type"]);
    assert.ok(types.includes("Article"));
    assert.ok(types.includes("FAQPage"));
    const redirected = await worker.fetch(new Request(`https://rockfortindustries.com/${preview}`), {});
    assert.equal(redirected.status, 301);
    assert.equal(redirected.headers.get("location"), `/${slug}`);
  }
  const index = read("guides.html");
  assert.doesNotMatch(index, /noindex|nofollow/);
  assert.match(index, /<link rel="canonical" href="https:\/\/rockfortindustries.com\/guides">/);
  assert.match(index, /href="\/guides\/pump-shaft"/);
});
